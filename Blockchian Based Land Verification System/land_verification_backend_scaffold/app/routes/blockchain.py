import logging
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.core.config import PUBLIC_APP_URL
from app.core.dependencies import require_admin
from app.db.session import get_db
from app.models.land_record import LandRecord
from app.models.land_record_history import LandRecordHistory
from app.services.blockchain_service import (
    RecordAlreadyAnchoredError,
    anchor_record_on_chain,
    build_anchor_payload,
    compute_payload_hash,
    get_anchor_from_chain,
)

router = APIRouter()
logger = logging.getLogger(__name__)


class AnchorRequest(BaseModel):
    record_id: str


@router.post("/anchor")
def anchor_record(
    payload: AnchorRequest,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin),
):
    land = db.query(LandRecord).filter(LandRecord.record_id == payload.record_id).first()
    if not land:
        raise HTTPException(status_code=404, detail="Land record not found")
    if land.status not in {"pending", "under_review"}:
        raise HTTPException(status_code=409, detail="Only records under review can be approved")
    if land.blockchain_hash:
        raise HTTPException(status_code=409, detail="Land record is already anchored")

    land.status = "approved"
    land.reviewed_at = datetime.now(timezone.utc)
    land.reviewed_by_name = admin_user.full_name
    land.rejection_reason = None
    db.flush()

    try:
        result = anchor_record_on_chain(land)
    except RecordAlreadyAnchoredError as exc:
        db.rollback()
        raise HTTPException(status_code=409, detail=str(exc)) from exc
    except Exception as exc:
        db.rollback()
        logger.exception("Sepolia anchoring failed for land record %s", land.record_id)
        raise HTTPException(
            status_code=502,
            detail="Sepolia anchoring failed. Check backend configuration and logs.",
        ) from exc

    land.blockchain_hash = result["transaction_hash"]
    land.block_number = result["block_number"]
    land.verified_at = int(datetime.now(timezone.utc).timestamp())
    land.qr_code_url = f"{PUBLIC_APP_URL}/verify/{land.record_id}"
    db.add(
        LandRecordHistory(
            land_record_id=land.id,
            event_type="approved",
            status="approved",
            detail=f"Approved and anchored on Sepolia in transaction {result['transaction_hash']}.",
            actor_name=admin_user.full_name,
            actor_role="admin",
        )
    )
    db.commit()
    db.refresh(land)

    return {
        "message": "Record anchored on blockchain",
        "record_id": land.record_id,
        "transaction_hash": result["transaction_hash"],
        "block_number": result["block_number"],
        "payload_hash": result["payload_hash"],
    }


@router.get("/anchor/{record_id}")
def read_anchor(
    record_id: str,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin),
):
    land = db.query(LandRecord).filter(LandRecord.record_id == record_id).first()
    if not land:
        raise HTTPException(status_code=404, detail="Land record not found")

    try:
        anchor = get_anchor_from_chain(record_id)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Blockchain lookup failed: {exc}",
        ) from exc

    database_hash = compute_payload_hash(build_anchor_payload(land))
    anchor["database_hash"] = database_hash
    anchor["transaction_hash"] = land.blockchain_hash
    anchor["verified"] = (
        anchor["exists"]
        and anchor["data_hash"].lower() == database_hash.lower()
    )
    return anchor
from datetime import datetime, timezone
from html import escape
from io import BytesIO

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import Response
import qrcode
from reportlab.lib import colors
from reportlab.lib.enums import TA_CENTER
from reportlab.lib.pagesizes import A4
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import mm
from reportlab.platypus import Image, Paragraph, SimpleDocTemplate, Spacer, Table, TableStyle
from sqlalchemy.orm import Session, joinedload, selectinload

from app.core.config import PUBLIC_APP_URL
from app.core.dependencies import get_current_user, require_admin
from app.db.session import get_db
from app.models.land_record import LandRecord
from app.models.land_record_history import LandRecordHistory
from app.schemas.land import LandRecordCreate, LandRecordOut, LandRecordUpdateStatus
from app.services.file_service import verify_document_hash
from app.services.blockchain_service import (
    build_anchor_payload,
    compute_payload_hash,
    get_anchor_from_chain,
)
from app.services.land_service import create_land_record

router = APIRouter()
admin_documents_router = APIRouter(prefix="/admin")


def _format_timestamp(value):
    if value is None:
        return "Not recorded"
    if isinstance(value, int):
        value = datetime.fromtimestamp(value, tz=timezone.utc)
    return value.strftime("%d %b %Y, %I:%M %p UTC")


def _build_record_pdf(land: LandRecord, *, rejection_report: bool) -> bytes:
    output = BytesIO()
    document = SimpleDocTemplate(
        output,
        pagesize=A4,
        rightMargin=20 * mm,
        leftMargin=20 * mm,
        topMargin=18 * mm,
        bottomMargin=18 * mm,
        title=f"Land record {land.record_id}",
    )
    styles = getSampleStyleSheet()
    styles.add(ParagraphStyle(name="RecordTitle", parent=styles["Title"], alignment=TA_CENTER, textColor=colors.HexColor("#173528")))
    styles.add(ParagraphStyle(name="SmallValue", parent=styles["BodyText"], fontSize=8, leading=11, wordWrap="CJK"))
    styles.add(ParagraphStyle(name="Disclaimer", parent=styles["BodyText"], fontSize=8, textColor=colors.HexColor("#5b6470"), alignment=TA_CENTER))

    qr_image = qrcode.make(land.record_id)
    qr_buffer = BytesIO()
    qr_image.save(qr_buffer, format="PNG")
    qr_buffer.seek(0)
    qr = Image(qr_buffer, width=34 * mm, height=34 * mm)

    rows = [
        ("Record ID", land.record_id),
        ("Owner", land.owner_name),
        ("Survey Number", land.survey_number or "Not recorded"),
        ("Plot Number", land.plot_number),
        ("Area", land.area or "Not recorded"),
        ("Location", ", ".join(value for value in (land.village, land.taluka, land.district, land.state, land.pincode) if value) or "Not recorded"),
        ("Submitted", _format_timestamp(land.created_at)),
        ("Reviewed By", land.reviewed_by_name or "Not recorded"),
        ("Reviewed At", _format_timestamp(land.reviewed_at)),
    ]
    if rejection_report:
        rows.extend([
            ("Status", "Rejected"),
            ("Reason", land.rejection_reason or "No reason was recorded."),
        ])
    else:
        rows.extend([
            ("Status", "Approved and anchored on Sepolia"),
            ("Transaction Hash", land.blockchain_hash or "Not recorded"),
            ("Block Number", str(land.block_number or "Not recorded")),
            ("Verified At", _format_timestamp(land.verified_at)),
            ("Digital Signature", land.digital_signature or "Not configured; verify using the transaction hash."),
        ])

    details = [[Paragraph(f"<b>{escape(label)}</b>", styles["BodyText"]), Paragraph(escape(str(value)), styles["SmallValue"])] for label, value in rows]
    detail_table = Table(details, colWidths=[34 * mm, 96 * mm], hAlign="LEFT")
    detail_table.setStyle(TableStyle([
        ("VALIGN", (0, 0), (-1, -1), "TOP"),
        ("GRID", (0, 0), (-1, -1), 0.35, colors.HexColor("#d9e0dc")),
        ("BACKGROUND", (0, 0), (0, -1), colors.HexColor("#f1f5f2")),
        ("LEFTPADDING", (0, 0), (-1, -1), 7),
        ("RIGHTPADDING", (0, 0), (-1, -1), 7),
        ("TOPPADDING", (0, 0), (-1, -1), 6),
        ("BOTTOMPADDING", (0, 0), (-1, -1), 6),
    ]))

    story = [
        Paragraph("TrueLand | Land Records Portal", styles["RecordTitle"]),
        Paragraph("REJECTION REPORT" if rejection_report else "VERIFICATION CERTIFICATE", styles["Heading2"]),
        Spacer(1, 5 * mm),
        Table([[qr, detail_table]], colWidths=[36 * mm, 132 * mm], style=TableStyle([
            ("VALIGN", (0, 0), (-1, -1), "TOP"),
            ("LEFTPADDING", (0, 0), (-1, -1), 0),
            ("RIGHTPADDING", (0, 0), (-1, -1), 4),
        ])),
        Spacer(1, 8 * mm),
        Paragraph("This is a system-generated demo document, not a government-issued land title or proof of ownership.", styles["Disclaimer"]),
    ]
    document.build(story)
    return output.getvalue()


def _get_accessible_land(land_id: int, db: Session, current_user) -> LandRecord:
    land = db.query(LandRecord).filter(LandRecord.id == land_id).first()
    if not land or (current_user.role != "admin" and land.created_by != current_user.id):
        raise HTTPException(status_code=404, detail="Land record not found")
    return land


@router.get("/{land_id}/certificate")
def download_verification_certificate(
    land_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    land = _get_accessible_land(land_id, db, current_user)
    if land.status != "approved" or not land.blockchain_hash:
        raise HTTPException(status_code=409, detail="A certificate is available only after blockchain approval")
    return Response(
        content=_build_record_pdf(land, rejection_report=False),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{land.record_id}-certificate.pdf"'},
    )


@router.get("/{land_id}/report")
def download_rejection_report(
    land_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    land = _get_accessible_land(land_id, db, current_user)
    if land.status != "rejected":
        raise HTTPException(status_code=409, detail="A rejection report is available only for rejected records")
    return Response(
        content=_build_record_pdf(land, rejection_report=True),
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{land.record_id}-report.pdf"'},
    )


@router.post("", response_model=LandRecordOut)
def create_land(
    payload: LandRecordCreate,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    land = create_land_record(
        db=db,
        owner_name=payload.owner_name,
        plot_number=payload.plot_number,
        survey_number=payload.survey_number,
        area=payload.area,
        land_type=payload.land_type,
        village=payload.village,
        taluka=payload.taluka,
        district=payload.district,
        state=payload.state,
        pincode=payload.pincode,
        map_zoom=payload.map_zoom,
        map_marker=payload.map_marker,
        description=payload.description,
        land_map=payload.land_map,
        latitude=payload.latitude,
        longitude=payload.longitude,
        created_by=current_user.id,
        actor_name=current_user.full_name,
    )
    return land


@router.get("", response_model=list[LandRecordOut])
def list_lands(
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    query = db.query(LandRecord)
    if current_user.role != "admin":
        query = query.filter(LandRecord.created_by == current_user.id)
    return query.order_by(LandRecord.id.desc()).all()


@admin_documents_router.get("/documents")
def list_all_uploaded_documents(
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin),
):
    records = (
        db.query(LandRecord)
        .options(
            selectinload(LandRecord.documents),
            joinedload(LandRecord.created_by_user),
        )
        .order_by(LandRecord.id.desc())
        .all()
    )
    return [
        {
            "id": document.id,
            "land_id": record.id,
            "record_id": record.record_id,
            "owner_name": record.owner_name,
            "applicant_name": record.created_by_user.full_name if record.created_by_user else None,
            "applicant_email": record.created_by_user.email if record.created_by_user else None,
            "plot_number": record.plot_number,
            "survey_number": record.survey_number,
            "status": record.status,
            "blockchain_hash": record.blockchain_hash,
            "file_name": document.file_name,
            "file_url": document.file_url,
            "s3_key": document.s3_key,
            "content_type": document.content_type,
            "file_hash": document.file_hash,
            "document_type": document.document_type,
            "is_verified": verify_document_hash(
                document.file_url,
                document.file_hash,
                document.s3_key,
            ),
            "uploaded_at": document.uploaded_at,
        }
        for record in records
        for document in record.documents
    ]


@router.get("/admin/anomalies")
def list_record_anomalies(
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin),
):
    records = (
        db.query(LandRecord)
        .options(selectinload(LandRecord.documents), selectinload(LandRecord.history))
        .order_by(LandRecord.id.desc())
        .all()
    )
    plot_counts: dict[str, int] = {}
    identity_counts: dict[tuple[str, str, str], int] = {}
    for record in records:
        normalized_plot = record.plot_number.strip().casefold()
        plot_counts[normalized_plot] = plot_counts.get(normalized_plot, 0) + 1
        identity = (
            record.owner_name.strip().casefold(),
            normalized_plot,
            (record.survey_number or "").strip().casefold(),
        )
        identity_counts[identity] = identity_counts.get(identity, 0) + 1

    anomalies = []
    for record in records:
        warnings: list[str] = []
        normalized_plot = record.plot_number.strip().casefold()
        identity = (
            record.owner_name.strip().casefold(),
            normalized_plot,
            (record.survey_number or "").strip().casefold(),
        )
        if identity_counts.get(identity, 0) > 1:
            warnings.append("A matching owner, plot, and survey number has been submitted more than once.")
        if plot_counts.get(normalized_plot, 0) > 1:
            warnings.append("This plot number appears in multiple land record submissions.")

        if len(record.history) > 6 or sum(
            event.event_type == "resubmitted" for event in record.history
        ) >= 2:
            warnings.append("This record has an unusually high number of changes or re-submissions.")

        hashes_by_name: dict[str, set[str]] = {}
        for document in record.documents:
            if not verify_document_hash(
                document.file_url,
                document.file_hash,
                document.s3_key,
            ):
                warnings.append(f"Document hash mismatch or missing file: {document.file_name}.")
            if document.file_hash:
                hashes_by_name.setdefault(document.file_name.casefold(), set()).add(
                    document.file_hash.casefold()
                )
        if any(len(hashes) > 1 for hashes in hashes_by_name.values()):
            warnings.append("A document with the same filename was re-uploaded with different content.")

        if warnings:
            anomalies.append({
                "record_id": record.record_id,
                "warnings": list(dict.fromkeys(warnings)),
            })
    return anomalies


@router.get("/public/{record_id}")
def get_public_verification(
    record_id: str,
    db: Session = Depends(get_db),
):
    land = (
        db.query(LandRecord)
        .options(selectinload(LandRecord.documents))
        .filter(LandRecord.record_id == record_id)
        .first()
    )
    if not land or land.status != "approved" or not land.blockchain_hash:
        raise HTTPException(status_code=404, detail="Verified land record not found")

    try:
        anchor = get_anchor_from_chain(land.record_id)
    except Exception as exc:
        raise HTTPException(
            status_code=502,
            detail="Blockchain verification is temporarily unavailable.",
        ) from exc
    database_hash = compute_payload_hash(build_anchor_payload(land))

    return {
        "record_id": land.record_id,
        "owner_name": land.owner_name,
        "plot_number": land.plot_number,
        "status": land.status,
        "blockchain_hash": land.blockchain_hash,
        "block_number": land.block_number,
        "blockchain_verified": (
            anchor["exists"]
            and anchor["data_hash"].lower() == database_hash.lower()
        ),
        "latitude": land.latitude,
        "longitude": land.longitude,
        "land_map": land.land_map,
        "documents": [
            {
                "file_hash": document.file_hash,
                "hash_matches": verify_document_hash(
                    document.file_url,
                    document.file_hash,
                    document.s3_key,
                ),
            }
            for document in land.documents
        ],
        "verification_url": f"{PUBLIC_APP_URL}/verify/{land.record_id}",
    }


@router.get("/public/{record_id}/qr")
def get_public_verification_qr(record_id: str, db: Session = Depends(get_db)):
    land = db.query(LandRecord).filter(LandRecord.record_id == record_id).first()
    if not land or land.status != "approved" or not land.blockchain_hash:
        raise HTTPException(status_code=404, detail="Verified land record not found")

    image = qrcode.make(f"{PUBLIC_APP_URL}/verify/{land.record_id}")
    output = BytesIO()
    image.save(output, format="PNG")
    return Response(content=output.getvalue(), media_type="image/png")


@router.get("/{land_id}/history")
def get_land_history(
    land_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    land = db.query(LandRecord).filter(LandRecord.id == land_id).first()
    if not land or (current_user.role != "admin" and land.created_by != current_user.id):
        raise HTTPException(status_code=404, detail="Land record not found")
    return [
        {
            "id": event.id,
            "event_type": event.event_type,
            "status": event.status,
            "detail": event.detail,
            "actor_name": event.actor_name,
            "actor_role": event.actor_role,
            "created_at": event.created_at,
        }
        for event in db.query(LandRecordHistory)
        .filter(LandRecordHistory.land_record_id == land.id)
        .order_by(LandRecordHistory.created_at, LandRecordHistory.id)
        .all()
    ]


@router.get("/{land_id}", response_model=LandRecordOut)
def get_land(
    land_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    land = db.query(LandRecord).filter(LandRecord.id == land_id).first()

    if not land:
        raise HTTPException(status_code=404, detail="Land record not found")
    if current_user.role != "admin" and land.created_by != current_user.id:
        raise HTTPException(status_code=404, detail="Land record not found")

    return land


@router.patch("/{land_id}/status")
def update_status(
    land_id: int,
    payload: LandRecordUpdateStatus,
    db: Session = Depends(get_db),
    admin_user=Depends(require_admin),
):
    land = db.query(LandRecord).filter(LandRecord.id == land_id).first()

    if not land:
        raise HTTPException(status_code=404, detail="Land record not found")

    if payload.status not in {"under_review", "rejected"}:
        raise HTTPException(
            status_code=400,
            detail="Only under_review or rejected status updates are allowed here",
        )
    if payload.status == "under_review":
        if land.status != "pending":
            raise HTTPException(
                status_code=409,
                detail="Only pending records can be moved under review",
            )
        land.status = "under_review"
        detail = "Administrator started reviewing this land record."
    else:
        rejection_reason = (payload.rejection_reason or "").strip()
        if len(rejection_reason) < 5:
            raise HTTPException(
                status_code=422,
                detail="A rejection reason of at least 5 characters is required",
            )
        if land.status not in {"pending", "under_review"} or land.blockchain_hash:
            raise HTTPException(
                status_code=409,
                detail="Only unanchored records under review can be rejected",
            )
        land.status = "rejected"
        land.rejection_reason = rejection_reason
        detail = f"Record rejected: {rejection_reason}"

    land.reviewed_at = datetime.now(timezone.utc)
    land.reviewed_by_name = admin_user.full_name
    db.add(
        LandRecordHistory(
            land_record_id=land.id,
            event_type=payload.status,
            status=land.status,
            detail=detail,
            actor_name=admin_user.full_name,
            actor_role="admin",
        )
    )
    db.commit()
    db.refresh(land)

    return {"message": "Status updated", "blockchain_hash": None}
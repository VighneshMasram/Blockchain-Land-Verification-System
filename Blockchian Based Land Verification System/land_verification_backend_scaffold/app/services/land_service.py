import uuid
from sqlalchemy.orm import Session

from app.models.land_record import LandRecord
from app.models.land_record_history import LandRecordHistory


def make_record_id() -> str:
    # Always unique, even if the same owner/plot is submitted again
    return f"LR-{uuid.uuid4().hex[:10].upper()}"


def create_land_record(
    db: Session,
    owner_name: str,
    plot_number: str,
    latitude: float,
    longitude: float,
    survey_number: str | None = None,
    area: str | None = None,
    land_type: str | None = None,
    village: str | None = None,
    taluka: str | None = None,
    district: str | None = None,
    state: str | None = None,
    pincode: str | None = None,
    map_zoom: int | None = None,
    map_marker: str | None = None,
    description: str | None = None,
    land_map: str | None = None,
    created_by: int | None = None,
    actor_name: str | None = None,
):
    record_id = make_record_id()

    land = LandRecord(
        record_id=record_id,
        owner_name=owner_name.strip(),
        plot_number=plot_number.strip(),
        survey_number=survey_number.strip() if survey_number else None,
        area=area,
        land_type=land_type,
        village=village,
        taluka=taluka,
        district=district,
        state=state,
        pincode=pincode,
        description=description.strip() if description else None,
        land_map=land_map,
        latitude=latitude,
        longitude=longitude,
        map_zoom=map_zoom,
        map_marker=map_marker,
        status="pending",
        created_by=created_by,
    )

    db.add(land)
    db.flush()
    db.add(
        LandRecordHistory(
            land_record_id=land.id,
            event_type="submitted",
            status="pending",
            detail="Land verification request submitted.",
            actor_name=actor_name or owner_name.strip(),
            actor_role="user",
        )
    )
    db.commit()
    db.refresh(land)
    return land
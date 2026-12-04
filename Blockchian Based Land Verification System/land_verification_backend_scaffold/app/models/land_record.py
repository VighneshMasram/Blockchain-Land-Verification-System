from sqlalchemy import BigInteger, Boolean, Column, Integer, String, DateTime, ForeignKey, Text, Float, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class LandRecord(Base):
    __tablename__ = "land_records"

    id = Column(Integer, primary_key=True, index=True)
    record_id = Column(String(100), unique=True, index=True, nullable=False)
    owner_name = Column(String(150), nullable=False)
    plot_number = Column(String(100), index=True, nullable=False)
    survey_number = Column(String(100), index=True, nullable=True)
    area = Column(String(60), nullable=True)
    land_type = Column(String(30), nullable=True)
    village = Column(String(100), nullable=True)
    taluka = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    pincode = Column(String(10), nullable=True)
    description = Column(Text, nullable=True)
    land_map = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    map_zoom = Column(Integer, nullable=True)
    map_marker = Column(String(100), nullable=True)
    property_image_url = Column(Text, nullable=True)
    satellite_image_url = Column(Text, nullable=True)
    market_value = Column(String(50), nullable=True)
    tax_status = Column(String(30), nullable=True)
    encumbrance_status = Column(String(30), nullable=True)
    risk_score = Column(Float, nullable=True)
    fraud_flag = Column(Boolean, nullable=False, default=False, server_default="false")
    last_inspection_at = Column(DateTime(timezone=True), nullable=True)
    ipfs_hash = Column(String(100), nullable=True)
    qr_code_url = Column(Text, nullable=True)
    digital_signature = Column(String(255), nullable=True)
    status = Column(String(20), default="pending", nullable=False)
    reviewed_at = Column(DateTime(timezone=True), nullable=True)
    reviewed_by_name = Column(String(150), nullable=True)
    rejection_reason = Column(Text, nullable=True)
    blockchain_hash = Column(String(255), nullable=True)
    block_number = Column(BigInteger, nullable=True)
    verified_at = Column(BigInteger, nullable=True)
    created_by = Column(Integer, ForeignKey("users.id"), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    created_by_user = relationship("User", back_populates="land_records")
    documents = relationship(
        "Document",
        back_populates="land_record",
        cascade="all, delete-orphan",
    )
    history = relationship(
        "LandRecordHistory",
        back_populates="land_record",
        cascade="all, delete-orphan",
        order_by="LandRecordHistory.created_at",
    )
from sqlalchemy import Column, Date, Integer, String, DateTime, Text, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(150), nullable=False)
    email = Column(String(150), unique=True, index=True, nullable=False)
    phone = Column(String(20), unique=True, index=True, nullable=False)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), nullable=False, default="user")
    admin_title = Column(String(80), nullable=True)
    masked_aadhaar = Column(String(14), nullable=True)
    masked_pan = Column(String(10), nullable=True)
    date_of_birth = Column(Date, nullable=True)
    gender = Column(String(30), nullable=True)
    address = Column(Text, nullable=True)
    village = Column(String(100), nullable=True)
    taluka = Column(String(100), nullable=True)
    district = Column(String(100), nullable=True)
    state = Column(String(100), nullable=True)
    pincode = Column(String(10), nullable=True)
    profile_image_url = Column(Text, nullable=True)
    wallet_address = Column(String(42), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    land_records = relationship("LandRecord", back_populates="created_by_user")
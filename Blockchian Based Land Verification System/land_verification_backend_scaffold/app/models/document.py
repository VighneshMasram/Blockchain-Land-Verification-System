from sqlalchemy import Boolean, Column, Integer, String, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class Document(Base):
    __tablename__ = "documents"

    id = Column(Integer, primary_key=True, index=True)
    land_record_id = Column(Integer, ForeignKey("land_records.id"), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_url = Column(Text, nullable=False)
    file_hash = Column(String(255), nullable=True)
    s3_key = Column(String(1024), nullable=True)
    content_type = Column(String(255), nullable=True)
    document_type = Column(String(60), nullable=True)
    is_verified = Column(Boolean, nullable=False, default=False, server_default="false")
    uploaded_at = Column(DateTime(timezone=True), server_default=func.now())

    land_record = relationship("LandRecord", back_populates="documents")
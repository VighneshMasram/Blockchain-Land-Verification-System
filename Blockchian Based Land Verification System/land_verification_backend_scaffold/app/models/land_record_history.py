from sqlalchemy import Column, DateTime, ForeignKey, Integer, String, Text, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class LandRecordHistory(Base):
    __tablename__ = "land_record_history"

    id = Column(Integer, primary_key=True, index=True)
    land_record_id = Column(Integer, ForeignKey("land_records.id"), nullable=False, index=True)
    event_type = Column(String(40), nullable=False)
    status = Column(String(20), nullable=False)
    detail = Column(Text, nullable=True)
    actor_name = Column(String(150), nullable=True)
    actor_role = Column(String(20), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    land_record = relationship("LandRecord", back_populates="history")

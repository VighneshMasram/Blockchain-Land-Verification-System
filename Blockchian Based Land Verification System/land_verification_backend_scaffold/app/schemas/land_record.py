from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class LandRecordBase(BaseModel):
    owner_name: str
    plot_number: str
    survey_number: Optional[str] = None
    description: Optional[str] = None

class LandRecordCreate(LandRecordBase):
    pass

class LandRecordResponse(LandRecordBase):
    id: int
    record_id: str
    status: str
    blockchain_hash: Optional[str] = None
    created_by: Optional[int] = None
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True
from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional, List


class DocumentOut(BaseModel):
    id: int
    file_name: str
    file_url: str
    file_hash: Optional[str] = None
    content_type: Optional[str] = None
    document_type: Optional[str] = None
    is_verified: bool = False
    uploaded_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class LandRecordCreate(BaseModel):
    owner_name: str
    plot_number: str
    survey_number: Optional[str] = None
    area: Optional[str] = None
    land_type: Optional[str] = None
    village: Optional[str] = None
    taluka: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    map_zoom: Optional[int] = None
    map_marker: Optional[str] = None
    description: Optional[str] = None
    land_map: Optional[str] = None
    latitude: float = Field(ge=-90, le=90)
    longitude: float = Field(ge=-180, le=180)


class LandRecordUpdateStatus(BaseModel):
    status: str
    rejection_reason: Optional[str] = Field(default=None, min_length=5, max_length=2000)


class LandRecordOut(BaseModel):
    id: int
    record_id: str
    owner_name: str
    plot_number: str
    survey_number: Optional[str] = None
    area: Optional[str] = None
    land_type: Optional[str] = None
    village: Optional[str] = None
    taluka: Optional[str] = None
    district: Optional[str] = None
    state: Optional[str] = None
    pincode: Optional[str] = None
    description: Optional[str] = None
    land_map: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    map_zoom: Optional[int] = None
    map_marker: Optional[str] = None
    property_image_url: Optional[str] = None
    satellite_image_url: Optional[str] = None
    market_value: Optional[str] = None
    tax_status: Optional[str] = None
    encumbrance_status: Optional[str] = None
    risk_score: Optional[float] = None
    fraud_flag: bool = False
    last_inspection_at: Optional[datetime] = None
    ipfs_hash: Optional[str] = None
    qr_code_url: Optional[str] = None
    digital_signature: Optional[str] = None
    status: str
    created_at: Optional[datetime] = None
    reviewed_at: Optional[datetime] = None
    reviewed_by_name: Optional[str] = None
    rejection_reason: Optional[str] = None
    blockchain_hash: Optional[str] = None
    block_number: Optional[int] = None
    verified_at: Optional[int] = None
    created_by: Optional[int] = None
    documents: List[DocumentOut] = []

    model_config = ConfigDict(from_attributes=True)
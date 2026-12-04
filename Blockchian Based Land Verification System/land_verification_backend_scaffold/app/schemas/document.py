from pydantic import BaseModel


class DocumentCreate(BaseModel):
    land_record_id: int
    file_name: str
    file_url: str
    file_hash: str | None = None

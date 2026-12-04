from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import auth, land, upload, blockchain, profile
from app.db.session import engine, Base
from app.db.migrations import (
    migrate_demo_metadata_columns,
    migrate_land_blockchain_columns,
    migrate_land_location_columns,
    migrate_legacy_document_timestamp,
    migrate_land_review_columns,
    migrate_document_s3_columns,
)
from app.models import user, land_record, document, land_record_history

migrate_legacy_document_timestamp(engine)
migrate_land_location_columns(engine)
migrate_land_blockchain_columns(engine)
migrate_demo_metadata_columns(engine)
migrate_land_review_columns(engine)
migrate_document_s3_columns(engine)
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Land Verification Backend",
    version="1.0.0",
    description="Backend for blockchain-based land verification system.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router, prefix="/auth", tags=["auth"])
app.include_router(land.router, prefix="/lands", tags=["lands"])
app.include_router(land.admin_documents_router, tags=["admin"])
app.include_router(upload.router, prefix="/upload", tags=["upload"])
app.include_router(blockchain.router, prefix="/blockchain", tags=["blockchain"])
app.include_router(profile.router, prefix="/profile", tags=["profile"])


@app.get("/")
def root():
    return {"message": "Land Verification Backend is running", "status": "ok"}
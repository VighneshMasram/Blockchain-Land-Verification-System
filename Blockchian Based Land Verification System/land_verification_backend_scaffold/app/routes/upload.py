from fastapi import APIRouter, Depends, File, UploadFile, HTTPException
from fastapi.responses import FileResponse, StreamingResponse
from sqlalchemy.orm import Session
import hashlib
import logging
import os
from urllib.parse import quote

from app.core.dependencies import get_current_user
from app.db.session import get_db
from app.models.document import Document
from app.models.land_record import LandRecord
from app.models.land_record_history import LandRecordHistory
from app.services.file_service import resolve_uploaded_file
from app.services.s3_service import (
    delete_s3_file,
    get_s3_file_stream,
    upload_file_to_s3,
)

router = APIRouter()
logger = logging.getLogger(__name__)
MAX_UPLOAD_SIZE = 20 * 1024 * 1024


@router.get("/documents/{document_id}")
def view_land_document(
    document_id: int,
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    document = db.query(Document).filter(Document.id == document_id).first()
    if not document:
        raise HTTPException(status_code=404, detail="Document not found")

    land = db.query(LandRecord).filter(LandRecord.id == document.land_record_id).first()
    if not land or (current_user.role != "admin" and land.created_by != current_user.id):
        raise HTTPException(status_code=404, detail="Document not found")

    if document.s3_key:
        try:
            body = get_s3_file_stream(document.s3_key)

            def stream_document():
                try:
                    yield from body.iter_chunks(chunk_size=1024 * 1024)
                finally:
                    body.close()

            return StreamingResponse(
                stream_document(),
                media_type=document.content_type or "application/octet-stream",
                headers={
                    "Content-Disposition": (
                        f"inline; filename*=UTF-8''{quote(document.file_name)}"
                    )
                },
            )
        except Exception as error:
            raise HTTPException(
                status_code=502,
                detail="Unable to retrieve the document from S3.",
            ) from error

    file_path = resolve_uploaded_file(document.file_url)
    if not file_path:
        raise HTTPException(status_code=404, detail="Document file not found")

    return FileResponse(
        path=file_path,
        filename=document.file_name,
        content_disposition_type="inline",
    )


@router.post("/{land_id}")
def upload_land_document(
    land_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user=Depends(get_current_user),
):
    land = db.query(LandRecord).filter(LandRecord.id == land_id).first()
    if not land:
        raise HTTPException(status_code=404, detail="Land record not found")

    if current_user.role != "admin" and land.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Not allowed to upload for this record")
    if land.status != "pending" or land.blockchain_hash:
        raise HTTPException(
            status_code=409,
            detail="Documents cannot be changed after a record has been decided",
        )

    safe_filename = os.path.basename((file.filename or "document").replace("\\", "/"))
    file_digest = hashlib.sha256()
    total_size = 0
    while chunk := file.file.read(1024 * 1024):
        total_size += len(chunk)
        if total_size > MAX_UPLOAD_SIZE:
            file.file.close()
            raise HTTPException(status_code=413, detail="Uploaded documents must be 20 MB or smaller")
        file_digest.update(chunk)

    file.file.seek(0)

    previous_documents = db.query(Document).filter(
        Document.land_record_id == land.id
    ).count()

    try:
        file_url, object_key = upload_file_to_s3(
            file.file,
            safe_filename,
            file.content_type,
        )
    except ValueError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except RuntimeError as error:
        raise HTTPException(status_code=502, detail=str(error)) from error

    document = Document(
        land_record_id=land.id,
        file_name=safe_filename,
        file_url=file_url,
        file_hash=file_digest.hexdigest(),
        s3_key=object_key,
        content_type=file.content_type,
        is_verified=True,
    )

    try:
        db.add(document)
        db.flush()
        db.add(
            LandRecordHistory(
                land_record_id=land.id,
                event_type="resubmitted" if previous_documents else "documents_uploaded",
                status=land.status,
                detail=(
                    f"Updated document uploaded: {safe_filename}"
                    if previous_documents
                    else f"Document uploaded: {safe_filename}"
                ),
                actor_name=current_user.full_name,
                actor_role=current_user.role,
            )
        )
        db.commit()
        db.refresh(document)
    except Exception:
        db.rollback()
        try:
            delete_s3_file(object_key)
        except Exception:
            logger.exception("Could not remove unreferenced S3 object %s", object_key)
        raise

    duplicate_content = db.query(Document).filter(
        Document.file_hash == document.file_hash,
        Document.id != document.id,
    ).first() is not None

    return {
        "message": "File uploaded successfully",
        "document_id": document.id,
        "land_id": land.id,
        "file_hash": document.file_hash,
        "file_url": document.file_url,
        "object_key": document.s3_key,
        "duplicate_content": duplicate_content,
    }
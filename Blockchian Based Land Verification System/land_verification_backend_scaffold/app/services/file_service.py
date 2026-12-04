import hashlib
from pathlib import Path

from app.services.s3_service import calculate_s3_file_hash

UPLOAD_DIR = Path(__file__).resolve().parents[2] / "uploads"


def build_file_url(filename: str) -> str:
    return f"https://storage.example.com/{filename}"


def resolve_uploaded_file(file_url: str) -> Path | None:
    relative_path = file_url.replace("\\", "/")
    if relative_path.startswith("uploads/"):
        relative_path = relative_path[len("uploads/"):]
    candidate = (UPLOAD_DIR / relative_path).resolve()
    upload_root = UPLOAD_DIR.resolve()
    if upload_root not in candidate.parents or not candidate.is_file():
        return None
    return candidate


def calculate_file_hash(file_path: Path) -> str:
    digest = hashlib.sha256()
    with file_path.open("rb") as uploaded_file:
        for chunk in iter(lambda: uploaded_file.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def verify_document_hash(
    file_url: str,
    expected_hash: str | None,
    s3_key: str | None = None,
) -> bool:
    if not expected_hash:
        return False
    if s3_key:
        current_hash = calculate_s3_file_hash(s3_key)
        return current_hash is not None and current_hash.lower() == expected_hash.lower()

    file_path = resolve_uploaded_file(file_url)
    return bool(
        file_path
        and calculate_file_hash(file_path).lower() == expected_hash.lower()
    )

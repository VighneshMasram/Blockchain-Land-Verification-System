import hashlib
import os
import uuid
from typing import Tuple
from urllib.parse import quote

import boto3
from botocore.exceptions import BotoCoreError, ClientError
from dotenv import load_dotenv

load_dotenv()

AWS_REGION = os.getenv("AWS_REGION")
S3_BUCKET_NAME = os.getenv("S3_BUCKET_NAME")

s3_client = boto3.client("s3", region_name=AWS_REGION)


def upload_file_to_s3(
    file_obj,
    filename: str,
    content_type: str | None = None,
) -> Tuple[str, str]:
    if not S3_BUCKET_NAME:
        raise ValueError("S3_BUCKET_NAME is not set")
    if not AWS_REGION:
        raise ValueError("AWS_REGION is not set")

    safe_name = os.path.basename(filename.replace("\\", "/")).replace(" ", "_")
    object_key = f"land-documents/{uuid.uuid4().hex}_{safe_name}"

    extra_args = {}
    if content_type:
        extra_args["ContentType"] = content_type

    try:
        if extra_args:
            s3_client.upload_fileobj(
                file_obj,
                S3_BUCKET_NAME,
                object_key,
                ExtraArgs=extra_args,
            )
        else:
            s3_client.upload_fileobj(
                file_obj,
                S3_BUCKET_NAME,
                object_key,
            )
    except ClientError as error:
        raise RuntimeError(f"S3 upload failed: {error}") from error
    except BotoCoreError as error:
        raise RuntimeError(f"S3 upload failed: {error}") from error

    file_url = f"https://{S3_BUCKET_NAME}.s3.{AWS_REGION}.amazonaws.com/{quote(object_key, safe='/')}"
    return file_url, object_key


def get_s3_file_stream(object_key: str):
    if not S3_BUCKET_NAME:
        raise ValueError("S3_BUCKET_NAME is not set")
    try:
        return s3_client.get_object(Bucket=S3_BUCKET_NAME, Key=object_key)["Body"]
    except (ClientError, BotoCoreError) as error:
        raise RuntimeError(f"Unable to read S3 document: {error}") from error


def calculate_s3_file_hash(object_key: str) -> str | None:
    if not S3_BUCKET_NAME:
        raise ValueError("S3_BUCKET_NAME is not set")
    try:
        response = s3_client.get_object(Bucket=S3_BUCKET_NAME, Key=object_key)
    except ClientError as error:
        error_code = error.response.get("Error", {}).get("Code")
        if error_code in {"NoSuchKey", "404", "NotFound"}:
            return None
        raise RuntimeError(f"Unable to verify S3 document: {error}") from error
    except BotoCoreError as error:
        raise RuntimeError(f"Unable to verify S3 document: {error}") from error

    digest = hashlib.sha256()
    body = response["Body"]
    try:
        for chunk in iter(lambda: body.read(1024 * 1024), b""):
            digest.update(chunk)
    finally:
        body.close()
    return digest.hexdigest()


def delete_s3_file(object_key: str) -> None:
    if not S3_BUCKET_NAME:
        raise ValueError("S3_BUCKET_NAME is not set")
    try:
        s3_client.delete_object(Bucket=S3_BUCKET_NAME, Key=object_key)
    except (ClientError, BotoCoreError) as error:
        raise RuntimeError(f"Unable to remove uploaded S3 object: {error}") from error

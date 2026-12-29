"""
Optional persistent object storage for FAISS index archives backed by a PRIVATE
Supabase Storage bucket. Active only when SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY
are configured (e.g., on Render Free ephemeral containers).
"""

import io
import logging
import os
import re
import tarfile
from typing import Optional
import httpx
from app.config import settings

logger = logging.getLogger(__name__)

_SAFE_ID_PATTERN = re.compile(r"^[A-Za-z0-9_-]+$")
_ALLOWED_INDEX_FILES = {"index.faiss", "index.pkl"}
_MAX_ARCHIVE_BYTES = 25 * 1024 * 1024  # 25 MB safety cap per document index archive

_storage_client = httpx.Client(
    timeout=httpx.Timeout(60.0, connect=10.0),
    follow_redirects=False,
    limits=httpx.Limits(max_connections=10, max_keepalive_connections=5),
)


def is_enabled() -> bool:
    url = (settings.supabase_url or "").strip()
    key = (settings.supabase_service_role_key or "").strip()
    return bool(url) and bool(key)


def _archive_object_path(document_id: str) -> Optional[str]:
    clean = str(document_id or "").strip()
    if not clean or not _SAFE_ID_PATTERN.match(clean):
        return None
    return f"faiss/doc_{clean}.tar.gz"


def _object_endpoint(obj_path: str) -> str:
    base = (settings.supabase_url or "").strip().rstrip("/")
    bucket = (settings.supabase_bucket or "intellilearn-files").strip() or "intellilearn-files"
    return f"{base}/storage/v1/object/{bucket}/{obj_path}"


def _auth_headers(extra: Optional[dict] = None) -> dict:
    key = (settings.supabase_service_role_key or "").strip()
    headers = {"apikey": key}
    # Modern Supabase sb_secret_ keys authenticate strictly via apikey; legacy JWT keys also use Bearer.
    if not key.startswith("sb_"):
        headers["Authorization"] = f"Bearer {key}"
    if extra:
        headers.update(extra)
    return headers


def upload_index_archive(document_id: str, index_dir: str) -> bool:
    if not is_enabled():
        return False
    obj_path = _archive_object_path(document_id)
    if not obj_path:
        return False

    present_files = [
        name for name in sorted(_ALLOWED_INDEX_FILES)
        if os.path.isfile(os.path.join(index_dir, name))
    ]
    if not present_files:
        return False

    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode="w:gz") as tar:
        for name in present_files:
            full_path = os.path.join(index_dir, name)
            tar.add(full_path, arcname=name)

    payload = buf.getvalue()
    if len(payload) > _MAX_ARCHIVE_BYTES:
        logger.warning("Skipping Supabase FAISS upload for doc=%s: archive %d bytes exceeds cap", document_id, len(payload))
        return False

    try:
        resp = _storage_client.post(
            _object_endpoint(obj_path),
            headers=_auth_headers({"x-upsert": "true", "Content-Type": "application/gzip"}),
            content=payload,
        )
        if 200 <= resp.status_code < 300:
            return True
        logger.warning("Supabase FAISS upload failed for doc=%s: HTTP %d", document_id, resp.status_code)
        return False
    except Exception as exc:
        logger.warning("Supabase FAISS upload error for doc=%s: %s", document_id, type(exc).__name__)
        return False


def download_index_archive(document_id: str, target_dir: str) -> bool:
    if not is_enabled():
        return False
    obj_path = _archive_object_path(document_id)
    if not obj_path:
        return False

    try:
        resp = _storage_client.get(
            _object_endpoint(obj_path),
            headers=_auth_headers(),
        )
        if resp.status_code != 200 or not resp.content:
            return False
        if len(resp.content) > _MAX_ARCHIVE_BYTES:
            logger.warning("Rejected oversized FAISS archive for doc=%s (%d bytes)", document_id, len(resp.content))
            return False

        os.makedirs(target_dir, exist_ok=True)
        extracted = 0
        with tarfile.open(fileobj=io.BytesIO(resp.content), mode="r:gz") as tar:
            for member in tar.getmembers():
                # Strictly whitelist regular index files (prevents Zip-Slip / symlink traversal)
                if not member.isfile():
                    continue
                if "/" in member.name or "\\" in member.name or member.name not in _ALLOWED_INDEX_FILES:
                    continue
                if member.size < 0 or member.size > _MAX_ARCHIVE_BYTES * 4:
                    continue
                src = tar.extractfile(member)
                if src is None:
                    continue
                dest_path = os.path.join(target_dir, member.name)
                with open(dest_path, "wb") as out:
                    out.write(src.read())
                extracted += 1
        return extracted > 0
    except Exception as exc:
        logger.warning("Supabase FAISS download error for doc=%s: %s", document_id, type(exc).__name__)
        return False


def delete_index_archive(document_id: str) -> bool:
    if not is_enabled():
        return False
    obj_path = _archive_object_path(document_id)
    if not obj_path:
        return False
    try:
        resp = _storage_client.delete(
            _object_endpoint(obj_path),
            headers=_auth_headers(),
        )
        return 200 <= resp.status_code < 300 or resp.status_code == 404
    except Exception as exc:
        logger.warning("Supabase FAISS delete error for doc=%s: %s", document_id, type(exc).__name__)
        return False

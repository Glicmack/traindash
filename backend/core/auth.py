from __future__ import annotations

import hashlib
import secrets
from typing import Optional

from fastapi import HTTPException, Request


def generate_api_key() -> str:
    return f"tdash_sk_{secrets.token_hex(24)}"


def hash_key(key: str) -> str:
    return hashlib.sha256(key.encode("utf-8")).hexdigest()


def verify_key(provided: str, stored_hash: str) -> bool:
    return secrets.compare_digest(hash_key(provided), stored_hash)


def extract_bearer(request: Request) -> Optional[str]:
    auth = request.headers.get("Authorization") or request.headers.get("authorization")
    if not auth:
        return None
    parts = auth.split()
    if len(parts) != 2 or parts[0].lower() != "bearer":
        return None
    return parts[1]


def require_run_auth(request: Request, run_id: str) -> str:
    """FastAPI dependency: validates Bearer token against the run's stored hash.

    Returns the api_key on success; raises 401 otherwise.
    """
    from storage.run_store import RunStore  # local import to avoid circular

    token = extract_bearer(request)
    if not token:
        raise HTTPException(status_code=401, detail="Missing Authorization: Bearer header.")

    run = RunStore.get_run(run_id)
    if run is None:
        raise HTTPException(status_code=404, detail=f"Run '{run_id}' not found.")

    stored_hash = run.get("api_key_hash")
    if not stored_hash:
        raise HTTPException(status_code=403, detail="This run does not accept external writes.")

    if not verify_key(token, stored_hash):
        raise HTTPException(status_code=401, detail="Invalid API key.")
    return token

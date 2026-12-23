"""
Thread-safe JSON persistence and rate limiting for private UPI supporter submissions.

Records are stored in data/supporters.json (gitignored) and are ONLY readable via
the admin endpoints authenticated with SUPPORTERS_ADMIN_KEY (constant-time compare).
"""

from __future__ import annotations

import hmac
import json
import math
import os
import tempfile
import threading
import time
import uuid
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Deque, Dict, List, Optional

REPO_ROOT = Path(__file__).resolve().parent.parent
DATA_FILE = Path(os.environ.get("SUPPORTERS_DATA_FILE", str(REPO_ROOT / "data" / "supporters.json")))

_LOCK = threading.Lock()
_RATE_LOCK = threading.Lock()
_RATE_BUCKETS: Dict[str, Deque[float]] = defaultdict(deque)
RATE_LIMIT_MAX = 10
RATE_LIMIT_WINDOW_S = 600.0  # 10 minutes


def _utc_now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _read_all_unlocked() -> List[Dict[str, Any]]:
    if not DATA_FILE.exists():
        return []
    try:
        raw = DATA_FILE.read_text(encoding="utf-8").strip()
        if not raw:
            return []
        data = json.loads(raw)
        if isinstance(data, list):
            return data
        return []
    except Exception:
        return []


def _write_all_unlocked(records: List[Dict[str, Any]]) -> None:
    DATA_FILE.parent.mkdir(parents=True, exist_ok=True)
    fd, tmp_path = tempfile.mkstemp(prefix=".supporters_", suffix=".tmp", dir=str(DATA_FILE.parent))
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as fh:
            json.dump(records, fh, indent=2, ensure_ascii=False)
            fh.flush()
            os.fsync(fh.fileno())
        os.replace(tmp_path, DATA_FILE)
    except Exception:
        try:
            os.unlink(tmp_path)
        except OSError:
            pass
        raise


def check_rate_limit(client_key: str) -> bool:
    """Return True if request is allowed, False if rate limit exceeded."""
    now = time.monotonic()
    with _RATE_LOCK:
        bucket = _RATE_BUCKETS[client_key]
        while bucket and now - bucket[0] > RATE_LIMIT_WINDOW_S:
            bucket.popleft()
        if len(bucket) >= RATE_LIMIT_MAX:
            return False
        bucket.append(now)
        return True


def verify_admin_key(provided_key: Optional[str]) -> tuple[bool, int, str]:
    """
    Validate X-Admin-Key against SUPPORTERS_ADMIN_KEY using constant-time compare.
    Returns (ok, http_status, detail).
    """
    configured = os.environ.get("SUPPORTERS_ADMIN_KEY", "")
    if not configured:
        return False, 503, "SUPPORTERS_ADMIN_KEY is not configured on the server."
    if not provided_key or not hmac.compare_digest(provided_key.encode("utf-8"), configured.encode("utf-8")):
        return False, 401, "Invalid or missing X-Admin-Key header."
    return True, 200, "ok"


def create_supporter(
    name: str,
    amount: float,
    utr: Optional[str] = None,
    note: Optional[str] = None,
) -> Dict[str, Any]:
    """Validate and persist a new supporter record initialized to status='pending'."""
    clean_name = (name or "").strip()
    if not clean_name:
        raise ValueError("Name is required.")
    if len(clean_name) > 120:
        raise ValueError("Name must be 120 characters or fewer.")

    if not math.isfinite(amount) or amount < 1:
        raise ValueError("Amount paid must be at least ₹1.")
    clean_amount = round(float(amount), 2)

    clean_utr = (utr or "").strip() or None
    if clean_utr and len(clean_utr) > 64:
        raise ValueError("UPI Reference / UTR must be 64 characters or fewer.")

    clean_note = (note or "").strip() or None
    if clean_note and len(clean_note) > 400:
        raise ValueError("Note must be 400 characters or fewer.")

    record: Dict[str, Any] = {
        "id": uuid.uuid4().hex[:10],
        "name": clean_name,
        "amount": clean_amount,
        "utr": clean_utr,
        "note": clean_note,
        "status": "pending",  # ALWAYS pending on creation; never auto-verify.
        "createdAt": _utc_now_iso(),
        "verifiedAt": None,
    }

    with _LOCK:
        records = _read_all_unlocked()
        records.append(record)
        _write_all_unlocked(records)

    return record


def list_supporters() -> List[Dict[str, Any]]:
    """Return all supporter records sorted newest-first (admin only)."""
    with _LOCK:
        records = _read_all_unlocked()
    return sorted(records, key=lambda r: r.get("createdAt", ""), reverse=True)


def summarize_supporters(records: List[Dict[str, Any]]) -> Dict[str, Any]:
    summary: Dict[str, Any] = {
        "totalCount": len(records),
        "pendingCount": 0,
        "verifiedCount": 0,
        "rejectedCount": 0,
        "pendingAmount": 0.0,
        "verifiedAmount": 0.0,
        "rejectedAmount": 0.0,
    }
    for r in records:
        st = r.get("status", "pending")
        amt = float(r.get("amount", 0.0))
        if st == "verified":
            summary["verifiedCount"] += 1
            summary["verifiedAmount"] = round(summary["verifiedAmount"] + amt, 2)
        elif st == "rejected":
            summary["rejectedCount"] += 1
            summary["rejectedAmount"] = round(summary["rejectedAmount"] + amt, 2)
        else:
            summary["pendingCount"] += 1
            summary["pendingAmount"] = round(summary["pendingAmount"] + amt, 2)
    return summary


def update_status(supporter_id: str, new_status: str) -> Optional[Dict[str, Any]]:
    """Update a supporter record's status ('verified' or 'rejected')."""
    with _LOCK:
        records = _read_all_unlocked()
        for r in records:
            if r.get("id") == supporter_id:
                r["status"] = new_status
                if new_status == "verified":
                    r["verifiedAt"] = _utc_now_iso()
                else:
                    r["verifiedAt"] = None
                _write_all_unlocked(records)
                return r
    return None


def delete_supporter(supporter_id: str) -> bool:
    """Remove a supporter record by ID. Return True if deleted."""
    with _LOCK:
        records = _read_all_unlocked()
        kept = [r for r in records if r.get("id") != supporter_id]
        if len(kept) == len(records):
            return False
        _write_all_unlocked(kept)
        return True

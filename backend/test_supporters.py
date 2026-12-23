"""Unit & API tests for the private UPI supporters endpoints."""

from __future__ import annotations

import os
import tempfile
import unittest
from pathlib import Path

from fastapi.testclient import TestClient

from backend import supporters
from backend.main import app


class SupportersAPITests(unittest.TestCase):
    def setUp(self) -> None:
        self._tmpdir = tempfile.TemporaryDirectory()
        self._orig_file = supporters.DATA_FILE
        supporters.DATA_FILE = Path(self._tmpdir.name) / "supporters.json"
        supporters._RATE_BUCKETS.clear()
        self._orig_key = os.environ.get("SUPPORTERS_ADMIN_KEY")
        os.environ["SUPPORTERS_ADMIN_KEY"] = "test-secret-key-123"
        self.client = TestClient(app)

    def tearDown(self) -> None:
        supporters.DATA_FILE = self._orig_file
        if self._orig_key is None:
            os.environ.pop("SUPPORTERS_ADMIN_KEY", None)
        else:
            os.environ["SUPPORTERS_ADMIN_KEY"] = self._orig_key
        self._tmpdir.cleanup()

    def test_create_validation_and_pending_status(self) -> None:
        bad_name = self.client.post("/api/supporters", json={"name": "   ", "amount": 35})
        self.assertEqual(bad_name.status_code, 400)

        bad_amt = self.client.post("/api/supporters", json={"name": "Asha", "amount": 0.5})
        self.assertEqual(bad_amt.status_code, 400)

        ok = self.client.post(
            "/api/supporters",
            json={"name": "  Asha  ", "amount": 35.456, "utr": "435612345678", "note": "Great tool!"},
        )
        self.assertEqual(ok.status_code, 201)
        body = ok.json()
        self.assertEqual(body["status"], "pending")
        self.assertNotIn("utr", body)

        records = supporters.list_supporters()
        self.assertEqual(len(records), 1)
        self.assertEqual(records[0]["name"], "Asha")
        self.assertEqual(records[0]["amount"], 35.46)
        self.assertEqual(records[0]["status"], "pending")
        self.assertIsNone(records[0]["verifiedAt"])

    def test_admin_auth_503_and_401(self) -> None:
        os.environ.pop("SUPPORTERS_ADMIN_KEY", None)
        r503 = self.client.get("/api/admin/supporters", headers={"X-Admin-Key": "anything"})
        self.assertEqual(r503.status_code, 503)

        os.environ["SUPPORTERS_ADMIN_KEY"] = "real-secret"
        self.assertEqual(self.client.get("/api/admin/supporters").status_code, 401)
        self.assertEqual(
            self.client.get("/api/admin/supporters", headers={"X-Admin-Key": "wrong"}).status_code,
            401,
        )

    def test_admin_lifecycle_verify_reject_delete(self) -> None:
        self.client.post("/api/supporters", json={"name": "First", "amount": 35, "utr": "111"})
        self.client.post("/api/supporters", json={"name": "Second", "amount": 50, "utr": "222"})
        hdr = {"X-Admin-Key": "test-secret-key-123"}

        lst = self.client.get("/api/admin/supporters", headers=hdr)
        self.assertEqual(lst.status_code, 200)
        data = lst.json()
        self.assertEqual(data["summary"]["totalCount"], 2)
        self.assertEqual(data["summary"]["pendingAmount"], 85.0)
        # Sorted newest-first
        self.assertEqual(data["supporters"][0]["name"], "Second")

        sid_first = data["supporters"][1]["id"]
        sid_second = data["supporters"][0]["id"]

        ver = self.client.post(f"/api/admin/supporters/{sid_first}/verify", headers=hdr)
        self.assertEqual(ver.status_code, 200)
        self.assertEqual(ver.json()["supporter"]["status"], "verified")
        self.assertIsNotNone(ver.json()["supporter"]["verifiedAt"])

        rej = self.client.post(f"/api/admin/supporters/{sid_second}/reject", headers=hdr)
        self.assertEqual(rej.status_code, 200)
        self.assertEqual(rej.json()["supporter"]["status"], "rejected")

        dele = self.client.delete(f"/api/admin/supporters/{sid_second}", headers=hdr)
        self.assertEqual(dele.status_code, 200)

        after = self.client.get("/api/admin/supporters", headers=hdr).json()
        self.assertEqual(after["summary"]["totalCount"], 1)
        self.assertEqual(after["summary"]["verifiedCount"], 1)
        self.assertEqual(after["summary"]["verifiedAmount"], 35.0)

        missing = self.client.delete("/api/admin/supporters/doesnotexist", headers=hdr)
        self.assertEqual(missing.status_code, 404)


if __name__ == "__main__":
    unittest.main()

from __future__ import annotations

import unittest

from fastapi.testclient import TestClient

from main import app


class UrbanTwinApiTest(unittest.TestCase):
    def setUp(self) -> None:
        self.client_context = TestClient(app)
        self.client = self.client_context.__enter__()
        response = self.client.post(
            "/api/projects",
            json={
                "name": "API integration test",
                "location": "Nanjing test block",
                "latitude": 32.05,
                "longitude": 118.8,
            },
        )
        self.assertEqual(response.status_code, 201)
        self.project_id = response.json()["project"]["id"]

    def tearDown(self) -> None:
        self.client.delete(f"/api/projects/{self.project_id}")
        self.client_context.__exit__(None, None, None)

    def test_analysis_review_and_export_workflow(self) -> None:
        interview = "停车困难，消防通道需要整治。\n老人希望增加座椅和无障碍坡道。"
        uploaded = self.client.post(
            f"/api/projects/{self.project_id}/uploads",
            files={"files": ("interview.txt", interview.encode("utf-8"), "text/plain")},
        )
        self.assertEqual(uploaded.status_code, 201)

        started = self.client.post(f"/api/projects/{self.project_id}/analyze")
        self.assertEqual(started.status_code, 202)
        job_id = started.json()["job"]["id"]
        self.assertEqual(self.client.get(f"/api/jobs/{job_id}").json()["status"], "completed")

        detail = self.client.get(f"/api/projects/{self.project_id}").json()
        self.assertEqual(detail["ai_mode"], "rules")
        self.assertTrue(detail["analysis"]["summary"]["is_preliminary"])
        issue_id = detail["analysis"]["issues"][0]["id"]

        reviewed = self.client.patch(
            f"/api/projects/{self.project_id}/issues/{issue_id}",
            json={"status": "confirmed", "reviewer": "unittest"},
        )
        self.assertEqual(reviewed.status_code, 200)
        self.assertEqual(reviewed.json()["review_summary"]["confirmed"], 1)
        self.assertEqual(
            self.client.get(f"/api/projects/{self.project_id}/export.json")
            .json()["analysis"]["issues"][0]["review"]["status"],
            "confirmed",
        )
        self.assertEqual(
            self.client.get(f"/api/projects/{self.project_id}/report.pdf").status_code,
            200,
        )

    def test_unsupported_file_is_rejected_without_partial_write(self) -> None:
        response = self.client.post(
            f"/api/projects/{self.project_id}/uploads",
            files={"files": ("unsupported.mp4", b"invalid", "video/mp4")},
        )
        self.assertEqual(response.status_code, 415)
        self.assertEqual(
            self.client.get(f"/api/projects/{self.project_id}").json()["files"], []
        )


if __name__ == "__main__":
    unittest.main()


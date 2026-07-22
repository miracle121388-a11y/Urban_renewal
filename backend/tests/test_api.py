from __future__ import annotations

import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

from fastapi.testclient import TestClient

from app.db import connection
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
        if self.project_id is not None:
            self.client.delete(f"/api/projects/{self.project_id}")
        self.client_context.__exit__(None, None, None)

    def test_analysis_review_and_export_workflow(self) -> None:
        updated = self.client.patch(
            f"/api/projects/{self.project_id}",
            json={
                "name": "Updated integration project",
                "location": "Nanjing updated block",
                "latitude": 32.051,
                "longitude": 118.801,
            },
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.json()["project"]["name"], "Updated integration project")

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
        issue_title = detail["analysis"]["issues"][0]["title"]

        reviewed = self.client.patch(
            f"/api/projects/{self.project_id}/issues/{issue_id}",
            json={
                "status": "confirmed",
                "reviewer": "unittest",
                "note": "现场复核确认，坐标已校准",
                "latitude": 32.052,
                "longitude": 118.802,
                "severity": "low",
            },
        )
        self.assertEqual(reviewed.status_code, 200)
        self.assertEqual(reviewed.json()["review_summary"]["confirmed"], 1)
        exported_issue = self.client.get(f"/api/projects/{self.project_id}/export.json").json()["analysis"]["issues"][0]
        self.assertEqual(exported_issue["review"]["status"], "confirmed")
        self.assertEqual(exported_issue["review"]["note"], "现场复核确认，坐标已校准")
        self.assertEqual(exported_issue["severity"], "low")
        self.assertEqual(exported_issue["lat"], 32.052)
        self.assertEqual(exported_issue["lng"], 118.802)
        self.assertEqual(
            self.client.get(f"/api/projects/{self.project_id}/report.pdf").status_code,
            200,
        )

        renamed = self.client.patch(
            f"/api/projects/{self.project_id}",
            json={"name": "Reviewed renewal project"},
        )
        self.assertEqual(renamed.status_code, 200)
        regenerated = self.client.get(f"/api/projects/{self.project_id}/report.md")
        self.assertIn("Reviewed renewal project", regenerated.text)

        rejected = self.client.patch(
            f"/api/projects/{self.project_id}/issues/{issue_id}",
            json={
                "status": "rejected",
                "reviewer": "unittest",
                "note": "二次踏勘后确认属于误报",
                "latitude": 32.052,
                "longitude": 118.802,
                "severity": "low",
            },
        )
        self.assertEqual(rejected.status_code, 200)
        markdown = self.client.get(f"/api/projects/{self.project_id}/report.md")
        self.assertEqual(markdown.status_code, 200)
        self.assertNotIn(issue_title, markdown.text)

    def test_project_validation_and_safe_delete(self) -> None:
        invalid = self.client.patch(
            f"/api/projects/{self.project_id}",
            json={"name": "  "},
        )
        self.assertEqual(invalid.status_code, 422)

        with connection() as conn:
            conn.execute(
                "UPDATE projects SET status = 'analyzing' WHERE id = ?",
                (self.project_id,),
            )
        self.assertEqual(
            self.client.patch(
                f"/api/projects/{self.project_id}",
                json={"name": "Unsafe concurrent rename"},
            ).status_code,
            409,
        )
        self.assertEqual(
            self.client.delete(f"/api/projects/{self.project_id}").status_code,
            409,
        )
        with connection() as conn:
            conn.execute(
                "UPDATE projects SET status = 'draft' WHERE id = ?",
                (self.project_id,),
            )

        uploaded = self.client.post(
            f"/api/projects/{self.project_id}/uploads",
            files={"files": ("evidence.txt", b"parking evidence", "text/plain")},
        )
        self.assertEqual(uploaded.status_code, 201)
        deleted = self.client.delete(f"/api/projects/{self.project_id}")
        self.assertEqual(deleted.status_code, 204)
        self.assertEqual(self.client.get(f"/api/projects/{self.project_id}").status_code, 404)
        self.project_id = None

    def test_review_requires_reviewer_for_a_decision(self) -> None:
        uploaded = self.client.post(
            f"/api/projects/{self.project_id}/uploads",
            files={"files": ("interview.txt", "停车困难".encode("utf-8"), "text/plain")},
        )
        self.assertEqual(uploaded.status_code, 201)
        self.assertEqual(self.client.post(f"/api/projects/{self.project_id}/analyze").status_code, 202)
        issue_id = self.client.get(f"/api/projects/{self.project_id}").json()["analysis"]["issues"][0]["id"]
        response = self.client.patch(
            f"/api/projects/{self.project_id}/issues/{issue_id}",
            json={"status": "confirmed", "reviewer": ""},
        )
        self.assertEqual(response.status_code, 422)

    def test_unsupported_file_is_rejected_without_partial_write(self) -> None:
        response = self.client.post(
            f"/api/projects/{self.project_id}/uploads",
            files={"files": ("unsupported.mp4", b"invalid", "video/mp4")},
        )
        self.assertEqual(response.status_code, 415)
        self.assertEqual(
            self.client.get(f"/api/projects/{self.project_id}").json()["files"], []
        )

    def test_demo_twin_knowledge_and_simulation(self) -> None:
        demo = self.client.get("/api/demo").json()
        demo_id = demo["project"]["id"]

        twin = self.client.get(f"/api/projects/{demo_id}/twin")
        self.assertEqual(twin.status_code, 200)
        self.assertTrue(twin.json()["ready"])
        self.assertEqual(len(twin.json()["buildings"]), 10)
        self.assertEqual(twin.json()["stats"]["interview_count"], 100)

        knowledge = self.client.get("/api/knowledge", params={"q": "无障碍"})
        self.assertEqual(knowledge.status_code, 200)
        self.assertGreaterEqual(len(knowledge.json()["items"]), 1)
        self.assertEqual(knowledge.json()["stats"]["documents"], 20)

        simulation = self.client.post(
            f"/api/projects/{demo_id}/simulations",
            json={"budget": 1800, "objective": "提升居民满意度"},
        )
        self.assertEqual(simulation.status_code, 200)
        self.assertEqual(len(simulation.json()["items"]), 3)
        self.assertTrue(simulation.json()["items"][0]["feasible"])

    def test_deepseek_expert_enriches_text_evidence_without_image_claims(self) -> None:
        interview = "居民反映停车占用消防通道，希望增加无障碍坡道和夜间照明。"
        uploaded = self.client.post(
            f"/api/projects/{self.project_id}/uploads",
            files={"files": ("interview.txt", interview.encode("utf-8"), "text/plain")},
        )
        self.assertEqual(uploaded.status_code, 201)
        fake_payload = {
            "headline": "消防通行与无障碍连续性应优先改善",
            "narrative": "文本证据显示安全通行与适老需求叠加，建议先复核现场条件，再分期实施。",
            "issue_advice": [
                {
                    "issue_id": "RULE-001",
                    "impact_scope": "街区主要通行路径",
                    "priority": "high",
                    "recommendation": "现场复核消防净宽，并同步梳理无障碍路径。",
                    "citation_titles": ["建筑防火通用规范"],
                }
            ],
            "expert_notes": ["图片未参与内容识别"],
        }
        fake_response = SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content=json.dumps(fake_payload, ensure_ascii=False)))]
        )
        with patch("app.agent.live_ai_enabled", return_value=True), patch("openai.OpenAI") as client_class:
            client_class.return_value.chat.completions.create.return_value = fake_response
            started = self.client.post(f"/api/projects/{self.project_id}/analyze")
        self.assertEqual(started.status_code, 202)
        detail = self.client.get(f"/api/projects/{self.project_id}").json()
        self.assertEqual(detail["ai_mode"], "deepseek")
        self.assertEqual(detail["analysis"]["expert"]["provider"], "deepseek")
        self.assertIn("未执行图片内容识别", detail["analysis"]["expert"]["evidence_boundary"])
        self.assertEqual(detail["analysis"]["summary"]["headline"], fake_payload["headline"])


if __name__ == "__main__":
    unittest.main()

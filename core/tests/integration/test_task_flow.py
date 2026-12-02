import time

import pytest
from fastapi.testclient import TestClient

from core.config import get_config_loader
from core.config.models import RiskLevel
from core.runtime.main import app


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.chdir(tmp_path)
    loader = get_config_loader()
    config = loader.load().model_copy(deep=True)
    config.database.url = f"sqlite+aiosqlite:///{(tmp_path / 'test.db').as_posix()}"
    config.policy_engine.risk_levels[RiskLevel.R1].auto_approve = False
    monkeypatch.setattr(loader, "load", lambda: config)
    with TestClient(app, base_url="http://localhost") as api:
        yield api


def submit(client, kind, path, **payload):
    response = client.post("/api/v1/tasks", json={
        "kind": kind, "priority": 4, "payload": {"path": str(path), **payload},
    })
    assert response.status_code == 201, response.text
    return "/api/v1/tasks/" + response.json()["task_id"]


def wait_for(client, url, status):
    deadline = time.monotonic() + 8
    while time.monotonic() < deadline:
        response = client.get(url)
        assert response.status_code == 200, response.text
        task = response.json()
        if task["status"] == status:
            return task
        assert task["status"] not in {"FAILED", "COMPLETED", "CANCELLED"}, task
        time.sleep(0.02)
    pytest.fail(f"{url} did not reach {status}: {task}")


def test_read_result_and_trace_remain_available(client, tmp_path):
    path = tmp_path / "example.txt"
    path.write_text("hello Ω", encoding="utf-8")
    url = submit(client, "filesystem.read", path)
    task = wait_for(client, url, "COMPLETED")
    assert task["kind"] == "filesystem.read"
    assert task["priority"] == 4
    assert next(iter(task["result"]["output"].values()))["content"] == "hello Ω"
    assert client.get(url + "/trace").json()["trace"][0]["status"] == "COMPLETED"
    assert client.get("/api/v1/tasks?status=COMPLETED").json()["tasks"] == [task]
    assert client.post(url + "/cancel").status_code == 404


@pytest.mark.parametrize("decision,terminal", [("deny", "FAILED"), ("allow", "COMPLETED"), ("cancel", "CANCELLED")])
def test_write_waits_for_approval(client, tmp_path, decision, terminal):
    path = tmp_path / "output.txt"
    url = submit(client, "filesystem.write", path, content="approved")
    waiting = wait_for(client, url, "WAITING_APPROVAL")
    assert not path.exists()
    if decision == "cancel":
        assert client.post(url + "/cancel").is_success
    else:
        approval = waiting["metadata"]["approval_id"]
        response = client.post(f"/api/v1/policy/approvals/{approval}/decide",
                               json={"decision": decision, "granted_by": "test-user"})
        assert response.is_success, response.text
    wait_for(client, url, terminal)
    if decision == "allow":
        assert path.read_text() == "approved"
    else:
        assert not path.exists()


def test_missing_file_remains_a_queryable_failed_task(client, tmp_path):
    url = submit(client, "filesystem.read", tmp_path / "absent.txt")
    assert "File not found" in wait_for(client, url, "FAILED")["error"]

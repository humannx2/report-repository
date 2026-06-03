from __future__ import annotations

import io
from pathlib import Path

from fastapi.testclient import TestClient


def _upload(
    client: TestClient,
    *,
    title: str = "Quarterly Report",
    author: str = "Aditya",
    description: str = "Sample",
    tags: str | None = "engineering,quarterly",
    filename: str = "report.pdf",
    content: bytes = b"%PDF-1.4 fake pdf bytes",
    content_type: str = "application/pdf",
):
    files = {"file": (filename, io.BytesIO(content), content_type)}
    data = {"title": title, "author": author, "description": description}
    if tags is not None:
        data["tags"] = tags
    return client.post("/api/reports", files=files, data=data)


def test_health(client: TestClient) -> None:
    resp = client.get("/api/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "ok"


def test_upload_happy_path(client: TestClient, _test_env: Path) -> None:
    resp = _upload(client)
    assert resp.status_code == 201, resp.text
    body = resp.json()

    assert body["title"] == "Quarterly Report"
    assert body["author"] == "Aditya"
    assert body["original_filename"] == "report.pdf"
    assert body["mime_type"] == "application/pdf"
    assert body["size_bytes"] > 0
    assert {t["name"] for t in body["tags"]} == {"engineering", "quarterly"}

    storage_dir = _test_env
    written = list((storage_dir / "reports").rglob("report.pdf"))
    assert len(written) == 1


def test_upload_rejects_bad_extension(client: TestClient) -> None:
    resp = _upload(
        client,
        filename="malware.exe",
        content=b"MZ\x90\x00",
        content_type="application/octet-stream",
    )
    assert resp.status_code == 415
    assert "Unsupported file type" in resp.json()["detail"]


def test_upload_rejects_too_large(client: TestClient) -> None:
    big = b"x" * (2 * 1024 * 1024)
    resp = _upload(client, filename="huge.pdf", content=big)
    assert resp.status_code == 413


def test_list_filters_by_q_and_tag(client: TestClient) -> None:
    _upload(client, title="Sales Q1", tags="sales,quarterly", filename="s1.pdf")
    _upload(client, title="Engineering Q1", tags="engineering,quarterly", filename="e1.pdf")
    _upload(client, title="Random doc", tags="misc", filename="r.md", content=b"# hi", content_type="text/markdown")

    by_q = client.get("/api/reports", params={"q": "engineering"}).json()
    assert by_q["total"] == 1
    assert by_q["items"][0]["title"] == "Engineering Q1"

    by_tag = client.get("/api/reports", params={"tag": "quarterly"}).json()
    assert by_tag["total"] == 2

    both = client.get("/api/reports", params={"tag": ["quarterly", "engineering"]}).json()
    assert both["total"] == 1
    assert both["items"][0]["title"] == "Engineering Q1"


def test_list_pagination(client: TestClient) -> None:
    for i in range(5):
        _upload(client, title=f"Report {i}", tags="bulk", filename=f"r{i}.pdf")

    page1 = client.get("/api/reports", params={"page": 1, "page_size": 2}).json()
    page2 = client.get("/api/reports", params={"page": 2, "page_size": 2}).json()

    assert page1["total"] == 5
    assert len(page1["items"]) == 2
    assert len(page2["items"]) == 2
    assert page1["items"][0]["id"] != page2["items"][0]["id"]


def test_get_report_and_download(client: TestClient) -> None:
    body = b"%PDF-1.4 hello world"
    created = _upload(client, content=b"%PDF-1.4 hello world").json()

    detail = client.get(f"/api/reports/{created['id']}")
    assert detail.status_code == 200
    assert detail.json()["id"] == created["id"]

    download = client.get(f"/api/reports/{created['id']}/download")
    assert download.status_code == 200
    assert download.content == body
    assert "attachment" in download.headers["content-disposition"]


def test_delete_removes_row_and_file(client: TestClient, _test_env: Path) -> None:
    created = _upload(client).json()
    file_id = created["id"]

    files_before = list((_test_env / "reports" / file_id).iterdir())
    assert files_before, "file should be written"

    resp = client.delete(f"/api/reports/{file_id}")
    assert resp.status_code == 204

    assert client.get(f"/api/reports/{file_id}").status_code == 404
    assert not (_test_env / "reports" / file_id).exists()


def test_tags_endpoint_counts(client: TestClient) -> None:
    _upload(client, tags="sales", filename="a.pdf")
    _upload(client, tags="sales,engineering", filename="b.pdf")
    _upload(client, tags=None, filename="c.pdf")

    tags = client.get("/api/tags").json()
    by_name = {t["name"]: t for t in tags}
    assert by_name["sales"]["report_count"] == 2
    assert by_name["engineering"]["report_count"] == 1

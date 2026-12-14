from fastapi.testclient import TestClient


def test_health(client: TestClient) -> None:
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json() == {"status": "ok"}


def test_chapter_crud_and_reorder(client: TestClient) -> None:
    first = client.post("/api/v1/chapters", json={"title": "  Python  "})
    assert first.status_code == 201
    ch1 = first.json()
    assert ch1["title"] == "Python"
    assert ch1["position"] == 0

    second = client.post("/api/v1/chapters", json={"title": "SQL"})
    assert second.status_code == 201
    ch2 = second.json()
    assert ch2["position"] == 1

    renamed = client.patch(f"/api/v1/chapters/{ch1['id']}", json={"title": "Python 3"})
    assert renamed.status_code == 200
    assert renamed.json()["title"] == "Python 3"

    reordered = client.put("/api/v1/chapters/reorder", json={"ordered_ids": [ch2["id"], ch1["id"]]})
    assert reordered.status_code == 200
    assert [c["id"] for c in reordered.json()] == [ch2["id"], ch1["id"]]

    deleted = client.delete(f"/api/v1/chapters/{ch1['id']}")
    assert deleted.status_code == 204
    missing = client.get(f"/api/v1/chapters/{ch1['id']}")
    assert missing.status_code == 404


def test_chapter_validation(client: TestClient) -> None:
    res = client.post("/api/v1/chapters", json={"title": "   "})
    assert res.status_code == 422

    bad_reorder = client.put("/api/v1/chapters/reorder", json={"ordered_ids": [999]})
    assert bad_reorder.status_code == 422

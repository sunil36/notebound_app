from fastapi.testclient import TestClient


def test_section_crud_and_reorder(client: TestClient) -> None:
    ch = client.post("/api/v1/chapters", json={"title": "PHP"}).json()
    topic = client.post(f"/api/v1/chapters/{ch['id']}/topics", json={"title": "PDO"}).json()

    s1 = client.post(
        f"/api/v1/topics/{topic['id']}/sections",
        json={
            "header": "Connect",
            "note_text": "Create a PDO instance",
            "code": "$pdo = new PDO($dsn);",
            "code_language": "php",
            "example": "Use try/catch for PDOException.",
        },
    )
    assert s1.status_code == 201
    sec1 = s1.json()

    sec2 = client.post(
        f"/api/v1/topics/{topic['id']}/sections",
        json={"header": "Query", "note_text": "Use prepared statements"},
    ).json()

    reordered = client.put(
        f"/api/v1/topics/{topic['id']}/sections/reorder",
        json={"ordered_ids": [sec2["id"], sec1["id"]]},
    )
    assert reordered.status_code == 200
    assert [s["id"] for s in reordered.json()] == [sec2["id"], sec1["id"]]

    invalid_lang = client.post(
        f"/api/v1/topics/{topic['id']}/sections",
        json={"header": "Bad", "code": "echo hi", "code_language": "ruby"},
    )
    assert invalid_lang.status_code == 422

    assert client.patch(f"/api/v1/sections/{sec1['id']}", json={"code": ""}).json()["code_language"] is None
    assert client.delete(f"/api/v1/sections/{sec2['id']}").status_code == 204

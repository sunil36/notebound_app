from fastapi.testclient import TestClient


def test_search_across_all_fields(client: TestClient) -> None:
    ch = client.post("/api/v1/chapters", json={"title": "Alpha Chapter"}).json()
    topic = client.post(f"/api/v1/chapters/{ch['id']}/topics", json={"title": "Beta Topic"}).json()
    client.post(
        f"/api/v1/topics/{topic['id']}/sections",
        json={
            "header": "Gamma Header",
            "note_text": "Delta explanation",
            "code": "epsilon_value = 42",
            "code_language": "python",
            "example": "Zeta output",
        },
    )

    for term, expected_field in [
        ("alpha", "chapter"),
        ("beta", "topic"),
        ("gamma", "header"),
        ("delta", "note"),
        ("epsilon", "code"),
        ("zeta", "example"),
    ]:
        res = client.get("/api/v1/search", params={"q": term})
        assert res.status_code == 200
        body = res.json()
        assert body["total"] == 1
        assert body["results"][0]["match_field"] == expected_field
        assert term in body["results"][0]["snippet"].lower()

    empty = client.get("/api/v1/search", params={"q": "   "})
    assert empty.status_code == 200
    assert empty.json()["total"] == 0

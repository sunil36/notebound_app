from fastapi.testclient import TestClient


def test_topic_crud_move_and_reorder(client: TestClient) -> None:
    ch1 = client.post("/api/v1/chapters", json={"title": "Chapter One"}).json()
    ch2 = client.post("/api/v1/chapters", json={"title": "Chapter Two"}).json()

    t1 = client.post(f"/api/v1/chapters/{ch1['id']}/topics", json={"title": "Topic A"}).json()
    t2 = client.post(f"/api/v1/chapters/{ch1['id']}/topics", json={"title": "Topic B"}).json()

    reordered = client.put("/api/v1/topics/reorder", json={"ordered_ids": [t2["id"], t1["id"]]})
    assert reordered.status_code == 200
    assert [t["id"] for t in reordered.json()] == [t2["id"], t1["id"]]

    moved = client.patch(f"/api/v1/topics/{t1['id']}", json={"chapter_id": ch2["id"], "title": "Topic A Moved"})
    assert moved.status_code == 200
    assert moved.json()["chapter_id"] == ch2["id"]
    assert moved.json()["title"] == "Topic A Moved"

    # Full save from editor syncs sections atomically
    full_save = client.put(
        f"/api/v1/topics/{t1['id']}/full",
        json={
            "chapter_id": ch2["id"],
            "title": "Topic A Complete",
            "sections": [
                {
                    "header": "Intro",
                    "note_text": "Overview note",
                    "code": "SELECT 1;",
                    "code_language": "sql",
                    "example": "Returns 1",
                },
                {
                    "header": "Wrap up",
                    "note_text": "Summary note",
                    "code": None,
                    "code_language": None,
                    "example": None,
                },
            ],
        },
    )
    assert full_save.status_code == 200
    saved = full_save.json()
    assert len(saved["sections"]) == 2
    assert saved["sections"][0]["code_language"] == "sql"

    # Deleting chapter cascades topics and sections
    assert client.delete(f"/api/v1/chapters/{ch2['id']}").status_code == 204
    assert client.get(f"/api/v1/topics/{t1['id']}").status_code == 404

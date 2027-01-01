"""Draft persistence: the SQLite foundation the later tickets build on."""

from app.db import SessionLocal
from app.models import Document, User

DRAFT = {
    "doc_type": "mutual-nda",
    "title": "Acme / Initech",
    "values": {"party1": {"name": "Ada Lovelace"}, "termYears": 2},
}


def create(client, **overrides):
    return client.post("/api/documents", json={**DRAFT, **overrides})


def test_documents_start_empty(client):
    assert client.get("/api/documents").json() == []


def test_create_returns_the_stored_draft(client):
    response = create(client)
    assert response.status_code == 201
    body = response.json()
    assert body["doc_type"] == "mutual-nda"
    assert body["values"]["party1"]["name"] == "Ada Lovelace"
    assert body["id"] > 0


def test_created_draft_is_listed_and_retrievable(client):
    document_id = create(client).json()["id"]

    assert [d["id"] for d in client.get("/api/documents").json()] == [document_id]

    fetched = client.get(f"/api/documents/{document_id}").json()
    assert fetched["title"] == "Acme / Initech"


def test_update_replaces_the_values(client):
    document_id = create(client).json()["id"]

    response = client.put(
        f"/api/documents/{document_id}",
        json={**DRAFT, "title": "Renamed", "values": {"termYears": 5}},
    )

    assert response.status_code == 200
    assert response.json()["title"] == "Renamed"
    assert response.json()["values"] == {"termYears": 5}


def test_delete_removes_the_draft(client):
    document_id = create(client).json()["id"]

    assert client.delete(f"/api/documents/{document_id}").status_code == 204
    assert client.get(f"/api/documents/{document_id}").status_code == 404
    assert client.get("/api/documents").json() == []


def test_missing_draft_is_404(client):
    assert client.get("/api/documents/999").status_code == 404
    assert client.delete("/api/documents/999").status_code == 404


def test_unknown_document_type_is_rejected(client):
    assert create(client, doc_type="not-a-document").status_code == 422


def test_title_is_required(client):
    assert create(client, title="").status_code == 422


def test_drafts_are_owned_by_the_current_user(client):
    """Ownership is enforced now so RBPL-7 only has to change get_current_user."""
    document_id = create(client).json()["id"]
    with SessionLocal() as session:
        other = User(email="other@prelegal.test", display_name="Other")
        session.add(other)
        session.commit()
        session.add(
            Document(user_id=other.id, doc_type="baa", title="Theirs", values={})
        )
        session.commit()

    listed = client.get("/api/documents").json()
    assert [d["id"] for d in listed] == [document_id]

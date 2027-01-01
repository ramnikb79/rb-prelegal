"""The catalog and templates come from catalog.json and templates/ in the repo."""


def test_catalog_lists_every_entry_in_catalog_json(client):
    entries = client.get("/api/catalog").json()
    assert len(entries) == 12
    assert {e["slug"] for e in entries} >= {"mutual-nda", "baa", "psa", "sla"}


def test_only_the_mutual_nda_is_available_so_far(client):
    entries = client.get("/api/catalog").json()
    available = [e["slug"] for e in entries if e["available"]]
    assert available == ["mutual-nda"]


def test_template_returns_the_standard_terms_markdown(client):
    response = client.get("/api/templates/mutual-nda")
    assert response.status_code == 200
    body = response.json()
    assert body["name"] == "Mutual NDA Standard Terms"
    assert "Confidential Information" in body["markdown"]


def test_every_catalog_template_can_be_read(client):
    for entry in client.get("/api/catalog").json():
        response = client.get(f"/api/templates/{entry['slug']}")
        assert response.status_code == 200, entry["slug"]
        assert response.json()["markdown"].strip()


def test_unknown_template_is_404(client):
    assert client.get("/api/templates/not-a-document").status_code == 404


def test_template_slug_cannot_escape_the_templates_folder(client):
    assert client.get("/api/templates/..%2F..%2Fcatalog.json").status_code == 404

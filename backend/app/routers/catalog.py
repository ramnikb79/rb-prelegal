"""Document catalog and template text."""

from fastapi import APIRouter, HTTPException

from app.catalog import load_catalog
from app.schemas import CatalogEntry, TemplateOut

router = APIRouter(tags=["catalog"])


@router.get("/catalog", response_model=list[CatalogEntry])
def list_catalog() -> list[CatalogEntry]:
    """Every document type in catalog.json, with whether an editor exists yet."""
    return [
        CatalogEntry(
            slug=doc.slug,
            name=doc.name,
            description=doc.description,
            available=doc.available,
        )
        for doc in load_catalog().values()
    ]


@router.get("/templates/{slug}", response_model=TemplateOut)
def get_template(slug: str) -> TemplateOut:
    """The raw Markdown of one template."""
    doc = load_catalog().get(slug)
    if doc is None:
        raise HTTPException(status_code=404, detail=f"Unknown document type: {slug}")
    return TemplateOut(slug=doc.slug, name=doc.name, markdown=doc.markdown())

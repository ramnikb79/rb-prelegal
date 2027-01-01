"""Reads catalog.json and the Markdown templates it points at.

Slugs come from the template file name, so `templates/Mutual-NDA.md` is
`mutual-nda`. Templates are only ever reached through a slug found in the
catalog, so a request cannot address a file outside the templates folder.
"""

import json
from dataclasses import dataclass
from functools import lru_cache
from pathlib import Path

from app.config import settings

# Document types with an editor today. RBPL-6 adds the rest.
AVAILABLE_SLUGS = frozenset({"mutual-nda"})


@dataclass(frozen=True)
class CatalogDocument:
    slug: str
    name: str
    description: str
    path: Path

    @property
    def available(self) -> bool:
        return self.slug in AVAILABLE_SLUGS

    def markdown(self) -> str:
        return self.path.read_text(encoding="utf-8")


@lru_cache
def load_catalog() -> dict[str, CatalogDocument]:
    """Returns the catalog keyed by slug, in the order catalog.json lists it."""
    entries = json.loads(settings.catalog_path.read_text(encoding="utf-8"))
    catalog: dict[str, CatalogDocument] = {}
    for entry in entries:
        filename = Path(entry["filename"])
        slug = filename.stem.lower()
        catalog[slug] = CatalogDocument(
            slug=slug,
            name=entry["name"],
            description=entry["description"],
            path=settings.templates_dir / filename.name,
        )
    return catalog

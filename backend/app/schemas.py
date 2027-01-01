"""Request and response models for the API."""

from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.catalog import load_catalog


class CatalogEntry(BaseModel):
    """One document type the product can draft."""

    slug: str
    name: str
    description: str
    available: bool = Field(
        description="False while the type has no editor yet (RBPL-6 adds the rest)."
    )


class TemplateOut(BaseModel):
    slug: str
    name: str
    markdown: str


class DocumentIn(BaseModel):
    doc_type: str = Field(min_length=1, max_length=64)
    title: str = Field(min_length=1, max_length=200)
    values: dict[str, Any] = Field(default_factory=dict)

    @field_validator("doc_type")
    @classmethod
    def known_document_type(cls, value: str) -> str:
        if value not in load_catalog():
            raise ValueError(f"Unknown document type: {value}")
        return value


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    doc_type: str
    title: str
    values: dict[str, Any]
    created_at: datetime
    updated_at: datetime

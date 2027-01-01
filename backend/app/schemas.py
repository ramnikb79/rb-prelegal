"""Request and response models for the API."""

from datetime import datetime
from typing import Any, Literal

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


class ChatMessage(BaseModel):
    """One turn of the conversation, as the OpenAI-style chat APIs spell it."""

    role: Literal["user", "assistant"]
    content: str = Field(min_length=1, max_length=4000)


class ChatIn(BaseModel):
    """The whole conversation so far, plus the draft it has built up.

    The endpoint holds no state: the browser owns the conversation until RBPL-7
    gives drafts somewhere to live.
    """

    messages: list[ChatMessage] = Field(min_length=1, max_length=60)
    fields: dict[str, Any] = Field(default_factory=dict)


class ChatOut(BaseModel):
    reply: str
    fields: dict[str, Any] = Field(
        description="Only the fields this turn settled. Merge them over the draft."
    )


class DocumentOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    doc_type: str
    title: str
    values: dict[str, Any]
    created_at: datetime
    updated_at: datetime

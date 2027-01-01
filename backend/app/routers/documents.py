"""Saved drafts, owned by the current user.

The MNDA editor does not call these yet; RBPL-5 onwards builds on them.
"""

from fastapi import APIRouter, HTTPException, status

from app.deps import CurrentUser, SessionDep
from app.models import Document
from app.schemas import DocumentIn, DocumentOut

router = APIRouter(prefix="/documents", tags=["documents"])


def _get_owned(session: SessionDep, user: CurrentUser, document_id: int) -> Document:
    document = session.get(Document, document_id)
    if document is None or document.user_id != user.id:
        raise HTTPException(status_code=404, detail="Document not found")
    return document


@router.get("", response_model=list[DocumentOut])
def list_documents(session: SessionDep, user: CurrentUser) -> list[Document]:
    return (
        session.query(Document)
        .filter_by(user_id=user.id)
        .order_by(Document.updated_at.desc())
        .all()
    )


@router.post("", response_model=DocumentOut, status_code=status.HTTP_201_CREATED)
def create_document(payload: DocumentIn, session: SessionDep, user: CurrentUser) -> Document:
    document = Document(user_id=user.id, **payload.model_dump())
    session.add(document)
    session.commit()
    return document


@router.get("/{document_id}", response_model=DocumentOut)
def get_document(document_id: int, session: SessionDep, user: CurrentUser) -> Document:
    return _get_owned(session, user, document_id)


@router.put("/{document_id}", response_model=DocumentOut)
def update_document(
    document_id: int, payload: DocumentIn, session: SessionDep, user: CurrentUser
) -> Document:
    document = _get_owned(session, user, document_id)
    for field, value in payload.model_dump().items():
        setattr(document, field, value)
    session.commit()
    return document


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(document_id: int, session: SessionDep, user: CurrentUser) -> None:
    session.delete(_get_owned(session, user, document_id))
    session.commit()

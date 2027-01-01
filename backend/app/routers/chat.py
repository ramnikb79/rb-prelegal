"""The AI drafting conversation.

Stateless by design: the browser sends the conversation and the draft on every
turn. Only the Mutual NDA has a chat today, the same slug `app.catalog` gates.
"""

from fastapi import APIRouter, HTTPException, status

from app.chat import run_turn
from app.llm import LLMError
from app.schemas import ChatIn, ChatOut

router = APIRouter(prefix="/chat", tags=["chat"])


@router.post("/mutual-nda", response_model=ChatOut)
async def chat_mutual_nda(payload: ChatIn) -> ChatOut:
    """Answers the latest message and returns any fields it settled."""
    try:
        reply, fields = await run_turn(
            [message.model_dump() for message in payload.messages], payload.fields
        )
    except LLMError as error:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY, detail=str(error)
        ) from error
    return ChatOut(reply=reply, fields=fields)

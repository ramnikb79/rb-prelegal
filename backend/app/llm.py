"""OpenRouter client for Structured Outputs.

`openrouter/free` dispatches each call to whichever free model is free at the
time, and the weaker ones answer with prose even when a JSON schema is set. That
is measured behaviour, not a hypothetical, so `complete_structured` parses the
answer and asks once more before giving up.
"""

import json
import logging
from typing import Any

import httpx

from app.config import settings

logger = logging.getLogger(__name__)

RETRY_PROMPT = (
    "Your last message was not valid JSON for the required schema. "
    "Reply again with the JSON object only, no prose and no code fences."
)


class LLMError(RuntimeError):
    """The model could not be reached, or never returned usable JSON."""


def _parse(content: str) -> dict[str, Any]:
    """Reads the JSON object out of a reply, tolerating ```json fences."""
    text = content.strip()
    if text.startswith("```"):
        text = text.split("```")[1].removeprefix("json").strip()
    parsed = json.loads(text)
    if not isinstance(parsed, dict):
        raise ValueError("Expected a JSON object")
    return parsed


async def complete_structured(
    messages: list[dict[str, str]],
    schema: dict[str, Any],
    schema_name: str = "response",
) -> dict[str, Any]:
    """Returns the model's reply parsed as a JSON object.

    Raises `LLMError` if OpenRouter is unreachable or both attempts come back
    without a JSON object in them.
    """
    if not settings.openrouter_api_key:
        raise LLMError("OPENROUTER_API_KEY is not set.")

    payload = {
        "model": settings.ai_model,
        "messages": messages,
        "response_format": {
            "type": "json_schema",
            "json_schema": {"name": schema_name, "strict": True, "schema": schema},
        },
    }

    async with httpx.AsyncClient(
        base_url=settings.openrouter_base_url,
        timeout=settings.ai_timeout_seconds,
        headers={"Authorization": f"Bearer {settings.openrouter_api_key}"},
    ) as client:
        for attempt in (1, 2):
            content = await _ask(client, payload)
            try:
                return _parse(content)
            except (json.JSONDecodeError, ValueError, IndexError):
                logger.warning("Model returned non-JSON on attempt %s", attempt)
                payload = {
                    **payload,
                    "messages": [
                        *messages,
                        {"role": "assistant", "content": content},
                        {"role": "user", "content": RETRY_PROMPT},
                    ],
                }

    raise LLMError("The model did not return valid JSON.")


async def _ask(client: httpx.AsyncClient, payload: dict[str, Any]) -> str:
    """One chat completion, returning the assistant's raw message content."""
    try:
        response = await client.post("/chat/completions", json=payload)
        response.raise_for_status()
    except httpx.HTTPError as error:
        # Some httpx errors stringify to nothing, so name the class as well.
        raise LLMError(
            f"OpenRouter request failed: {type(error).__name__}: {error}"
        ) from error
    return response.json()["choices"][0]["message"]["content"] or ""

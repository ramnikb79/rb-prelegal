"""The Mutual NDA drafting conversation.

The model is given a flat field schema rather than the nested shape the form
uses, because the free models answer flat objects far more reliably. The
frontend maps these names onto its own form values.

Every field is nullable and null means "leave this one alone", so a turn that
only answers one question does not wipe out the rest of the draft.
"""

import logging
import re
from typing import Any

from app.llm import complete_structured

logger = logging.getLogger(__name__)

# name -> (JSON type, what the model should put there)
MNDA_FIELDS: dict[str, tuple[str, str]] = {
    "party1_name": ("string", "Full name of the first party's signatory."),
    "party1_title": ("string", "Job title of the first party's signatory."),
    "party1_company": ("string", "Company name of the first party."),
    "party1_notice_address": ("string", "Email or postal address for notices to party 1."),
    "party2_name": ("string", "Full name of the second party's signatory."),
    "party2_title": ("string", "Job title of the second party's signatory."),
    "party2_company": ("string", "Company name of the second party."),
    "party2_notice_address": ("string", "Email or postal address for notices to party 2."),
    "purpose": ("string", "Why the parties are sharing confidential information."),
    "effective_date": ("string", "The date the NDA starts, as YYYY-MM-DD."),
    "term_years": ("integer", "Whole years the NDA runs, 1 to 10."),
    "term_until_terminated": ("boolean", "True if the NDA runs until a party terminates it."),
    "confidentiality_years": ("integer", "Whole years confidentiality lasts, 1 to 10."),
    "confidentiality_perpetual": ("boolean", "True if confidentiality lasts in perpetuity."),
    "governing_law": ("string", "US state whose law governs, e.g. Delaware."),
    "jurisdiction": ("string", "Courts that hear disputes, e.g. courts located in New Castle, DE."),
    "modifications": ("string", "Any agreed changes to the standard terms."),
}

SYSTEM_PROMPT = """You are a legal drafting assistant helping someone prepare a \
Mutual Non-Disclosure Agreement (an NDA where both sides may share confidential \
information).

Hold a natural conversation. Ask about one thing at a time, in plain language, and \
never present the user with a list of form fields. Acknowledge what they tell you, \
then ask for the next thing you still need.

Fill in a field only when the user has actually given you that information, and \
use their own words for it. Never invent a name, a date, a company, an address or \
a place, and never fill a field with an example or a placeholder. If the user has \
not told you something, the field stays null, however many are still empty. Leave \
"modifications" null unless they ask to change the standard terms.

When every field is filled, say the draft looks complete and invite them to review \
the fields and download it.

Always write a short, friendly "reply" for the user. The reply is conversation, so \
it must never contain JSON, field names or placeholder text."""


def build_schema() -> dict[str, Any]:
    """The JSON schema for one turn: the spoken reply plus every field."""
    properties: dict[str, Any] = {
        "reply": {
            "type": "string",
            "description": "Your next message to the user, in plain conversational prose.",
        }
    }
    for name, (json_type, description) in MNDA_FIELDS.items():
        properties[name] = {"type": [json_type, "null"], "description": description}

    return {
        "type": "object",
        "properties": properties,
        "required": ["reply", *MNDA_FIELDS],
        "additionalProperties": False,
    }


def _state_note(fields: dict[str, Any]) -> str:
    """Tells the model what is already settled and what is still outstanding."""
    known = {k: v for k, v in fields.items() if k in MNDA_FIELDS and v not in (None, "")}
    missing = [name for name in MNDA_FIELDS if name not in known]
    lines = [
        "Known so far: " + (", ".join(f"{k}={v!r}" for k, v in known.items()) or "nothing yet"),
        "Still needed: " + (", ".join(missing) or "nothing, the draft is complete"),
    ]
    return "\n".join(lines)


# Fields that must come from the user's own words.
#
# Asked something with no details in it at all, a free model will happily
# answer with "Jane Smith of Acme Corp, 123 Main St". Invented parties are
# worse than missing ones: they turn an unfinished draft into one that passes
# validation and looks ready to sign. So these are kept only when the user
# actually said them.
GROUNDED_FIELDS = frozenset(
    {
        "party1_name",
        "party1_title",
        "party1_company",
        "party1_notice_address",
        "party2_name",
        "party2_title",
        "party2_company",
        "party2_notice_address",
        "modifications",
    }
)

_WORD = re.compile(r"[a-z0-9]+")


def _words(text: str) -> list[str]:
    return _WORD.findall(text.lower())


def user_vocabulary(messages: list[dict[str, str]]) -> set[str]:
    """Every word the user has typed, which is what a grounded answer may use."""
    return set(_words(" ".join(m["content"] for m in messages if m["role"] == "user")))


def _is_grounded(value: Any, vocabulary: set[str]) -> bool:
    words = _words(str(value))
    return bool(words) and all(word in vocabulary for word in words)


def _clean(result: dict[str, Any], vocabulary: set[str]) -> dict[str, Any]:
    """Keeps the fields the model actually answered, dropping nulls and inventions."""
    kept: dict[str, Any] = {}
    for name, value in result.items():
        if name not in MNDA_FIELDS or value is None or str(value).strip() == "":
            continue
        if name in GROUNDED_FIELDS and not _is_grounded(value, vocabulary):
            logger.info("Dropped %s: the user never said %r", name, value)
            continue
        kept[name] = value
    return kept


async def run_turn(
    messages: list[dict[str, str]], fields: dict[str, Any]
) -> tuple[str, dict[str, Any]]:
    """Answers the latest user message and returns (reply, fields to update)."""
    conversation = [
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "system", "content": _state_note(fields)},
        *messages,
    ]
    result = await complete_structured(conversation, build_schema(), schema_name="mnda_turn")
    reply = str(result.get("reply") or "").strip()
    return reply, _clean(result, user_vocabulary(messages))

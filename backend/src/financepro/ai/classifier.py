"""Asking a language model which category a merchant belongs to.

One request classifies up to 50 merchants. The answer is constrained by a JSON schema whose category
field is an enum of the fixed taxonomy slugs plus "unknown": the model can't invent a category. Each item
is referred to by a short number; an item missing from the answer simply stays uncategorized.

The client speaks the OpenAI chat completions format, which Gemini (the default, free tier) and other
providers such as Groq offer: switching is a matter of AI_BASE_URL and AI_MODEL.
"""

from dataclasses import dataclass
from pathlib import Path
from typing import Literal, Protocol

import openai
from pydantic import BaseModel, ValidationError

from financepro.categories.taxonomy import EXPENSES, INCOME, SLUGS

Confidence = Literal["low", "medium", "high"]
UNKNOWN = "unknown"
BATCH_SIZE = 50
# Bump when the taxonomy or the prompt changes: cached answers keyed by the old values stop being used.
TAXONOMY_VERSION = 1
PROMPT_VERSION = 1


@dataclass(frozen=True)
class Item:
    id: int
    merchant: str
    outflow: bool


@dataclass(frozen=True)
class Answer:
    slug: str
    confidence: Confidence


@dataclass(frozen=True)
class Result:
    answers: dict[int, Answer]
    tokens: int


class Classifier(Protocol):
    model: str

    def classify(self, items: list[Item]) -> Result: ...


class AiUnavailableError(RuntimeError):
    """The model couldn't be reached or declined; the items stay uncategorized and the person can retry."""


def _taxonomy() -> str:
    lines = []
    for kind, roots in (("gasto", EXPENSES), ("receita", INCOME)):
        for root in roots:
            lines.append(f"- {root.slug}: {root.name} ({kind})")
            lines.extend(f"  - {child.slug}: {root.name} › {child.name}" for child in root.children)
    return "\n".join(lines)


# The instructions live in prompt.md (Portuguese: the merchants are Brazilian). They and the taxonomy form
# the same prefix on every request (providers that cache prefixes reuse it), so nothing in them may vary.
SYSTEM = (Path(__file__).parent / "prompt.md").read_text(encoding="utf-8").format(taxonomy=_taxonomy())


class _Suggestion(BaseModel):
    id: int
    category: str
    confidence: Confidence


class _Answer(BaseModel):
    suggestions: list[_Suggestion]


def schema() -> dict[str, object]:
    return {
        "type": "object",
        "properties": {
            "suggestions": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "id": {"type": "integer"},
                        "category": {"type": "string", "enum": [*sorted(SLUGS), UNKNOWN]},
                        "confidence": {"type": "string", "enum": ["low", "medium", "high"]},
                    },
                    "required": ["id", "category", "confidence"],
                    "additionalProperties": False,
                },
            }
        },
        "required": ["suggestions"],
        "additionalProperties": False,
    }


def render(items: list[Item]) -> str:
    return "\n".join(
        f"{item.id}. {item.merchant} ({'gasto' if item.outflow else 'receita'})" for item in items
    )


def parse(text: str, asked: set[int]) -> dict[int, Answer]:
    """Keeps only answers for ids that were asked, with a known slug; anything else is dropped."""
    try:
        answer = _Answer.model_validate_json(text)
    except ValidationError:
        return {}
    return {
        s.id: Answer(s.category, s.confidence)
        for s in answer.suggestions
        if s.id in asked and (s.category in SLUGS or s.category == UNKNOWN)
    }


class ChatClassifier:
    def __init__(self, api_key: str, base_url: str, model: str) -> None:
        # Short timeout and one retry: the request is per click, a person is waiting.
        self.client = openai.OpenAI(api_key=api_key, base_url=base_url, timeout=30.0, max_retries=1)
        self.model = model

    def classify(self, items: list[Item]) -> Result:
        try:
            response = self.client.chat.completions.create(
                model=self.model,
                max_tokens=8192,
                messages=[
                    {"role": "system", "content": SYSTEM},
                    {"role": "user", "content": render(items)},
                ],
                response_format={
                    "type": "json_schema",
                    "json_schema": {"name": "suggestions", "strict": True, "schema": schema()},
                },
            )
        except (openai.APIConnectionError, openai.RateLimitError, openai.APIStatusError) as error:
            # Includes the free tier's quota (429) and an overloaded model (503).
            raise AiUnavailableError(str(error)) from error
        # The total includes the model's thinking, which is billed and counted against quotas too.
        tokens = response.usage.total_tokens if response.usage else 0
        choice = response.choices[0] if response.choices else None
        if choice is None or choice.finish_reason != "stop" or choice.message.refusal:
            # A refusal, a filtered or a cut-off answer: nothing is trusted, the tokens still count.
            return Result({}, tokens)
        return Result(parse(choice.message.content or "", {item.id for item in items}), tokens)

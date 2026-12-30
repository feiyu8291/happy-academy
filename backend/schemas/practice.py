from typing import Any, Dict
from pydantic import BaseModel


class PracticeSubmitRequest(BaseModel):
    level_code: str
    item_key: str
    question_payload: Dict[str, Any]
    is_correct: bool

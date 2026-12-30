from typing import List
from pydantic import BaseModel


class WordCreate(BaseModel):
    level_code: str = "Pre-A1-0"
    category: str = "自定义 Custom"
    word: str
    meaning_zh: str
    example_sentence: str = ""
    emoji: str = "🌟"


class ScenarioOption(BaseModel):
    text: str
    zh: str
    emoji: str = "💬"
    is_correct: bool


class ScenarioTurn(BaseModel):
    speaker: str
    prompt: str
    prompt_zh: str
    options: List[ScenarioOption]


class ScenarioCreate(BaseModel):
    level_code: str = "Pre-A1-1"
    title: str
    scene_emoji: str = "🗣️"
    turns: List[ScenarioTurn]


class TTSRequest(BaseModel):
    text: str
    lang: str = "en"

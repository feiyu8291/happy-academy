from abc import ABC, abstractmethod
from typing import Any, Dict, List, Optional


class SubjectEngine(ABC):
    """Base contract for pluggable subject engines (math, english, future chinese/science)."""

    subject_code: str

    @abstractmethod
    def supported_levels(self) -> List[str]:
        """Return list of active level codes handled by this engine."""

    @abstractmethod
    def generate_questions(
        self, level_code: str, count: int = 10, mode: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """Generate a batch of interactive questions for the given level."""


class SubjectRegistry:
    def __init__(self) -> None:
        self._engines: Dict[str, SubjectEngine] = {}

    def register(self, engine: SubjectEngine) -> None:
        self._engines[engine.subject_code] = engine

    def get(self, subject_code: str) -> Optional[SubjectEngine]:
        return self._engines.get(subject_code)

    def list_subjects(self) -> List[str]:
        return list(self._engines.keys())


subject_registry = SubjectRegistry()

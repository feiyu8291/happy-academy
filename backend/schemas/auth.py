from typing import Dict, Optional
from pydantic import BaseModel, Field


class RegisterRequest(BaseModel):
    phone: str = Field(pattern=r"^1[3-9]\d{9}$")
    password: str = Field(min_length=4, max_length=64)
    name: str = Field(min_length=1, max_length=32)
    avatar: str = "🐭"
    daily_limit: int = Field(default=10, ge=5, le=30)
    subject_levels: Dict[str, str] = {"math": "K1", "english": "K1", "chinese": "K1"}


class LoginRequest(BaseModel):
    phone: str = Field(pattern=r"^1[3-9]\d{9}$")
    password: str


class UserUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=32)
    avatar: Optional[str] = None
    daily_limit: Optional[int] = Field(default=None, ge=5, le=30)
    subject_levels: Optional[Dict[str, str]] = None
    old_password: Optional[str] = None
    new_password: Optional[str] = Field(default=None, min_length=4, max_length=64)


class UserResponse(BaseModel):
    id: int
    phone: str
    name: str
    avatar: str
    stars: int
    daily_limit: int
    subject_levels: Dict[str, str]
    created_at: str
    updated_at: str


class ExamSubmitRequest(BaseModel):
    subject: str
    level_code: str
    score: int = Field(ge=0, le=10)
    total: int = Field(default=10, ge=1, le=20)


class AuthTokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse

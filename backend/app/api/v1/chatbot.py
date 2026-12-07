from typing import List, Literal

from fastapi import APIRouter, Depends, Request
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.rate_limit import SlidingWindowRateLimiter, get_client_ip
from app.services.chatbot_service import generate_chat_reply

router = APIRouter(prefix="/public", tags=["Portfolio Chatbot"])
chatbot_rate_limiter = SlidingWindowRateLimiter(max_requests=25, window_seconds=300)


class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=2000)


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=1000)
    history: List[ChatHistoryItem] = Field(default_factory=list, max_length=10)


class ChatResponse(BaseModel):
    reply: str
    mode: Literal["gemini", "assistant"]
    suggestions: List[str] = Field(default_factory=list)


@router.post("/chat", response_model=ChatResponse)
def portfolio_chat(
    payload: ChatRequest,
    request: Request,
    db: Session = Depends(get_db),
) -> ChatResponse:
    client_ip = get_client_ip(request)
    chatbot_rate_limiter.check(f"chat:{client_ip}")

    cleaned_message = payload.message.strip()
    history_dicts = [item.model_dump() for item in payload.history]
    reply, mode, suggestions = generate_chat_reply(db, cleaned_message, history_dicts)
    return ChatResponse(reply=reply, mode=mode, suggestions=suggestions)

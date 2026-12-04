from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import create_access_token
from app.db.session import get_db
from app.models.user import User
from app.schemas.auth import Token, UserCreate, UserLogin
from app.services.auth_service import authenticate_user, create_user

router = APIRouter()


def build_access_token(user: User) -> str:
    return create_access_token(
        {
            "sub": str(user.id),
            "role": user.role,
            "email": user.email,
            "full_name": user.full_name,
        }
    )


@router.post("/register")
def register(payload: UserCreate, db: Session = Depends(get_db)):
    existing = (
        db.query(User)
        .filter((User.email == payload.email) | (User.phone == payload.phone))
        .first()
    )

    if existing:
        raise HTTPException(status_code=400, detail="User already exists")

    user = create_user(
        db=db,
        full_name=payload.full_name,
        email=payload.email,
        phone=payload.phone,
        password=payload.password,
    )

    token = build_access_token(user)

    return {
        "message": "User registered successfully",
        "user_id": user.id,
        "role": user.role,
        "full_name": user.full_name,
        "access_token": token,
        "token_type": "bearer",
    }


@router.post("/login", response_model=Token)
def login(payload: UserLogin, db: Session = Depends(get_db)):
    user = authenticate_user(db, payload.email, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid credentials",
        )

    token = build_access_token(user)
    return Token(access_token=token, token_type="bearer")
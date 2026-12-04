from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.user import User


def create_user(
    db: Session,
    full_name: str,
    email: str,
    phone: str,
    password: str,
) -> User:
    user = User(
        full_name=full_name.strip(),
        email=email.lower().strip(),
        phone=phone.strip(),
        hashed_password=hash_password(password),
        role="user",
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(db: Session, email: str, password: str) -> User | None:
    user = db.query(User).filter(User.email == email.lower().strip()).first()
    if not user:
        return None

    if not verify_password(password, user.hashed_password):
        return None

    return user
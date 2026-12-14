import os
import json
import hmac
import time
import hashlib
import base64
import secrets
from datetime import datetime
from typing import Dict, Any
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# JWT Configuration & Secret (loaded from env; ephemeral high-entropy fallback for local dev)
_ENV_SECRET = os.getenv("JWT_SECRET_KEY", "").strip()
if not _ENV_SECRET and os.getenv("ENV", "development").lower() == "production":
    raise RuntimeError("JWT_SECRET_KEY environment variable must be set in production.")
SECRET_KEY = _ENV_SECRET or secrets.token_hex(32)
JWT_TTL_SECONDS = int(os.getenv("JWT_TTL_SECONDS", "86400"))

bearer_scheme = HTTPBearer(auto_error=False)


def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("utf-8").rstrip("=")


def base64url_decode(data: str) -> bytes:
    padding = "=" * ((4 - len(data) % 4) % 4)
    return base64.urlsafe_b64decode(data + padding)


def create_jwt(payload: dict) -> str:
    now = int(time.time())
    claims = {
        **payload,
        "iat": now,
        "exp": now + JWT_TTL_SECONDS,
    }
    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = base64url_encode(json.dumps(header).encode("utf-8"))
    payload_b64 = base64url_encode(json.dumps(claims).encode("utf-8"))
    message = f"{header_b64}.{payload_b64}".encode("utf-8")
    sig = hmac.new(SECRET_KEY.encode("utf-8"), message, hashlib.sha256).digest()
    sig_b64 = base64url_encode(sig)
    return f"{header_b64}.{payload_b64}.{sig_b64}"


def verify_jwt(token: str) -> Dict[str, Any]:
    parts = token.split(".")
    if len(parts) != 3:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token format")
    header_b64, payload_b64, sig_b64 = parts
    message = f"{header_b64}.{payload_b64}".encode("utf-8")
    expected_sig = hmac.new(SECRET_KEY.encode("utf-8"), message, hashlib.sha256).digest()
    try:
        provided_sig = base64url_decode(sig_b64)
        if not hmac.compare_digest(expected_sig, provided_sig):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token signature")
        claims = json.loads(base64url_decode(payload_b64).decode("utf-8"))
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token payload")

    if int(claims.get("exp", 0)) < int(time.time()):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token expired")
    return claims


def get_current_user(
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> Dict[str, Any]:
    if creds is None or creds.scheme.lower() != "bearer" or not creds.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return verify_jwt(creds.credentials)


# Simple JSON-based local DB for persistence
DB_FILE = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "users_db.json")


def load_users() -> Dict[str, Dict[str, Any]]:
    if not os.path.exists(DB_FILE):
        return {}
    try:
        with open(DB_FILE, "r") as f:
            return json.load(f)
    except Exception:
        return {}


def save_users(users: Dict[str, Dict[str, Any]]):
    try:
        with open(DB_FILE, "w") as f:
            json.dump(users, f, indent=2)
    except Exception as e:
        print(f"Error saving user database: {e}")


# Request Models
class SignupRequest(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


# Endpoints
@router.post("/signup", response_model=Dict[str, Any])
def signup(req: SignupRequest):
    users = load_users()
    email_key = req.email.lower().strip()

    if email_key in users:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This email is already registered",
        )

    # Standard Joined Date: Format as "Month Day, Year" with no emojis
    joined_date = datetime.now().strftime("%B %d, %Y")

    # Hash password with per-user salt (PBKDF2-HMAC-SHA256)
    salt = secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", req.password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
    hashed_password = f"pbkdf2_sha256${salt}${dk}"

    new_user = {
        "name": req.name.strip(),
        "email": email_key,
        "password": hashed_password,
        "joined_date": joined_date,
    }

    users[email_key] = new_user
    save_users(users)

    return {
        "success": True,
        "message": "Account created successfully",
    }


@router.post("/login", response_model=Dict[str, Any])
def login(req: LoginRequest):
    users = load_users()
    email_key = req.email.lower().strip()

    if email_key not in users:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect",
        )

    user = users[email_key]
    stored = user["password"]
    if stored.startswith("pbkdf2_sha256$"):
        _, salt, expected_dk = stored.split("$", 2)
        actual_dk = hashlib.pbkdf2_hmac("sha256", req.password.encode("utf-8"), salt.encode("utf-8"), 100_000).hex()
        password_ok = hmac.compare_digest(actual_dk, expected_dk)
    else:
        legacy_hash = hashlib.sha256(req.password.encode("utf-8")).hexdigest()
        password_ok = hmac.compare_digest(legacy_hash, stored)

    if not password_ok:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect",
        )

    payload = {
        "sub": user["email"],
        "name": user["name"],
        "email": user["email"],
        "joined_date": user["joined_date"],
    }
    token = create_jwt(payload)

    return {
        "success": True,
        "token": token,
        "user": {
            "name": user["name"],
            "email": user["email"],
            "joined_date": user["joined_date"],
        },
    }

import os
import json
import hmac
import hashlib
import base64
from datetime import datetime
from typing import Dict, Any
from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, EmailStr

router = APIRouter(prefix="/api/auth", tags=["Authentication"])

# JWT Configuration & Secret
SECRET_KEY = "pcosense-super-secret-key-change-in-production"

def base64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode('utf-8').replace('=', '')

def base64url_decode(data: str) -> bytes:
    padding = '=' * (4 - (len(data) % 4))
    return base64.urlsafe_b64decode(data + padding)

def create_jwt(payload: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    header_b64 = base64url_encode(json.dumps(header).encode('utf-8'))
    payload_b64 = base64url_encode(json.dumps(payload).encode('utf-8'))
    message = f"{header_b64}.{payload_b64}".encode('utf-8')
    sig = hmac.new(SECRET_KEY.encode('utf-8'), message, hashlib.sha256).digest()
    sig_b64 = base64url_encode(sig)
    return f"{header_b64}.{payload_b64}.{sig_b64}"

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
            detail="This email is already registered"
        )
        
    # Standard Joined Date: Format as "Month Day, Year" with no emojis
    joined_date = datetime.now().strftime("%B %d, %Y")
    
    # Hash password with simple sha256 for developer database responsibility
    hashed_password = hashlib.sha256(req.password.encode('utf-8')).hexdigest()
    
    # Store user
    new_user = {
        "name": req.name.strip(),
        "email": email_key,
        "password": hashed_password,
        "joined_date": joined_date
    }
    
    users[email_key] = new_user
    save_users(users)
    
    return {
        "success": True,
        "message": "Account created successfully"
    }

@router.post("/login", response_model=Dict[str, Any])
def login(req: LoginRequest):
    users = load_users()
    email_key = req.email.lower().strip()
    
    if email_key not in users:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect"
        )
        
    user = users[email_key]
    hashed_password = hashlib.sha256(req.password.encode('utf-8')).hexdigest()
    
    if user["password"] != hashed_password:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email or password is incorrect"
        )
        
    # Generate simple JWT token containing the profile details
    payload = {
        "name": user["name"],
        "email": user["email"],
        "joined_date": user["joined_date"]
    }
    token = create_jwt(payload)
    
    return {
        "success": True,
        "token": token,
        "user": payload
    }

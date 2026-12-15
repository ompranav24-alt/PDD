from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import analyze, chat, wellness, auth, companion

app = FastAPI(
    title="PCOSense AI Backend",
    description="Production-ready FastAPI backend serving diagnostic algorithms, AI proxies, and wellness systems for the PCOSense Mobile app.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc"
)

# ── CORS Middleware Configuration ──────────────────────────────────────
# Enables secure local handshakes from mobile simulators, bundlers, and local hosts.
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allows any origin in development. Restrict in production.
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Register Modular Routers ───────────────────────────────────────────
app.include_router(analyze.router)
app.include_router(chat.router)
app.include_router(wellness.router)
app.include_router(auth.router)
app.include_router(companion.router)

# ── Root Welcome Endpoint ──────────────────────────────────────────────
@app.get("/")
def read_root():
    return {
        "status": "online",
        "service": "PCOSense AI API Layer",
        "documentation": "/docs"
    }

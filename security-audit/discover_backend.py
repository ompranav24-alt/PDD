"""Automated backend stack, architecture, dependency, and endpoint discovery."""

from __future__ import annotations

import ast
import re
from pathlib import Path
from typing import Any


def detect_stack(repo_root: Path) -> dict[str, Any]:
    """Detect backend frameworks present in the repository."""
    detected: list[dict[str, str]] = []
    backend_dir = repo_root / "PCOSenseAI-Backend"
    req_file = backend_dir / "requirements.txt"
    if req_file.exists():
        reqs = req_file.read_text(encoding="utf-8", errors="ignore").lower()
        if "fastapi" in reqs:
            detected.append({
                "name": "PCOSenseAI-Backend",
                "language": "Python 3.x",
                "framework": "FastAPI + Uvicorn + Pydantic",
                "package_manager": "pip (requirements.txt)",
                "architecture": "Modular Layered Monolith (Routers + Pydantic Schemas)",
                "api_style": "REST (JSON + Multipart Upload + OpenAPI)",
            })
        elif "django" in reqs:
            detected.append({"name": "Backend", "language": "Python", "framework": "Django", "package_manager": "pip", "architecture": "Monolith", "api_style": "REST"})
        elif "flask" in reqs:
            detected.append({"name": "Backend", "language": "Python", "framework": "Flask", "package_manager": "pip", "architecture": "Monolith", "api_style": "REST"})

    # Check Node / Express / NestJS / TanStack SSR / Supabase
    web_pkg = repo_root / "pcos-web" / "package.json"
    if web_pkg.exists():
        pkg_text = web_pkg.read_text(encoding="utf-8", errors="ignore").lower()
        if "@supabase/supabase-js" in pkg_text:
            detected.append({
                "name": "pcos-web (SSR + Supabase)",
                "language": "TypeScript",
                "framework": "TanStack Start (Nitro) + Supabase PostgreSQL/Auth",
                "package_manager": "npm / bun",
                "architecture": "SSR Frontend + BaaS (Supabase RLS)",
                "api_style": "SSR Fetch + Supabase PostgREST",
            })

    # Generic fallback checks for Spring Boot, Go, Rails, ASP.NET, Laravel
    if (repo_root / "pom.xml").exists() or (repo_root / "build.gradle").exists():
        detected.append({"name": "Java Service", "language": "Java", "framework": "Spring Boot", "package_manager": "Maven/Gradle", "architecture": "Layered", "api_style": "REST"})
    if (repo_root / "go.mod").exists():
        detected.append({"name": "Go Service", "language": "Go", "framework": "Go net/http / Gin", "package_manager": "Go Modules", "architecture": "Service", "api_style": "REST"})

    return {
        "primary_backend": detected[0] if detected else {},
        "components": detected,
    }


def discover_fastapi_endpoints(backend_dir: Path) -> list[dict[str, Any]]:
    """Parse FastAPI app and router files via AST to build an accurate endpoint inventory."""
    endpoints: list[dict[str, Any]] = []
    app_dir = backend_dir / "app"
    if not app_dir.exists():
        return endpoints

    py_files = sorted(app_dir.rglob("*.py"))
    http_methods = {"get", "post", "put", "patch", "delete", "options", "head"}

    for py_file in py_files:
        source = py_file.read_text(encoding="utf-8", errors="ignore")
        tree = ast.parse(source, filename=str(py_file))

        # Find router prefix if declared: router = APIRouter(prefix="/api/...")
        prefix = ""
        for node in ast.walk(tree):
            if isinstance(node, ast.Assign) and isinstance(node.value, ast.Call):
                func_name = getattr(node.value.func, "id", "") or getattr(node.value.func, "attr", "")
                if func_name == "APIRouter":
                    for kw in node.value.keywords:
                        if kw.arg == "prefix" and isinstance(kw.value, ast.Constant):
                            prefix = str(kw.value.value)

        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                for dec in node.decorator_list:
                    if isinstance(dec, ast.Call) and isinstance(dec.func, ast.Attribute):
                        method_name = dec.func.attr.lower()
                        if method_name in http_methods:
                            path_arg = "/"
                            if dec.args and isinstance(dec.args[0], ast.Constant):
                                path_arg = str(dec.args[0].value)
                            full_path = f"{prefix.rstrip('/')}/{path_arg.lstrip('/')}".rstrip("/") or "/"
                            if path_arg == "/" and prefix:
                                full_path = prefix

                            # Check if Depends / auth guard appears in signature
                            arg_names = [a.arg for a in node.args.args]
                            has_depends = "Depends" in ast.get_source_segment(source, node) if hasattr(ast, "get_source_segment") else False
                            rel_file = str(py_file.relative_to(backend_dir.parent)).replace("\\", "/")
                            endpoints.append({
                                "endpoint": full_path,
                                "method": method_name.upper(),
                                "auth_required": "No (Missing Auth Guard)" if not has_depends else "Yes",
                                "expected_roles": "Public / Unauthenticated (Gap)" if not has_depends else "Authenticated User",
                                "controller": node.name,
                                "source_file": f"{rel_file}:{node.lineno}",
                                "category": "Public Auth/Health" if full_path in {"/", "/api/auth/login", "/api/auth/signup"} else "Clinical / Wellness API (Should Be Protected)",
                            })
    return endpoints


def parse_requirements(req_path: Path) -> list[dict[str, str]]:
    """Parse requirements.txt lines into structured dependency metadata."""
    deps: list[dict[str, str]] = []
    if not req_path.exists():
        return deps
    for raw in req_path.read_text(encoding="utf-8", errors="ignore").splitlines():
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        m = re.match(r"^([A-Za-z0-9_.\-\[\]]+)\s*(.*)$", line)
        if m:
            pkg, spec = m.group(1), m.group(2).strip() or "Unpinned (Latest)"
            pin_status = "Unpinned / Open Range" if ("==" not in spec) else "Pinned"
            deps.append({
                "package": pkg,
                "version_spec": spec,
                "pinning": pin_status,
                "risk_note": "Open-ended >= / unpinned spec risks unexpected breaking or vulnerable upgrades" if pin_status != "Pinned" else "Pinned version",
            })
    return deps

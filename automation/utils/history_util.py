"""Execution history persistence helper for multi-build trends."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any


def load_history(history_file: Path) -> list[dict[str, Any]]:
    if not history_file.exists():
        return []
    try:
        data = json.loads(history_file.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except Exception:
        return []


def append_build_history(history_file: Path, entry: dict[str, Any], max_entries: int = 50) -> list[dict[str, Any]]:
    history_file.parent.mkdir(parents=True, exist_ok=True)
    history = load_history(history_file)
    # Replace existing entry for the same build number if re-run
    filtered = [item for item in history if str(item.get("build_number")) != str(entry.get("build_number"))]
    filtered.append(entry)
    filtered = filtered[-max_entries:]
    history_file.write_text(json.dumps(filtered, indent=2), encoding="utf-8")
    return filtered

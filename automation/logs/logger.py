"""Structured logging and ADB logcat capture utilities."""

from __future__ import annotations

import logging
import subprocess
from pathlib import Path


def get_logger(name: str, log_file: Path | None = None) -> logging.Logger:
    logger = logging.getLogger(f"pcosense.e2e.{name}")
    if not logger.handlers:
        logger.setLevel(logging.INFO)
        formatter = logging.Formatter("%(asctime)s [%(levelname)s] [%(name)s] %(message)s")
        stream_handler = logging.StreamHandler()
        stream_handler.setFormatter(formatter)
        logger.addHandler(stream_handler)

        if log_file is not None:
            log_file.parent.mkdir(parents=True, exist_ok=True)
            file_handler = logging.FileHandler(log_file, encoding="utf-8")
            file_handler.setFormatter(formatter)
            logger.addHandler(file_handler)
    return logger


def capture_adb_logcat(output_path: Path, udid: str = "", tail_lines: int = 1500) -> Path | None:
    """Capture Android logcat output to a file when adb is available."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["adb"]
    if udid:
        cmd.extend(["-s", udid])
    cmd.extend(["logcat", "-d", "-v", "time"])
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=20, check=False)
        lines = proc.stdout.splitlines()
        if tail_lines and len(lines) > tail_lines:
            lines = lines[-tail_lines:]
        output_path.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return output_path
    except Exception:
        return None

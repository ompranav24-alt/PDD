"""Screenshot capture utilities for Appium WebDriver and ADB fallback."""

from __future__ import annotations

import re
import subprocess
from pathlib import Path
from typing import Any


def _safe_filename(name: str) -> str:
    return re.sub(r"[^A-Za-z0-9_.-]+", "_", name).strip("_")


def capture_appium_screenshot(driver: Any, output_dir: Path, test_id: str, suffix: str = "") -> Path | None:
    """Capture screenshot from Appium WebDriver session."""
    if driver is None:
        return None
    output_dir.mkdir(parents=True, exist_ok=True)
    stem = _safe_filename(f"{test_id}_{suffix}" if suffix else test_id)
    target = output_dir / f"{stem}.png"
    try:
        driver.get_screenshot_as_file(str(target))
        return target
    except Exception:
        return None


def capture_device_screenshot(output_dir: Path, test_id: str, udid: str = "") -> Path | None:
    """Capture raw framebuffer screenshot directly from Android device via adb."""
    output_dir.mkdir(parents=True, exist_ok=True)
    target = output_dir / f"{_safe_filename(test_id)}_device.png"
    cmd = ["adb"]
    if udid:
        cmd.extend(["-s", udid])
    cmd.extend(["exec-out", "screencap", "-p"])
    try:
        proc = subprocess.run(cmd, capture_output=True, timeout=15, check=False)
        if proc.returncode == 0 and proc.stdout:
            target.write_bytes(proc.stdout)
            return target
    except Exception:
        pass
    return None

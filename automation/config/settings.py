"""Central configuration for PCOSense Android Appium E2E Automation."""

from __future__ import annotations

import os
from dataclasses import dataclass, field
from pathlib import Path


REPO_ROOT = Path(__file__).resolve().parents[2]
AUTOMATION_ROOT = REPO_ROOT / "automation"
DEFAULT_RESULTS_DIR = REPO_ROOT / "Test Results"


@dataclass(frozen=True)
class FrameworkConfig:
    """Immutable runtime settings loaded from environment variables."""

    appium_url: str = field(default_factory=lambda: os.getenv("APPIUM_URL", "http://127.0.0.1:4723"))
    platform_name: str = "Android"
    automation_name: str = "UiAutomator2"
    device_name: str = field(default_factory=lambda: os.getenv("ANDROID_DEVICE_NAME", "Pixel_6_API_34"))
    udid: str = field(default_factory=lambda: os.getenv("ANDROID_UDID", ""))
    platform_version: str = field(default_factory=lambda: os.getenv("ANDROID_VERSION", "14"))
    app_package: str = field(default_factory=lambda: os.getenv("APP_PACKAGE", "com.pcosense.mobile"))
    app_activity: str = field(default_factory=lambda: os.getenv("APP_ACTIVITY", ".MainActivity"))
    app_path: str = field(
        default_factory=lambda: os.getenv(
            "APK_PATH",
            str(REPO_ROOT / "PCOSenseAI" / "android" / "app" / "build" / "outputs" / "apk" / "release" / "app-release.apk"),
        )
    )
    app_version: str = field(default_factory=lambda: os.getenv("APP_VERSION", "1.0.0"))
    api_base_url: str = field(default_factory=lambda: os.getenv("API_BASE_URL", "http://127.0.0.1:8000"))
    implicit_wait_sec: float = float(os.getenv("APPIUM_IMPLICIT_WAIT", "2.0"))
    explicit_wait_sec: float = float(os.getenv("APPIUM_EXPLICIT_WAIT", "12.0"))
    new_command_timeout_sec: int = int(os.getenv("APPIUM_NEW_COMMAND_TIMEOUT", "180"))
    system_port: int = int(os.getenv("SYSTEM_PORT", "8200"))
    min_pass_percentage: float = float(os.getenv("MIN_PASS_PERCENTAGE", "95.0"))
    build_number: str = field(default_factory=lambda: os.getenv("GITHUB_RUN_NUMBER", os.getenv("BUILD_NUMBER", "local-1")))
    git_commit: str = field(default_factory=lambda: os.getenv("GITHUB_SHA", "local-dev")[:12])
    git_branch: str = field(default_factory=lambda: os.getenv("GITHUB_REF_NAME", "main"))
    github_repo: str = field(default_factory=lambda: os.getenv("GITHUB_REPOSITORY", "ompranav24-alt/PDD"))
    results_dir: Path = field(default_factory=lambda: Path(os.getenv("TEST_RESULTS_DIR", str(DEFAULT_RESULTS_DIR))))
    history_dir: Path = field(default_factory=lambda: Path(os.getenv("HISTORY_DIR", str(REPO_ROOT / "Test Results" / "History"))))
    dry_run: bool = field(default_factory=lambda: os.getenv("E2E_DRY_RUN", "false").lower() == "true")


def get_config() -> FrameworkConfig:
    return FrameworkConfig()

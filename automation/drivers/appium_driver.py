"""Appium driver factory with parallel worker port isolation and health verification."""

from __future__ import annotations

import os
import time
from typing import Any

import requests
from appium import webdriver
from appium.options.android import UiAutomator2Options

from automation.config.settings import FrameworkConfig, get_config
from automation.logs.logger import get_logger

logger = get_logger("appium_driver")


def verify_appium_health(appium_url: str, timeout_sec: int = 30) -> dict[str, Any]:
    """Poll Appium /status endpoint until ready or raise RuntimeError."""
    status_url = f"{appium_url.rstrip('/')}/status"
    deadline = time.monotonic() + timeout_sec
    last_err: Exception | None = None
    while time.monotonic() < deadline:
        try:
            resp = requests.get(status_url, timeout=3)
            if resp.status_code == 200:
                payload = resp.json()
                value = payload.get("value", payload)
                if value.get("ready", True):
                    logger.info("Appium server healthy at %s", status_url)
                    return payload
        except Exception as exc:
            last_err = exc
        time.sleep(1)
    raise RuntimeError(f"Appium server did not become healthy at {status_url}: {last_err}")


def build_capabilities(cfg: FrameworkConfig, worker_index: int = 0) -> UiAutomator2Options:
    """Build UiAutomator2Options supporting parallel pytest-xdist workers."""
    options = UiAutomator2Options()
    options.platform_name = cfg.platform_name
    options.automation_name = cfg.automation_name
    options.device_name = cfg.device_name
    options.app_package = cfg.app_package
    options.app_activity = cfg.app_activity
    options.new_command_timeout = cfg.new_command_timeout_sec
    options.auto_grant_permissions = True
    options.no_reset = False
    options.full_reset = False
    options.disable_window_animation = True
    options.system_port = cfg.system_port + worker_index
    options.set_capability("uiautomator2ServerInstallTimeout", 60000)
    options.set_capability("adbExecTimeout", 60000)
    options.set_capability("ignoreHiddenApiPolicyError", True)
    options.set_capability("appWaitActivity", "*")

    if cfg.udid:
        options.udid = cfg.udid
    if cfg.platform_version:
        options.platform_version = cfg.platform_version
    if os.path.exists(cfg.app_path):
        options.app = cfg.app_path
    return options


def create_driver(cfg: FrameworkConfig | None = None, worker_index: int = 0) -> webdriver.Remote:
    """Create and configure a new Appium Remote WebDriver session."""
    cfg = cfg or get_config()
    verify_appium_health(cfg.appium_url, timeout_sec=30)
    options = build_capabilities(cfg, worker_index=worker_index)
    logger.info("Starting Appium session on %s (package=%s, systemPort=%s)", cfg.appium_url, cfg.app_package, options.system_port)
    driver = webdriver.Remote(command_executor=cfg.appium_url, options=options)
    driver.implicitly_wait(cfg.implicit_wait_sec)
    return driver

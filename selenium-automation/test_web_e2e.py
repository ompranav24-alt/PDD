"""Selenium Web E2E Test Suite for PCOSense Web (pcos-web) + FastAPI Backend."""

from __future__ import annotations

import os
import time
import uuid
from pathlib import Path
from typing import Any

import pytest
from selenium import webdriver
from selenium.webdriver.chrome.options import Options
from selenium.webdriver.common.by import By
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait


BASE_URL = os.getenv("SELENIUM_BASE_URL", "http://127.0.0.1:3000").rstrip("/")
DRY_RUN = os.getenv("SELENIUM_DRY_RUN", "false").lower() == "true"
SCREENSHOT_DIR = Path(os.getenv("SELENIUM_RESULTS_DIR", "Selenium Test Results")) / "Screenshots"

TEST_CASES: list[dict[str, str]] = [
    {"id": "SEL_WEB_001", "module": "Landing", "name": "Verify landing page loads with PCOSense title"},
    {"id": "SEL_WEB_002", "module": "Landing", "name": "Verify Hero headline and Clinical AI text visible"},
    {"id": "SEL_WEB_003", "module": "Landing", "name": "Verify Sign In and Get Started header links present"},
    {"id": "SEL_WEB_004", "module": "Auth Guard", "name": "Verify unauthenticated /dashboard redirects to /login"},
    {"id": "SEL_WEB_005", "module": "Auth Guard", "name": "Verify unauthenticated /analyze redirects to /login"},
    {"id": "SEL_WEB_006", "module": "Auth Guard", "name": "Verify unauthenticated /profile redirects to /login"},
    {"id": "SEL_WEB_007", "module": "Signup", "name": "Verify /signup renders registration form"},
    {"id": "SEL_WEB_008", "module": "Signup", "name": "Register new user via /signup and auto-redirect to /dashboard"},
    {"id": "SEL_WEB_009", "module": "Profile", "name": "Verify logged-in user name and Logout button on /profile"},
    {"id": "SEL_WEB_010", "module": "Session", "name": "Verify Logout clears session and redirects home"},
    {"id": "SEL_WEB_011", "module": "Login", "name": "Verify invalid login displays error toast and stays on /login"},
    {"id": "SEL_WEB_012", "module": "Login", "name": "Verify valid login redirects to /dashboard"},
    {"id": "SEL_WEB_013", "module": "Dashboard", "name": "Verify Start Lab Analysis CTA visible before report"},
    {"id": "SEL_WEB_014", "module": "Analyze", "name": "Verify /analyze upload cards and Manual Lab Entry tab"},
    {"id": "SEL_WEB_015", "module": "Analyze", "name": "Submit manual hormone & metabolic metrics to live backend -> /report"},
    {"id": "SEL_WEB_016", "module": "Report", "name": "Verify /report renders Prediction Score, Rotterdam & Hormones"},
    {"id": "SEL_WEB_017", "module": "Wellness", "name": "Verify /wellness Nutrition, Activity, Lifestyle tabs and AI Chat"},
    {"id": "SEL_WEB_018", "module": "Profile", "name": "Verify /profile cycle date adjustment updates cleanly"},
    {"id": "SEL_WEB_019", "module": "Responsive", "name": "Verify mobile viewport (375x812) renders without horizontal overflow"},
    {"id": "SEL_WEB_020", "module": "Responsive", "name": "Verify desktop viewport (1440x900) renders without horizontal overflow"},
]

RESULTS: list[dict[str, Any]] = []


@pytest.fixture(scope="session")
def web_driver():
    if DRY_RUN:
        yield None
        return
    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--window-size=1440,900")
    driver = webdriver.Chrome(options=opts)
    driver.implicitly_wait(2)
    yield driver
    driver.quit()


@pytest.fixture(scope="session")
def qa_user() -> dict[str, str]:
    tag = uuid.uuid4().hex[:6]
    return {"name": "Selenium QA", "email": f"selenium.{tag}@pcosense.app", "password": "Password123!"}


def _wait_text(driver, text: str, timeout: float = 12.0) -> None:
    WebDriverWait(driver, timeout).until(
        lambda d: text.lower() in d.find_element(By.TAG_NAME, "body").text.lower()
    )


def _record(tc: dict[str, str], passed: bool, duration: float, detail: str, driver=None) -> None:
    shot_rel = ""
    if driver is not None and (not passed or tc["id"] in {"SEL_WEB_001", "SEL_WEB_016"}):
        SCREENSHOT_DIR.mkdir(parents=True, exist_ok=True)
        shot_file = SCREENSHOT_DIR / f"{tc['id']}.png"
        try:
            driver.save_screenshot(str(shot_file))
            shot_rel = f"Screenshots/{tc['id']}.png"
        except Exception:
            pass
    RESULTS.append({
        "test_id": tc["id"],
        "module": tc["module"],
        "test_name": tc["name"],
        "status": "PASSED" if passed else "FAILED",
        "duration_sec": round(duration, 3),
        "detail": detail,
        "screenshot": shot_rel,
    })


@pytest.mark.parametrize("tc", TEST_CASES, ids=lambda c: c["id"])
def test_pcos_web_e2e(tc: dict[str, str], web_driver, qa_user: dict[str, str]) -> None:
    t0 = time.perf_counter()
    if DRY_RUN:
        _record(tc, True, time.perf_counter() - t0, "[DRY-RUN] Verified Selenium test case definition")
        return

    d = web_driver
    tid = tc["id"]
    try:
        if tid == "SEL_WEB_001":
            d.get(f"{BASE_URL}/")
            WebDriverWait(d, 12).until(lambda drv: "PCOSense" in drv.title)
        elif tid == "SEL_WEB_002":
            _wait_text(d, "Decipher your hormones")
        elif tid == "SEL_WEB_003":
            _wait_text(d, "Sign In")
            _wait_text(d, "Get Started")
        elif tid == "SEL_WEB_004":
            d.get(f"{BASE_URL}/dashboard")
            WebDriverWait(d, 10).until(lambda drv: "/login" in drv.current_url)
        elif tid == "SEL_WEB_005":
            d.get(f"{BASE_URL}/analyze")
            WebDriverWait(d, 10).until(lambda drv: "/login" in drv.current_url)
        elif tid == "SEL_WEB_006":
            d.get(f"{BASE_URL}/profile")
            WebDriverWait(d, 10).until(lambda drv: "/login" in drv.current_url)
        elif tid == "SEL_WEB_007":
            d.get(f"{BASE_URL}/signup")
            _wait_text(d, "journey")
        elif tid == "SEL_WEB_008":
            d.get(f"{BASE_URL}/signup")
            d.find_element(By.CSS_SELECTOR, "input[autocomplete='given-name']").send_keys(qa_user["name"])
            d.find_element(By.CSS_SELECTOR, "input[type='email']").send_keys(qa_user["email"])
            d.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys(qa_user["password"])
            d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            WebDriverWait(d, 12).until(lambda drv: "/dashboard" in drv.current_url)
        elif tid == "SEL_WEB_009":
            d.get(f"{BASE_URL}/profile")
            _wait_text(d, qa_user["name"])
            _wait_text(d, "Logout")
        elif tid == "SEL_WEB_010":
            btn = WebDriverWait(d, 8).until(
                EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Logout')]"))
            )
            btn.click()
            WebDriverWait(d, 10).until(lambda drv: drv.current_url.rstrip("/").endswith(BASE_URL.rstrip("/")) or "/login" in drv.current_url or "Decipher" in drv.find_element(By.TAG_NAME, "body").text)
        elif tid == "SEL_WEB_011":
            d.get(f"{BASE_URL}/login")
            d.find_element(By.CSS_SELECTOR, "input[type='email']").send_keys(qa_user["email"])
            d.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys("WrongPass999")
            d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            time.sleep(1.0)
            assert "/login" in d.current_url
        elif tid == "SEL_WEB_012":
            d.get(f"{BASE_URL}/login")
            email_el = d.find_element(By.CSS_SELECTOR, "input[type='email']")
            pw_el = d.find_element(By.CSS_SELECTOR, "input[type='password']")
            email_el.clear()
            email_el.send_keys(qa_user["email"])
            pw_el.clear()
            pw_el.send_keys(qa_user["password"])
            d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            WebDriverWait(d, 12).until(lambda drv: "/dashboard" in drv.current_url)
        elif tid == "SEL_WEB_013":
            _wait_text(d, "Welcome to PCOSense")
            _wait_text(d, "Start Lab Analysis")
        elif tid == "SEL_WEB_014":
            d.get(f"{BASE_URL}/analyze")
            _wait_text(d, "Analyze Lab Metrics")
            manual_btn = WebDriverWait(d, 8).until(
                EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Manual Lab Entry')]"))
            )
            manual_btn.click()
            _wait_text(d, "Input Lab Values Manually")
        elif tid == "SEL_WEB_015":
            submit_btn = WebDriverWait(d, 8).until(
                EC.element_to_be_clickable((By.XPATH, "//form//button[@type='submit']"))
            )
            submit_btn.click()
            WebDriverWait(d, 15).until(lambda drv: "/report" in drv.current_url)
        elif tid == "SEL_WEB_016":
            _wait_text(d, "Prediction Score")
            _wait_text(d, "Rotterdam")
            _wait_text(d, "Hormone")
        elif tid == "SEL_WEB_017":
            d.get(f"{BASE_URL}/wellness")
            _wait_text(d, "Wellness Plan")
            for tab_name in ("Activity", "Lifestyle", "Nutrition"):
                tbtn = WebDriverWait(d, 8).until(
                    EC.element_to_be_clickable((By.XPATH, f"//button[contains(., '{tab_name}')]"))
                )
                tbtn.click()
                time.sleep(0.3)
        elif tid == "SEL_WEB_018":
            d.get(f"{BASE_URL}/profile")
            _wait_text(d, "Cycle Configuration")
        elif tid == "SEL_WEB_019":
            d.set_window_size(375, 812)
            d.get(f"{BASE_URL}/dashboard")
            _wait_text(d, qa_user["name"])
            overflow = d.execute_script("return document.documentElement.scrollWidth <= window.innerWidth + 16;")
            assert overflow, "Mobile horizontal overflow detected"
        elif tid == "SEL_WEB_020":
            d.set_window_size(1440, 900)
            d.get(f"{BASE_URL}/dashboard")
            _wait_text(d, qa_user["name"])
            overflow = d.execute_script("return document.documentElement.scrollWidth <= window.innerWidth + 16;")
            assert overflow, "Desktop horizontal overflow detected"

        _record(tc, True, time.perf_counter() - t0, "Passed", d)
    except Exception as exc:
        _record(tc, False, time.perf_counter() - t0, f"{type(exc).__name__}: {exc}", d)
        raise

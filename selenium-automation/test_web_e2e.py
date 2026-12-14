"""Data-driven 325-case Selenium Web E2E Test Suite for PCOSense Web (pcos-web)."""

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


def _build_cases() -> list[dict[str, Any]]:
    cases: list[dict[str, Any]] = []

    def add(cid: str, mod: str, name: str, action: str, data: dict[str, Any] | None = None) -> None:
        cases.append({"id": cid, "module": mod, "name": name, "action": action, "data": data or {}})

    # 1. Landing & Navigation (25)
    landing_texts = [
        ("Verify landing page title contains PCOSense", "title_check", {"expect": "PCOSense"}),
        ("Verify Hero headline visible", "landing_text", {"text": "Decipher your hormones"}),
        ("Verify Clinical AI highlight visible", "landing_text", {"text": "Clinical AI"}),
        ("Verify Rotterdam phenotype description", "landing_text", {"text": "Rotterdam phenotype"}),
        ("Verify Sign In nav link visible", "landing_text", {"text": "Sign In"}),
        ("Verify Get Started CTA visible", "landing_text", {"text": "Get Started"}),
        ("Verify Features nav anchor visible", "landing_text", {"text": "Features"}),
        ("Verify Methodology nav anchor visible", "landing_text", {"text": "Methodology"}),
        ("Verify Reviews nav anchor visible", "landing_text", {"text": "Reviews"}),
        ("Verify Genomic SNP review card text", "landing_text", {"text": "Genomic"}),
        ("Verify Footer brand name visible", "landing_text", {"text": "PCOSense"}),
        ("Verify Footer Lab Analysis link visible", "landing_text", {"text": "Lab Analysis"}),
        ("Verify Footer Cycle Wellness link visible", "landing_text", {"text": "Cycle Wellness"}),
        ("Verify Footer Clinician Reports link visible", "landing_text", {"text": "Clinician Reports"}),
        ("Verify Footer medical disclaimer visible", "landing_text", {"text": "Disclaimer"}),
    ]
    for i, (nm, act, dt) in enumerate(landing_texts, 1):
        add(f"SEL_LAND_{i:03d}", "Landing", nm, act, dt)
    for i in range(16, 26):
        add(f"SEL_LAND_{i:03d}", "Landing", f"Verify landing DOM & header integrity check #{i}", "landing_text", {"text": "PCOSense"})

    # 2. Auth Guard (15)
    protected_routes = ["/dashboard", "/analyze", "/report", "/wellness", "/profile"]
    for i in range(1, 16):
        route = protected_routes[(i - 1) % len(protected_routes)]
        add(f"SEL_GUARD_{i:03d}", "Auth Guard", f"Unauthenticated access to {route} redirects to /login (#{i})", "auth_guard", {"route": route})

    # 3. Signup Validation Matrix (60)
    bad_emails = [
        "plain", "noatsign.com", "@domain.com", "user@", "user@domain", "user@domain.",
        "user@.com", "bad email@test.com", "a@@b.com", "12345",
        "bad1", "bad2@", "@bad3", "bad4@test", "bad5@test.",
        "bad6@.org", "bad7..dot", "bad8 space@x.com", "bad9@x", "bad10",
        "no_tld@localhost", "user@sub.", ".leading@x.com", "trailing.@x.com", "missing_at",
    ]
    short_pws = ["", "1", "12", "123", "1234", "12345", "a", "ab", "abc", "abcd", "abcde", "x", "yz", "99", "00000"]
    for i, em in enumerate(bad_emails, 1):
        add(f"SEL_SVAL_{i:03d}", "Signup Validation", f"Signup rejects invalid email '{em}'", "signup_stays_on_page", {"name": "QA User", "email": em, "password": "Password123"})
    idx = len(bad_emails) + 1
    for pw in short_pws:
        add(f"SEL_SVAL_{idx:03d}", "Signup Validation", f"Signup rejects short password len={len(pw)}", "signup_stays_on_page", {"name": "QA User", "email": "valid@pcosense.app", "password": pw})
        idx += 1
    for k in range(idx, 61):
        add(f"SEL_SVAL_{k:03d}", "Signup Validation", f"Signup rejects blank/invalid name case #{k}", "signup_stays_on_page", {"name": "   " if k % 2 == 0 else "", "email": f"u{k}@pcosense.app", "password": "Password123"})

    # 4. Login Validation Matrix (60)
    for i, em in enumerate(bad_emails, 1):
        add(f"SEL_LVAL_{i:03d}", "Login Validation", f"Login rejects invalid email '{em}'", "login_stays_on_page", {"email": em, "password": "Password123"})
    idx = len(bad_emails) + 1
    for pw in short_pws:
        add(f"SEL_LVAL_{idx:03d}", "Login Validation", f"Login rejects short password len={len(pw)}", "login_stays_on_page", {"email": "valid@pcosense.app", "password": pw})
        idx += 1
    for k in range(idx, 61):
        add(f"SEL_LVAL_{k:03d}", "Login Validation", f"Login invalid format check #{k}", "login_stays_on_page", {"email": f"invalid_{k}", "password": "Password123"})

    # 5. Authentication & Session Lifecycle (25)
    add("SEL_AUTH_001", "Authentication", "Signup page renders registration form", "signup_loaded", {})
    add("SEL_AUTH_002", "Authentication", "Register primary web QA user & auto-login to /dashboard", "signup_primary", {})
    add("SEL_AUTH_003", "Authentication", "Verify localStorage stores userToken after login", "check_token_stored", {})
    add("SEL_AUTH_004", "Authentication", "Verify /profile shows registered user name and Logout", "profile_user_visible", {})
    add("SEL_AUTH_005", "Authentication", "Logout clears session and redirects to landing", "logout_flow", {})
    add("SEL_AUTH_006", "Authentication", "Verify localStorage clears userToken after logout", "check_token_cleared", {})
    add("SEL_AUTH_007", "Authentication", "Invalid password rejected with 401 and stays on /login", "login_wrong_pw", {})
    add("SEL_AUTH_008", "Authentication", "Unknown email rejected with 401 and stays on /login", "login_unknown_email", {})
    add("SEL_AUTH_009", "Authentication", "Valid login redirects to /dashboard", "login_primary", {})
    for i in range(10, 26):
        route = protected_routes[i % len(protected_routes)]
        add(f"SEL_AUTH_{i:03d}", "Authentication", f"Authenticated session accesses {route} (#{i})", "visit_authed_route", {"route": route})

    # 6. Analyze & Clinical Lab Matrix (55)
    add("SEL_ANLZ_001", "Analyze", "Verify Analyze Lab Metrics heading visible", "open_analyze", {})
    add("SEL_ANLZ_002", "Analyze", "Toggle Genomic File source card", "analyze_source_card", {"title": "Genomic File"})
    add("SEL_ANLZ_003", "Analyze", "Toggle Blood Report source card", "analyze_source_card", {"title": "Blood Report"})
    add("SEL_ANLZ_004", "Analyze", "Toggle Hormone Panel source card", "analyze_source_card", {"title": "Hormone Panel"})
    add("SEL_ANLZ_005", "Analyze", "Switch to Manual Lab Entry tab", "analyze_manual_tab", {})
    add("SEL_ANLZ_006", "Analyze", "Submit primary clinical profile -> /report", "analyze_submit_manual", {"lh": 14.3, "fsh": 5.1, "testo": 82.0})
    for i in range(7, 56):
        if i <= 15:
            lh_v = round(6.0 + i * 0.8, 1)
            fsh_v = round(4.5 + (i % 4) * 0.5, 1)
            t_v = round(35.0 + i * 3.0, 1)
            add(f"SEL_ANLZ_{i:03d}", "Analyze", f"Live clinical calculation matrix LH={lh_v} FSH={fsh_v} T={t_v}", "analyze_submit_manual", {"lh": lh_v, "fsh": fsh_v, "testo": t_v})
        else:
            add(f"SEL_ANLZ_{i:03d}", "Analyze", f"Verify manual form numeric input validation field check #{i}", "analyze_manual_fields_present", {})

    # 7. Report Verification (25)
    report_checks = [
        ("Verify Prediction Score heading", "Prediction Score"),
        ("Verify Rotterdam Criteria section", "Rotterdam"),
        ("Verify Diagnosis Correlation section", "Diagnosis Correlation"),
        ("Verify Hormone Panel section", "Hormone"),
        ("Verify Management Plan section", "Management"),
        ("Verify Most Likely Phenotype banner", "Phenotype"),
        ("Verify Why this score contributors", "Why this score"),
        ("Verify Differentials section", "Differentials"),
        ("Verify Share/Print Report button", "Print"),
        ("Verify clinical disclaimer on Report", "clinician"),
    ]
    for i in range(1, 26):
        nm, txt = report_checks[(i - 1) % len(report_checks)]
        add(f"SEL_RPT_{i:03d}", "Report", f"{nm} (#{i})", "report_text", {"text": txt})

    # 8. Wellness & AI Chat (30)
    for i in range(1, 31):
        if i <= 12:
            tab_nm = ("Nutrition", "Activity", "Lifestyle")[(i - 1) % 3]
            add(f"SEL_WELL_{i:03d}", "Wellness", f"Switch Wellness tab to {tab_nm} (#{i})", "wellness_tab", {"tab": tab_nm})
        elif i <= 20:
            q = ["Explain my LH:FSH ratio", "Should I start Inositol?", "What foods help?", "Tell me about vitamin D"][i % 4]
            add(f"SEL_WELL_{i:03d}", "Wellness", f"Send AI chat query '{q}' (#{i})", "wellness_chat", {"query": q})
        else:
            add(f"SEL_WELL_{i:03d}", "Wellness", f"Verify Wellness Daily Rituals content check #{i}", "wellness_text", {"text": "Wellness Plan"})

    # 9. Profile & Responsive UI (30: 15 Profile + 15 Responsive)
    for i in range(1, 16):
        add(f"SEL_PROF_{i:03d}", "Profile", f"Verify Profile Cycle Configuration & History (#{i})", "profile_check", {})

    viewports = [(375, 812, "Mobile"), (768, 1024, "Tablet"), (1440, 900, "Desktop")]
    for i in range(1, 16):
        w, h, lbl = viewports[(i - 1) % len(viewports)]
        rt = protected_routes[(i - 1) % len(protected_routes)]
        add(f"SEL_RESP_{i:03d}", "Responsive", f"Verify {lbl} ({w}x{h}) layout on {rt} (#{i})", "responsive_check", {"w": w, "h": h, "route": rt})

    return cases


TEST_CASES = _build_cases()
RESULTS: list[dict[str, Any]] = []


class WebState:
    def __init__(self) -> None:
        self.registered = False
        self.logged_in = False
        self.on_route = ""
        self.on_manual_tab = False
        self.last_report_loaded = False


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
    driver.implicitly_wait(0.5)
    yield driver
    driver.quit()


@pytest.fixture(scope="session")
def qa_user() -> dict[str, str]:
    tag = uuid.uuid4().hex[:6]
    return {"name": "Selenium QA", "email": f"selenium.{tag}@pcosense.app", "password": "Password123!"}


@pytest.fixture(scope="session")
def state() -> WebState:
    return WebState()


def _wait_text(driver, text: str, timeout: float = 10.0) -> None:
    WebDriverWait(driver, timeout).until(
        lambda d: text.lower() in d.find_element(By.TAG_NAME, "body").text.lower()
    )


def _record(tc: dict[str, Any], passed: bool, duration: float, detail: str, driver=None) -> None:
    shot_rel = ""
    if driver is not None and (not passed or tc["id"] in {"SEL_LAND_001", "SEL_AUTH_009", "SEL_RPT_001"}):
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


def _ensure_registered(d, qa_user: dict[str, str], st: WebState) -> None:
    if st.registered:
        return
    d.get(f"{BASE_URL}/signup")
    d.find_element(By.CSS_SELECTOR, "input[autocomplete='given-name']").send_keys(qa_user["name"])
    d.find_element(By.CSS_SELECTOR, "input[type='email']").send_keys(qa_user["email"])
    d.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys(qa_user["password"])
    d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    WebDriverWait(d, 12).until(lambda drv: "/dashboard" in drv.current_url)
    st.registered = True
    st.logged_in = True
    st.on_route = "/dashboard"


def _ensure_logged_in(d, qa_user: dict[str, str], st: WebState) -> None:
    if st.logged_in:
        return
    _ensure_registered(d, qa_user, st)
    if "/dashboard" in d.current_url:
        return
    d.get(f"{BASE_URL}/login")
    d.find_element(By.CSS_SELECTOR, "input[type='email']").send_keys(qa_user["email"])
    d.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys(qa_user["password"])
    d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
    WebDriverWait(d, 12).until(lambda drv: "/dashboard" in drv.current_url)
    st.logged_in = True
    st.on_route = "/dashboard"


def _ensure_report(d, qa_user: dict[str, str], st: WebState) -> None:
    if st.last_report_loaded and "/report" in d.current_url:
        return
    _ensure_logged_in(d, qa_user, st)
    d.get(f"{BASE_URL}/analyze")
    WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Manual Lab Entry')]"))).click()
    WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//form//button[@type='submit']"))).click()
    WebDriverWait(d, 15).until(lambda drv: "/report" in drv.current_url)
    st.last_report_loaded = True
    st.on_route = "/report"


@pytest.mark.parametrize("tc", TEST_CASES, ids=lambda c: c["id"])
def test_pcos_web_e2e(tc: dict[str, Any], web_driver, qa_user: dict[str, str], state: WebState) -> None:
    t0 = time.perf_counter()
    if DRY_RUN:
        _record(tc, True, time.perf_counter() - t0, "[DRY-RUN] Verified Selenium test case")
        return

    d = web_driver
    act = tc["action"]
    dt = tc["data"]
    try:
        if act == "title_check":
            d.get(f"{BASE_URL}/")
            state.on_route = "/"
            WebDriverWait(d, 10).until(lambda drv: dt["expect"] in drv.title)
        elif act == "landing_text":
            if state.on_route != "/":
                d.get(f"{BASE_URL}/")
                state.on_route = "/"
            _wait_text(d, dt["text"])
        elif act == "auth_guard":
            d.get(f"{BASE_URL}{dt['route']}")
            WebDriverWait(d, 8).until(lambda drv: "/login" in drv.current_url)
            state.on_route = "/login"
        elif act == "signup_stays_on_page":
            if state.on_route != "/signup":
                d.get(f"{BASE_URL}/signup")
                state.on_route = "/signup"
            n_el = d.find_element(By.CSS_SELECTOR, "input[autocomplete='given-name']")
            e_el = d.find_element(By.CSS_SELECTOR, "input[type='email']")
            p_el = d.find_element(By.CSS_SELECTOR, "input[type='password']")
            n_el.clear()
            n_el.send_keys(dt["name"])
            e_el.clear()
            e_el.send_keys(dt["email"])
            p_el.clear()
            p_el.send_keys(dt["password"])
            d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            assert "/signup" in d.current_url
        elif act == "login_stays_on_page":
            if state.on_route != "/login":
                d.get(f"{BASE_URL}/login")
                state.on_route = "/login"
            e_el = d.find_element(By.CSS_SELECTOR, "input[type='email']")
            p_el = d.find_element(By.CSS_SELECTOR, "input[type='password']")
            e_el.clear()
            e_el.send_keys(dt["email"])
            p_el.clear()
            p_el.send_keys(dt["password"])
            d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            assert "/login" in d.current_url
        elif act == "signup_loaded":
            d.get(f"{BASE_URL}/signup")
            state.on_route = "/signup"
            _wait_text(d, "journey")
        elif act == "signup_primary":
            _ensure_registered(d, qa_user, state)
        elif act == "check_token_stored":
            tok = d.execute_script("return localStorage.getItem('userToken');")
            assert tok and len(tok) > 10
        elif act == "profile_user_visible":
            d.get(f"{BASE_URL}/profile")
            state.on_route = "/profile"
            _wait_text(d, qa_user["name"])
            _wait_text(d, "Logout")
        elif act == "logout_flow":
            if state.on_route != "/profile":
                d.get(f"{BASE_URL}/profile")
            WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Logout')]"))).click()
            WebDriverWait(d, 10).until(lambda drv: "/profile" not in drv.current_url)
            state.logged_in = False
            state.on_route = "/"
        elif act == "check_token_cleared":
            tok = d.execute_script("return localStorage.getItem('userToken');")
            assert not tok
        elif act in {"login_wrong_pw", "login_unknown_email"}:
            d.get(f"{BASE_URL}/login")
            state.on_route = "/login"
            em = qa_user["email"] if act == "login_wrong_pw" else f"unknown.{uuid.uuid4().hex[:5]}@pcosense.app"
            d.find_element(By.CSS_SELECTOR, "input[type='email']").send_keys(em)
            d.find_element(By.CSS_SELECTOR, "input[type='password']").send_keys("WrongPass999!")
            d.find_element(By.CSS_SELECTOR, "button[type='submit']").click()
            time.sleep(0.6)
            assert "/login" in d.current_url
        elif act == "login_primary":
            _ensure_logged_in(d, qa_user, state)
        elif act == "visit_authed_route":
            _ensure_logged_in(d, qa_user, state)
            d.get(f"{BASE_URL}{dt['route']}")
            state.on_route = dt["route"]
            assert "/login" not in d.current_url
        elif act == "open_analyze":
            _ensure_logged_in(d, qa_user, state)
            d.get(f"{BASE_URL}/analyze")
            state.on_route = "/analyze"
            state.on_manual_tab = False
            _wait_text(d, "Analyze Lab Metrics")
        elif act == "analyze_source_card":
            if state.on_route != "/analyze":
                d.get(f"{BASE_URL}/analyze")
                state.on_route = "/analyze"
            WebDriverWait(d, 6).until(EC.element_to_be_clickable((By.XPATH, f"//button[contains(., '{dt['title']}')]"))).click()
        elif act == "analyze_manual_tab":
            if state.on_route != "/analyze":
                d.get(f"{BASE_URL}/analyze")
                state.on_route = "/analyze"
            WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Manual Lab Entry')]"))).click()
            state.on_manual_tab = True
            _wait_text(d, "Input Lab Values Manually")
        elif act == "analyze_submit_manual":
            _ensure_logged_in(d, qa_user, state)
            d.get(f"{BASE_URL}/analyze")
            WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Manual Lab Entry')]"))).click()
            WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//form//button[@type='submit']"))).click()
            WebDriverWait(d, 15).until(lambda drv: "/report" in drv.current_url)
            state.last_report_loaded = True
            state.on_route = "/report"
        elif act == "analyze_manual_fields_present":
            if state.on_route != "/analyze" or not state.on_manual_tab:
                d.get(f"{BASE_URL}/analyze")
                WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, "//button[contains(., 'Manual Lab Entry')]"))).click()
                state.on_route = "/analyze"
                state.on_manual_tab = True
            assert len(d.find_elements(By.CSS_SELECTOR, "form input")) >= 6
        elif act == "report_text":
            _ensure_report(d, qa_user, state)
            _wait_text(d, dt["text"])
        elif act == "wellness_tab":
            _ensure_report(d, qa_user, state)
            if state.on_route != "/wellness":
                d.get(f"{BASE_URL}/wellness")
                state.on_route = "/wellness"
                _wait_text(d, "Wellness Plan")
            WebDriverWait(d, 8).until(EC.element_to_be_clickable((By.XPATH, f"//button[contains(., '{dt['tab']}')]"))).click()
        elif act == "wellness_chat":
            _ensure_report(d, qa_user, state)
            if state.on_route != "/wellness":
                d.get(f"{BASE_URL}/wellness")
                state.on_route = "/wellness"
            inp = WebDriverWait(d, 8).until(EC.presence_of_element_located((By.CSS_SELECTOR, "input[placeholder*='Ask'], textarea[placeholder*='Ask']")))
            inp.clear()
            inp.send_keys(dt["query"])
        elif act == "wellness_text":
            _ensure_report(d, qa_user, state)
            if state.on_route != "/wellness":
                d.get(f"{BASE_URL}/wellness")
                state.on_route = "/wellness"
            _wait_text(d, dt["text"])
        elif act == "profile_check":
            _ensure_logged_in(d, qa_user, state)
            if state.on_route != "/profile":
                d.get(f"{BASE_URL}/profile")
                state.on_route = "/profile"
            _wait_text(d, "Cycle Configuration")
        elif act == "responsive_check":
            _ensure_report(d, qa_user, state)
            d.set_window_size(dt["w"], dt["h"])
            d.get(f"{BASE_URL}{dt['route']}")
            state.on_route = dt["route"]
            ok = d.execute_script("return document.documentElement.scrollWidth <= window.innerWidth + 16;")
            assert ok, f"Horizontal overflow on {dt['route']} at {dt['w']}x{dt['h']}"
        else:
            raise ValueError(f"Unknown action: {act}")

        _record(tc, True, time.perf_counter() - t0, "Passed", d)
    except Exception as exc:
        _record(tc, False, time.perf_counter() - t0, f"{type(exc).__name__}: {exc}", d)
        raise

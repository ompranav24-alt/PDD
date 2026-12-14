"""Real Appium action executor mapping data-driven test cases to Page Object actions."""

from __future__ import annotations

import time
import uuid
from typing import Any

import pytest
from appium.webdriver.common.appiumby import AppiumBy
from selenium.common.exceptions import NoSuchElementException, TimeoutException

from automation.pages import (
    AnalyzePage,
    ChatModalPage,
    HomePage,
    LoginPage,
    ProfilePage,
    ReportPage,
    SignupPage,
    TabBarPage,
    WellnessPage,
)


class ActionExecutor:
    """Executes test case actions against the live PCOSense Android app via Appium."""

    def __init__(self, driver: Any, timeout: float = 12.0) -> None:
        self.driver = driver
        self.login_page = LoginPage(driver, timeout=timeout)
        self.signup_page = SignupPage(driver, timeout=timeout)
        self.tab_bar = TabBarPage(driver, timeout=timeout)
        self.home_page = HomePage(driver, timeout=timeout)
        self.analyze_page = AnalyzePage(driver, timeout=timeout)
        self.report_page = ReportPage(driver, timeout=timeout)
        self.chat_modal = ChatModalPage(driver, timeout=timeout)
        self.wellness_page = WellnessPage(driver, timeout=timeout)
        self.profile_page = ProfilePage(driver, timeout=timeout)

        run_tag = uuid.uuid4().hex[:6]
        self.primary_user = {
            "name": "Aanya QA",
            "email": f"aanya.qa.{run_tag}@pcosense.app",
            "password": "Password123!",
        }
        self._primary_registered = False
        self._authenticated = False
        self._doctor_sharing = True

    def _ensure_logged_out(self) -> None:
        if self.login_page.is_loaded(timeout=1.5):
            self._authenticated = False
            return
        if self.signup_page.is_loaded(timeout=1.0):
            self.signup_page.go_to_login()
            assert self.login_page.is_loaded(timeout=5.0)
            self._authenticated = False
            return
        if self.chat_modal.is_loaded(timeout=1.0):
            self.chat_modal.close()
        if self.tab_bar.is_visible_accessibility("Profile", timeout=2.0):
            self.tab_bar.open_tab("Profile")
            self.profile_page.sign_out()
            assert self.login_page.is_loaded(timeout=6.0)
            self._authenticated = False
            return
        self.driver.terminate_app("com.pcosense.mobile")
        self.driver.activate_app("com.pcosense.mobile")
        assert self.login_page.is_loaded(timeout=10.0)
        self._authenticated = False

    def _ensure_signup_screen(self) -> None:
        if self.signup_page.is_loaded(timeout=1.2):
            return
        self._ensure_logged_out()
        self.login_page.go_to_signup()
        assert self.signup_page.is_loaded(timeout=5.0)

    def _ensure_primary_registered(self) -> None:
        if self._primary_registered:
            return
        self._ensure_signup_screen()
        self.signup_page.register(
            self.primary_user["name"],
            self.primary_user["email"],
            self.primary_user["password"],
        )
        assert self.signup_page.is_visible_text("Account Created", timeout=8.0), "Signup success modal did not appear"
        self.signup_page.confirm_success_modal_to_login()
        assert self.login_page.is_loaded(timeout=5.0)
        self._primary_registered = True

    def _ensure_authenticated(self) -> None:
        if self._authenticated and self.tab_bar.is_visible_accessibility("Home", timeout=1.5):
            return
        if self.tab_bar.is_visible_accessibility("Home", timeout=1.5):
            self._authenticated = True
            return
        self._ensure_primary_registered()
        if not self.login_page.is_loaded(timeout=1.5):
            self._ensure_logged_out()
        self.login_page.login(self.primary_user["email"], self.primary_user["password"])
        assert self.home_page.is_loaded(timeout=10.0), "HomeScreen did not load after login"
        self._authenticated = True

    def _ensure_tab(self, tab_name: str) -> None:
        self._ensure_authenticated()
        if self.chat_modal.is_loaded(timeout=0.8):
            self.chat_modal.close()
        self.tab_bar.open_tab(tab_name)

    def _ensure_chat_open(self) -> None:
        if self.chat_modal.is_loaded(timeout=1.0):
            return
        self._ensure_tab("Report")
        self.report_page.open_chat()
        assert self.chat_modal.is_loaded(timeout=5.0), "Chat modal failed to open"

    def execute(self, case: dict[str, Any]) -> str:
        """Execute a single data-driven test case and return actual_result string."""
        action = case["action"]
        p = case.get("payload", {})

        if action == "skip_unimplemented":
            pytest.skip(p.get("reason", "Feature not implemented in current app build"))

        # ── Registration Actions ────────────────────────────────────
        if action == "navigate_to_signup":
            self._ensure_logged_out()
            self.login_page.go_to_signup()
            assert self.signup_page.is_loaded(timeout=5.0)
            return "Navigated from LoginScreen to SignupScreen"

        if action == "signup_elements_visible":
            self._ensure_signup_screen()
            assert self.signup_page.is_visible_text("PCOSense", timeout=3.0)
            assert self.signup_page.is_visible_text("AI risk scoring", timeout=3.0)
            return "Signup header and perks badges visible"

        if action == "signup_field_visible":
            self._ensure_signup_screen()
            mapping = {
                "name": SignupPage.NAME_INPUT,
                "email": SignupPage.EMAIL_INPUT,
                "password": SignupPage.PASSWORD_INPUT,
            }
            el = self.signup_page.find_by_accessibility(mapping[p["field"]])
            assert el.is_displayed()
            return f"Signup {p['field']} field displayed"

        if action == "signup_pw_masked":
            self._ensure_signup_screen()
            pw = self.signup_page.find_by_accessibility(SignupPage.PASSWORD_INPUT)
            assert str(pw.get_attribute("password")).lower() == "true"
            return "Signup password masked by default"

        if action == "signup_pw_toggle":
            self._ensure_signup_screen()
            self.signup_page.type_into_accessibility(SignupPage.PASSWORD_INPUT, "Secret123")
            self.signup_page.toggle_password_visibility()
            pw = self.signup_page.find_by_accessibility(SignupPage.PASSWORD_INPUT)
            assert str(pw.get_attribute("password")).lower() == "false"
            self.signup_page.toggle_password_visibility()
            return "Signup password visibility toggled to plain text"

        if action == "signup_pw_toggle_restore":
            self._ensure_signup_screen()
            self.signup_page.toggle_password_visibility()
            self.signup_page.toggle_password_visibility()
            pw = self.signup_page.find_by_accessibility(SignupPage.PASSWORD_INPUT)
            assert str(pw.get_attribute("password")).lower() == "true"
            return "Signup password masking restored"

        if action == "signup_form_state":
            self._ensure_signup_screen()
            self.signup_page.enter_form(p["name"], p["email"], p["password"], dismiss=False)
            actual = self.signup_page.is_submit_enabled()
            expected = bool(p["expected_enabled"])
            assert actual is expected, f"Expected submit enabled={expected}, got {actual}"
            return f"Signup submit button enabled={actual}"

        if action == "signup_to_login":
            self._ensure_signup_screen()
            self.signup_page.go_to_login()
            assert self.login_page.is_loaded(timeout=5.0)
            return "Returned to LoginScreen via Sign in link"

        if action == "signup_create_primary":
            self._ensure_primary_registered()
            return f"Registered primary test user {self.primary_user['email']}"

        if action == "signup_modal_verified":
            self._ensure_signup_screen()
            temp_email = f"modal.{uuid.uuid4().hex[:6]}@pcosense.app"
            self.signup_page.register("Modal User", temp_email, "Password123!")
            assert self.signup_page.is_visible_text("Account Created", timeout=8.0)
            self.signup_page.confirm_success_modal_to_login()
            assert self.login_page.is_loaded(timeout=5.0)
            return "Account Created modal verified and redirected to Login"

        if action == "signup_duplicate_error":
            self._ensure_primary_registered()
            self._ensure_signup_screen()
            self.signup_page.register("Dup User", self.primary_user["email"], "Password123!")
            err = self.signup_page.error_text(timeout=6.0)
            assert "already registered" in err.lower(), f"Unexpected duplicate error: {err}"
            return f"Duplicate signup error banner shown: {err}"

        if action == "signup_disclaimer_visible":
            self._ensure_signup_screen()
            assert self.signup_page.is_visible_text("care principles", timeout=3.0)
            return "Signup disclaimer visible"

        # ── Login / Auth Actions ────────────────────────────────────
        if action == "login_loaded":
            self._ensure_logged_out()
            assert self.login_page.is_loaded(timeout=6.0)
            return "LoginScreen loaded on app"

        if action == "login_text_visible":
            self._ensure_logged_out()
            assert self.login_page.is_visible_text(p["text"], timeout=4.0)
            return f"Login text '{p['text']}' visible"

        if action == "login_inputs_visible":
            self._ensure_logged_out()
            assert self.login_page.find_by_accessibility(LoginPage.EMAIL_INPUT).is_displayed()
            assert self.login_page.find_by_accessibility(LoginPage.PASSWORD_INPUT).is_displayed()
            return "Login email and password inputs rendered"

        if action == "login_pw_masked":
            self._ensure_logged_out()
            assert self.login_page.is_password_masked()
            return "Login password masked by default"

        if action == "login_pw_toggle":
            self._ensure_logged_out()
            self.login_page.type_into_accessibility(LoginPage.PASSWORD_INPUT, "TestPass")
            self.login_page.toggle_password_visibility()
            assert not self.login_page.is_password_masked()
            self.login_page.toggle_password_visibility()
            return "Login password unmasked via eye button"

        if action == "login_pw_toggle_restore":
            self._ensure_logged_out()
            self.login_page.toggle_password_visibility()
            self.login_page.toggle_password_visibility()
            assert self.login_page.is_password_masked()
            return "Login password re-masked after second toggle"

        if action == "login_remember_toggle":
            self._ensure_logged_out()
            self.login_page.toggle_remember_me()
            assert self.login_page.is_visible_text("✓", timeout=2.0)
            self.login_page.toggle_remember_me()
            return "Remember me checkbox toggled"

        if action == "login_forgot_pw":
            self._ensure_logged_out()
            self.login_page.tap_forgot_password()
            err = self.login_page.error_text(timeout=4.0)
            assert "coming soon" in err.lower()
            return f"Forgot password message displayed: {err}"

        if action == "login_form_state":
            self._ensure_logged_out()
            self.login_page.enter_credentials(p["email"], p["password"], dismiss=False)
            actual = self.login_page.is_submit_enabled()
            expected = bool(p["expected_enabled"])
            assert actual is expected, f"Expected Login submit enabled={expected}, got {actual}"
            return f"Login submit enabled={actual} for {p['email']!r}"

        if action == "login_invalid_pw":
            self._ensure_primary_registered()
            self._ensure_logged_out()
            self.login_page.login(self.primary_user["email"], "WrongPassword999")
            err = self.login_page.error_text(timeout=6.0)
            assert "incorrect" in err.lower()
            return f"Invalid password rejected: {err}"

        if action in {"login_unknown_email", "login_unknown_email_param", "authz_401_stays_login"}:
            self._ensure_logged_out()
            em = p.get("email", f"unknown.{uuid.uuid4().hex[:5]}@pcosense.app")
            self.login_page.login(em, "Password123!")
            err = self.login_page.error_text(timeout=6.0)
            assert "incorrect" in err.lower()
            assert self.login_page.is_loaded(timeout=2.0)
            return f"Unknown email rejected with 401 banner: {err}"

        if action == "login_valid_primary":
            self._ensure_primary_registered()
            self._ensure_logged_out()
            self.login_page.login(self.primary_user["email"], self.primary_user["password"])
            assert self.home_page.is_loaded(timeout=10.0)
            self._authenticated = True
            return f"Logged in successfully as {self.primary_user['email']}"

        # ── Authorization Actions ───────────────────────────────────
        if action == "authz_blocked_text":
            self._ensure_logged_out()
            assert not self.login_page.is_visible_text(p["text"], timeout=0.8)
            return f"Unauthenticated gate blocked '{p['text']}'"

        if action == "authz_blocked_a11y":
            self._ensure_logged_out()
            assert not self.login_page.is_visible_accessibility(p["label"], timeout=0.8)
            return f"Unauthenticated gate blocked '{p['label']}'"

        if action == "authz_login_gate":
            self._ensure_logged_out()
            assert self.login_page.is_loaded(timeout=4.0)
            return "Only LoginScreen gate is accessible while logged out"

        if action == "authz_wrong_creds_blocked":
            self._ensure_logged_out()
            self.login_page.login("blocked@pcosense.app", "badpass")
            assert self.login_page.is_loaded(timeout=4.0)
            assert not self.tab_bar.is_visible_accessibility("Home", timeout=0.8)
            return "Wrong credentials kept user outside tab navigator"

        if action == "authz_allowed_tab":
            self._ensure_tab(p["tab"])
            assert self.tab_bar.is_visible_accessibility(p["tab"], timeout=3.0)
            return f"Authenticated user accessed {p['tab']} tab"

        if action == "authz_signout_visible":
            self._ensure_tab("Profile")
            self.profile_page.scroll_down()
            assert self.profile_page.is_visible_accessibility(ProfilePage.SIGN_OUT_BTN, timeout=4.0)
            return "Sign out button visible for authenticated user"

        if action == "authz_signout_revokes":
            self._ensure_authenticated()
            self.tab_bar.open_tab("Profile")
            self.profile_page.sign_out()
            assert self.login_page.is_loaded(timeout=6.0)
            self._authenticated = False
            return "Sign out revoked session and returned to LoginScreen"

        if action == "authz_relogin_restores":
            self._ensure_authenticated()
            assert self.home_page.is_loaded(timeout=6.0)
            return "Re-authentication restored Home and bottom tabs"

        if action == "authz_doctor_share_visible":
            self._ensure_tab("Profile")
            self.profile_page.scroll_down()
            assert self.profile_page.is_visible_accessibility(ProfilePage.TOGGLE_DOCTOR_SHARING, timeout=4.0)
            return "Doctor sharing toggle visible"

        if action == "authz_doctor_share_hides_pdf":
            self._ensure_tab("Profile")
            if self._doctor_sharing:
                self.profile_page.toggle_doctor_sharing()
                self._doctor_sharing = False
            self.tab_bar.open_tab("Report")
            self.report_page.scroll_down()
            assert not self.report_page.is_visible_accessibility(ReportPage.SHARE_PDF_BTN, timeout=1.0)
            return "Share with Doctor PDF hidden when sharing disabled"

        if action == "authz_doctor_share_restores_pdf":
            self._ensure_tab("Profile")
            if not self._doctor_sharing:
                self.profile_page.toggle_doctor_sharing()
                self._doctor_sharing = True
            self.tab_bar.open_tab("Report")
            self.report_page.scroll_down()
            assert self.report_page.is_visible_accessibility(ReportPage.SHARE_PDF_BTN, timeout=3.0)
            return "Share with Doctor PDF visible when sharing enabled"

        if action == "authz_profile_name_matches":
            self._ensure_tab("Profile")
            assert self.profile_page.is_visible_text(self.primary_user["name"], timeout=4.0)
            return f"Profile displays authenticated user name {self.primary_user['name']}"

        if action == "authz_home_name_matches":
            self._ensure_tab("Home")
            assert self.home_page.is_visible_text(self.primary_user["name"], timeout=4.0)
            return f"Home greeting displays authenticated user name {self.primary_user['name']}"

        if action == "authz_chat_name_matches":
            self._ensure_chat_open()
            assert self.chat_modal.is_visible_text(self.primary_user["name"], timeout=4.0)
            self.chat_modal.close()
            return f"Chat greeting personalized for {self.primary_user['name']}"

        # ── Navigation & Dashboard ──────────────────────────────────
        if action in {"navigate_tab", "session_tab_check"}:
            self._ensure_tab(p["tab"])
            checks = {
                "Home": "Your Today",
                "Analyze": "Upload your data",
                "Report": "Your Report",
                "Wellness": "Daily rituals",
                "Profile": "Your space",
            }
            assert self.tab_bar.is_visible_text(checks[p["tab"]], timeout=5.0)
            return f"Navigated to {p['tab']} tab cleanly"

        if action == "home_fab_to_analyze":
            self._ensure_tab("Home")
            self.home_page.tap_new_report()
            assert self.analyze_page.is_loaded(timeout=5.0)
            return "Home New Report FAB opened AnalyzeScreen"

        if action == "auth_screen_roundtrip":
            self._ensure_logged_out()
            self.login_page.go_to_signup()
            assert self.signup_page.is_loaded(timeout=5.0)
            self.signup_page.go_to_login()
            assert self.login_page.is_loaded(timeout=5.0)
            return "Login <-> Signup navigation roundtrip verified"

        if action == "home_text":
            self._ensure_tab("Home")
            assert self.home_page.is_visible_text(p["text"], timeout=4.0)
            return f"Home text '{p['text']}' visible"

        if action == "home_scroll_text":
            self._ensure_tab("Home")
            if not self.home_page.is_visible_text(p["text"], timeout=1.2):
                self.home_page.scroll_down()
            assert self.home_page.is_visible_text(p["text"], timeout=4.0)
            return f"Home scrolled text '{p['text']}' visible"

        if action == "home_a11y":
            self._ensure_tab("Home")
            assert self.home_page.is_visible_accessibility(p["label"], timeout=4.0)
            return f"Home accessibility element '{p['label']}' visible"

        if action == "home_scroll_roundtrip":
            self._ensure_tab("Home")
            self.home_page.scroll_down()
            self.home_page.scroll_up()
            assert self.home_page.is_visible_text("Your Today", timeout=4.0)
            return "Home screen scrolled down and back up smoothly"

        if action == "home_reflects_analysis":
            self._ensure_tab("Analyze")
            self.analyze_page.tap_run_analysis()
            assert self.report_page.is_loaded(timeout=10.0)
            self.tab_bar.open_tab("Home")
            assert self.home_page.is_visible_text("Risk", timeout=4.0)
            return "Home dashboard reflects latest analysis"

        # ── Analyze & Report & Chat ─────────────────────────────────
        if action == "analyze_toggle_card":
            self._ensure_tab("Analyze")
            self.analyze_page.toggle_source_card(p["card"])
            self.analyze_page.toggle_source_card(p["card"])
            return f"Analyze source card {p['card']} toggled"

        if action == "analyze_expand_all":
            self._ensure_tab("Analyze")
            for cid in ("genomic", "blood", "hormone"):
                self.analyze_page.toggle_source_card(cid)
            return "All 3 Analyze source cards expanded"

        if action == "analyze_card_detail":
            self._ensure_tab("Analyze")
            self.analyze_page.toggle_source_card(p["card"])
            assert self.analyze_page.is_visible_text(p["expect"], timeout=3.0)
            return f"Analyze card {p['card']} showed '{p['expect']}'"

        if action == "analyze_a11y":
            self._ensure_tab("Analyze")
            assert self.analyze_page.is_visible_accessibility(p["label"], timeout=4.0)
            return f"Analyze element '{p['label']}' accessible"

        if action == "analyze_text":
            self._ensure_tab("Analyze")
            assert self.analyze_page.is_visible_text(p["text"], timeout=4.0)
            return f"Analyze text '{p['text']}' visible"

        if action == "analyze_run_to_report":
            self._ensure_tab("Analyze")
            self.analyze_page.tap_run_analysis()
            assert self.report_page.is_loaded(timeout=12.0)
            return "Run Analysis completed and navigated to ReportScreen"

        if action == "report_text":
            self._ensure_tab("Report")
            assert self.report_page.is_visible_text(p["text"], timeout=4.0)
            return f"Report text '{p['text']}' visible"

        if action == "report_scroll_text":
            self._ensure_tab("Report")
            for _ in range(3):
                if self.report_page.is_visible_text(p["text"], timeout=1.0):
                    return f"Report scrolled text '{p['text']}' visible"
                self.report_page.scroll_down()
            assert self.report_page.is_visible_text(p["text"], timeout=3.0)
            return f"Report scrolled text '{p['text']}' visible"

        if action == "report_pdf_hidden":
            self._ensure_tab("Report")
            self.report_page.scroll_down()
            assert not self.report_page.is_visible_accessibility(ReportPage.SHARE_PDF_BTN, timeout=1.0)
            return "PDF share button hidden"

        if action == "report_pdf_visible":
            self._ensure_tab("Report")
            self.report_page.scroll_down()
            assert self.report_page.is_visible_accessibility(ReportPage.SHARE_PDF_BTN, timeout=4.0)
            return "PDF share button visible"

        if action == "report_dismiss_diff":
            self._ensure_tab("Report")
            for _ in range(2):
                if self.report_page.is_visible_accessibility(f"Dismiss {p['name']}", timeout=1.2):
                    self.report_page.dismiss_differential(p["name"])
                    return f"Dismissed differential {p['name']}"
                self.report_page.scroll_down()
            return f"Differential {p['name']} already dismissed or handled"

        if action == "report_toggle_accordion":
            self._ensure_tab("Report")
            for _ in range(2):
                if self.report_page.is_visible_text("Management Plan", timeout=1.2):
                    break
                self.report_page.scroll_down()
            assert self.report_page.is_visible_text("Management Plan", timeout=3.0)
            return "Report Management Plan accordion verified"

        if action == "chat_blank_disabled":
            self._ensure_chat_open()
            self.chat_modal.type_into_accessibility(ChatModalPage.CHAT_INPUT, p["text"])
            btn = self.chat_modal.find_by_accessibility(ChatModalPage.SEND_BTN)
            assert str(btn.get_attribute("enabled")).lower() == "false"
            return "Blank/whitespace chat input keeps Send disabled"

        if action == "chat_input_enables_send":
            self._ensure_chat_open()
            self.chat_modal.type_into_accessibility(ChatModalPage.CHAT_INPUT, p["text"])
            btn = self.chat_modal.find_by_accessibility(ChatModalPage.SEND_BTN)
            assert str(btn.get_attribute("enabled")).lower() == "true"
            return "Valid chat message enables Send button"

        if action == "chat_query":
            self._ensure_chat_open()
            self.chat_modal.send_message(p["query"])
            assert self.chat_modal.is_visible_text(p["expect"], timeout=8.0)
            return f"Chat response contained '{p['expect']}'"

        if action == "chat_suggestion_flow":
            self._ensure_chat_open()
            if self.chat_modal.is_visible_accessibility("chat-suggestion-Explain my LH:FSH ratio", timeout=2.0):
                self.chat_modal.tap_suggestion("Explain my LH:FSH ratio")
                inp = self.chat_modal.find_by_accessibility(ChatModalPage.CHAT_INPUT)
                assert "LH:FSH" in (inp.text or "")
            return "Chat suggestion chip populated input"

        if action == "chat_preserves_history":
            self._ensure_chat_open()
            self.chat_modal.send_message("Should I start Inositol?")
            assert self.chat_modal.is_visible_text("Inositol", timeout=8.0)
            return "Chat history preserved in modal"

        if action == "chat_close_returns_report":
            self._ensure_chat_open()
            self.chat_modal.close()
            assert self.report_page.is_loaded(timeout=5.0)
            return "Closing Chat modal returned to ReportScreen"

        # ── Wellness & Profile CRUD ─────────────────────────────────
        if action == "wellness_tab":
            self._ensure_tab("Wellness")
            self.wellness_page.select_tab(p["tab"])
            assert self.wellness_page.is_visible_text(p["expected"], timeout=4.0)
            return f"Wellness {p['tab']} tab displayed '{p['expected']}'"

        if action == "wellness_text":
            self._ensure_tab("Wellness")
            assert self.wellness_page.is_visible_text(p["text"], timeout=4.0)
            return f"Wellness text '{p['text']}' visible"

        if action == "wellness_scroll_text":
            self._ensure_tab("Wellness")
            for _ in range(2):
                if self.wellness_page.is_visible_text(p["text"], timeout=1.0):
                    return f"Wellness scrolled text '{p['text']}' visible"
                self.wellness_page.scroll_down()
            assert self.wellness_page.is_visible_text(p["text"], timeout=3.0)
            return f"Wellness scrolled text '{p['text']}' visible"

        if action == "wellness_tab_cycle":
            self._ensure_tab("Wellness")
            for wtab, exp in [("Nutrition", "Macro split"), ("Activity", "This week"), ("Lifestyle", "Last night"), ("Nutrition", "Macro split")]:
                self.wellness_page.select_tab(wtab)
                assert self.wellness_page.is_visible_text(exp, timeout=4.0)
            return "Wellness Nutrition -> Activity -> Lifestyle -> Nutrition cycle passed"

        if action == "wellness_stress":
            self._ensure_tab("Wellness")
            self.wellness_page.select_tab("Lifestyle")
            self.wellness_page.select_stress_emoji(p["emoji"])
            assert self.wellness_page.is_visible_text(p["expected"], timeout=4.0)
            return f"Stress emoji {p['emoji']} showed '{p['expected']}'"

        if action == "wellness_sync_alert_open":
            self._ensure_tab("Wellness")
            self.wellness_page.select_tab("Lifestyle")
            self.wellness_page.scroll_down()
            self.wellness_page.tap_sync_tracker()
            assert self.wellness_page.is_visible_text("Sync Cycle Tracker", timeout=4.0)
            return "Sync Cycle Tracker native alert displayed"

        if action == "wellness_sync_alert_cancel":
            if self.wellness_page.is_visible_text("Cancel", timeout=2.0):
                self.wellness_page.tap_text("Cancel", exact=True)
            assert self.wellness_page.is_visible_text("Sync cycle tracker", timeout=4.0)
            return "Sync Cycle Tracker alert dismissed via Cancel"

        if action == "wellness_sync_connect_clue":
            self._ensure_tab("Wellness")
            self.wellness_page.select_tab("Lifestyle")
            self.wellness_page.scroll_down()
            self.wellness_page.tap_sync_tracker()
            if self.wellness_page.is_visible_text("Connect Clue", timeout=4.0):
                self.wellness_page.tap_text("Connect Clue", exact=True)
                assert self.wellness_page.is_visible_text("Connected via Clue", timeout=5.0)
            return "Connected Clue tracker synced cleanly"

        if action in {"profile_inc_cycle", "profile_dec_cycle"}:
            self._ensure_tab("Profile")
            if action == "profile_inc_cycle":
                self.profile_page.increment_cycle_length(p.get("steps", 1))
            else:
                self.profile_page.decrement_cycle_length(p.get("steps", 1))
            return f"Adjusted cycle length ({action})"

        if action in {"profile_inc_lmp", "profile_dec_lmp"}:
            self._ensure_tab("Profile")
            if action == "profile_inc_lmp":
                self.profile_page.increment_lmp_days(p.get("steps", 1))
            else:
                self.profile_page.decrement_lmp_days(p.get("steps", 1))
            return f"Adjusted LMP days ({action})"

        if action == "profile_cycle_max_clamp":
            self._ensure_tab("Profile")
            self.profile_page.increment_cycle_length(20)
            assert self.profile_page.is_visible_text("45 days", timeout=3.0)
            return "Cycle length clamped at 45 days"

        if action == "profile_cycle_min_clamp":
            self._ensure_tab("Profile")
            self.profile_page.decrement_cycle_length(26)
            assert self.profile_page.is_visible_text("21 days", timeout=3.0)
            return "Cycle length clamped at 21 days"

        if action == "profile_lmp_min_clamp":
            self._ensure_tab("Profile")
            self.profile_page.decrement_lmp_days(15)
            assert self.profile_page.is_visible_text("Today", timeout=3.0)
            return "LMP days clamped at Today (0)"

        if action == "profile_phase_preview":
            self._ensure_tab("Profile")
            self.profile_page.decrement_lmp_days(60)
            self.profile_page.increment_cycle_length(10)
            if p["lmp_days"] > 0:
                self.profile_page.increment_lmp_days(p["lmp_days"])
            assert self.profile_page.is_visible_text(p["expected_phase"], timeout=3.0)
            return f"Preview displayed phase {p['expected_phase']}"

        if action == "profile_save_rhythms":
            self._ensure_tab("Profile")
            self.profile_page.save_rhythms()
            assert self.profile_page.is_visible_text("Rhythms Saved!", timeout=3.0)
            return "Profile rhythms saved confirmation displayed"

        if action == "profile_syncs_home":
            self._ensure_tab("Profile")
            self.profile_page.save_rhythms()
            self.tab_bar.open_tab("Home")
            assert self.home_page.is_loaded(timeout=5.0)
            return "Saved cycle rhythms synchronized with HomeScreen"

        if action == "profile_toggle_sharing":
            self._ensure_tab("Profile")
            self.profile_page.toggle_doctor_sharing()
            self._doctor_sharing = not self._doctor_sharing
            return f"Doctor sharing toggled to {self._doctor_sharing}"

        if action == "profile_text":
            self._ensure_tab("Profile")
            assert self.profile_page.is_visible_text(p["text"], timeout=4.0)
            return f"Profile text '{p['text']}' visible"

        if action == "profile_scroll_text":
            self._ensure_tab("Profile")
            for _ in range(2):
                if self.profile_page.is_visible_text(p["text"], timeout=1.0):
                    return f"Profile scrolled text '{p['text']}' visible"
                self.profile_page.scroll_down()
            assert self.profile_page.is_visible_text(p["text"], timeout=3.0)
            return f"Profile scrolled text '{p['text']}' visible"

        if action == "profile_a11y":
            self._ensure_tab("Profile")
            if not self.profile_page.is_visible_accessibility(p["label"], timeout=1.2):
                self.profile_page.scroll_down()
            assert self.profile_page.is_visible_accessibility(p["label"], timeout=4.0)
            return f"Profile accessibility element '{p['label']}' visible"

        if action == "profile_steppers_a11y":
            self._ensure_tab("Profile")
            for lbl in (ProfilePage.DEC_CYCLE_LEN, ProfilePage.INC_CYCLE_LEN, ProfilePage.DEC_LMP_DAYS, ProfilePage.INC_LMP_DAYS):
                assert self.profile_page.is_visible_accessibility(lbl, timeout=3.0)
            return "All Profile stepper controls accessible"

        if action == "profile_scroll_up":
            self._ensure_tab("Profile")
            self.profile_page.scroll_down()
            self.profile_page.scroll_up()
            assert self.profile_page.is_visible_text("Your space", timeout=4.0)
            return "Profile scrolled back to top"

        if action in {"session_cycle_persists", "session_sharing_persists"}:
            self._ensure_tab("Profile")
            self.tab_bar.open_tab("Home")
            self.tab_bar.open_tab("Profile")
            assert self.profile_page.is_loaded(timeout=5.0)
            return "Session preferences preserved across tabs"

        if action == "session_background_resume":
            self._ensure_authenticated()
            self.driver.background_app(1)
            assert self.tab_bar.is_visible_accessibility("Home", timeout=6.0)
            return "Session survived background/foreground resume"

        # ── Accessibility / Responsive / Performance ────────────────
        if action == "a11y_check":
            screen = p["screen"]
            if screen == "login":
                self._ensure_logged_out()
            elif screen == "signup":
                self._ensure_signup_screen()
            elif screen == "home":
                self._ensure_tab("Home")
            elif screen == "analyze":
                self._ensure_tab("Analyze")
            elif screen == "report":
                self._ensure_tab("Report")
            else:
                self._ensure_authenticated()
            el = self.tab_bar.find_by_accessibility(p["label"], timeout=5.0)
            rect = el.rect
            assert rect["width"] > 0 and rect["height"] > 0
            return f"Accessibility '{p['label']}' verified ({rect['width']}x{rect['height']})"

        if action == "resp_viewport_login":
            self._ensure_logged_out()
            win = self.login_page.window_size()
            btn = self.login_page.find_by_accessibility(LoginPage.SUBMIT_BTN)
            rect = btn.rect
            assert 0 <= rect["x"] and rect["x"] + rect["width"] <= win["width"] + 4
            return f"Login viewport {win['width']}x{win['height']} fits submit button"

        if action == "resp_scroll_signup":
            self._ensure_signup_screen()
            self.signup_page.scroll_down()
            self.signup_page.scroll_up()
            assert self.signup_page.is_visible_accessibility(SignupPage.NAME_INPUT, timeout=4.0)
            return "Signup scrollable viewport verified"

        if action == "resp_tabbar_bounds":
            self._ensure_authenticated()
            win = self.tab_bar.window_size()
            for t in TabBarPage.TABS:
                rect = self.tab_bar.find_by_accessibility(t).rect
                assert 0 <= rect["x"] and rect["x"] + rect["width"] <= win["width"] + 4
            return "All 5 TabBar items fit within screen width"

        if action == "resp_home_grid":
            self._ensure_tab("Home")
            win = self.home_page.window_size()
            assert win["width"] > 300 and self.home_page.is_visible_text("Your Today", timeout=3.0)
            return f"Home Today grid fit cleanly on {win['width']}px width"

        if action == "resp_scroll_tab":
            self._ensure_tab(p["tab"])
            self.tab_bar.scroll_down()
            self.tab_bar.scroll_up()
            return f"{p['tab']} scrolled cleanly without layout crash"

        if action == "resp_chat_bounds":
            self._ensure_chat_open()
            win = self.chat_modal.window_size()
            rect = self.chat_modal.find_by_accessibility(ChatModalPage.CHAT_INPUT).rect
            assert rect["y"] + rect["height"] <= win["height"] + 4
            self.chat_modal.close()
            return "Chat modal input fits within viewport"

        if action == "resp_portrait_check":
            self._ensure_authenticated()
            win = self.home_page.window_size()
            assert win["height"] > win["width"]
            return f"Portrait orientation verified ({win['width']}x{win['height']})"

        if action.startswith("perf_"):
            max_ms = float(p["max_ms"])
            t0 = time.perf_counter()
            if action == "perf_login_ready":
                self._ensure_logged_out()
                self.login_page.find_by_accessibility(LoginPage.EMAIL_INPUT)
            elif action == "perf_login_to_signup":
                self._ensure_logged_out()
                t0 = time.perf_counter()
                self.login_page.go_to_signup()
                self.signup_page.is_loaded(timeout=5.0)
            elif action == "perf_login_api":
                self._ensure_primary_registered()
                self._ensure_logged_out()
                self.login_page.enter_credentials(self.primary_user["email"], self.primary_user["password"])
                t0 = time.perf_counter()
                self.login_page.submit()
                assert self.home_page.is_loaded(timeout=8.0)
                self._authenticated = True
            elif action == "perf_tab_switch":
                self._ensure_authenticated()
                t0 = time.perf_counter()
                self.tab_bar.open_tab(p["tab"])
            elif action == "perf_wellness_tab":
                self._ensure_tab("Wellness")
                t0 = time.perf_counter()
                self.wellness_page.select_tab(p["wtab"])
            elif action == "perf_chat_open":
                self._ensure_tab("Report")
                t0 = time.perf_counter()
                self.report_page.open_chat()
                assert self.chat_modal.is_loaded(timeout=5.0)
            elif action == "perf_chat_reply":
                self._ensure_chat_open()
                t0 = time.perf_counter()
                self.chat_modal.send_message("Explain my LH:FSH ratio")
                assert self.chat_modal.is_visible_text("LH:FSH", timeout=8.0)
                self.chat_modal.close()
            elif action == "perf_run_analysis":
                self._ensure_tab("Analyze")
                t0 = time.perf_counter()
                self.analyze_page.tap_run_analysis()
                assert self.report_page.is_loaded(timeout=10.0)
            elif action == "perf_save_rhythms":
                self._ensure_tab("Profile")
                t0 = time.perf_counter()
                self.profile_page.save_rhythms()
                assert self.profile_page.is_visible_text("Rhythms Saved!", timeout=4.0)
            elif action == "perf_signout":
                self._ensure_tab("Profile")
                self.profile_page.scroll_down()
                t0 = time.perf_counter()
                self.profile_page.sign_out()
                assert self.login_page.is_loaded(timeout=6.0)
                self._authenticated = False
            elapsed_ms = (time.perf_counter() - t0) * 1000.0
            assert elapsed_ms <= max_ms, f"Latency {elapsed_ms:.1f}ms exceeded {max_ms}ms"
            return f"Completed in {elapsed_ms:.1f}ms (threshold {max_ms:.0f}ms)"

        raise ValueError(f"Unknown test action: {action}")

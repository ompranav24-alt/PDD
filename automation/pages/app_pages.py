"""Page Objects for TabBar, Home, Analyze, Report, ChatModal, Wellness, and Profile screens."""

from __future__ import annotations

from automation.pages.base_page import BasePage


class TabBarPage(BasePage):
    TABS = ("Home", "Analyze", "Report", "Wellness", "Profile")

    def open_tab(self, tab_name: str) -> None:
        self.tap_accessibility(tab_name)

    def is_tab_bar_visible(self, timeout: float = 5.0) -> bool:
        return all(self.is_visible_accessibility(t, timeout=timeout) for t in self.TABS)


class HomePage(BasePage):
    NEW_REPORT_FAB = "New Report"

    def is_loaded(self, timeout: float = 8.0) -> bool:
        return self.is_visible_text("Your Today", timeout=timeout)

    def tap_new_report(self) -> None:
        self.tap_accessibility(self.NEW_REPORT_FAB)


class AnalyzePage(BasePage):
    UPLOAD_ZONE = "Upload medical report"
    RUN_ANALYSIS_BTN = "Run Analysis"
    SOURCE_CARDS = ("source-card-genomic", "source-card-blood", "source-card-hormone")

    def is_loaded(self, timeout: float = 8.0) -> bool:
        return self.is_visible_accessibility(self.RUN_ANALYSIS_BTN, timeout=timeout)

    def toggle_source_card(self, card_id: str) -> None:
        self.tap_accessibility(f"source-card-{card_id}")

    def tap_run_analysis(self) -> None:
        self.tap_accessibility(self.RUN_ANALYSIS_BTN)


class ReportPage(BasePage):
    SHARE_PDF_BTN = "Share with Doctor"
    CHAT_FAB = "Ask PCOSense AI"

    def is_loaded(self, timeout: float = 10.0) -> bool:
        return self.is_visible_text("Your Report", timeout=timeout)

    def open_chat(self) -> None:
        self.tap_accessibility(self.CHAT_FAB)

    def dismiss_differential(self, name: str) -> None:
        self.tap_accessibility(f"Dismiss {name}")

    def tap_share_pdf(self) -> None:
        self.tap_accessibility(self.SHARE_PDF_BTN)


class ChatModalPage(BasePage):
    CHAT_INPUT = "chat-input"
    SEND_BTN = "Send"
    CLOSE_BTN = "Close"

    def is_loaded(self, timeout: float = 6.0) -> bool:
        return self.is_visible_accessibility(self.CHAT_INPUT, timeout=timeout)

    def send_message(self, message: str) -> None:
        self.type_into_accessibility(self.CHAT_INPUT, message)
        self.tap_accessibility(self.SEND_BTN)

    def tap_suggestion(self, text: str) -> None:
        self.tap_accessibility(f"chat-suggestion-{text}")

    def close(self) -> None:
        self.tap_accessibility(self.CLOSE_BTN)


class WellnessPage(BasePage):
    SYNC_TRACKER_BTN = "wellness-sync-tracker"

    def is_loaded(self, timeout: float = 8.0) -> bool:
        return self.is_visible_text("Wellness", timeout=timeout)

    def select_tab(self, tab_name: str) -> None:
        self.tap_accessibility(f"wellness-tab-{tab_name}")

    def select_stress_emoji(self, emoji: str) -> None:
        self.tap_accessibility(f"wellness-stress-{emoji}")

    def tap_sync_tracker(self) -> None:
        self.tap_accessibility(self.SYNC_TRACKER_BTN)


class ProfilePage(BasePage):
    DEC_CYCLE_LEN = "Decrease average cycle length"
    INC_CYCLE_LEN = "Increase average cycle length"
    DEC_LMP_DAYS = "Decrease days since last period"
    INC_LMP_DAYS = "Increase days since last period"
    SAVE_RHYTHMS_BTN = "profile-save-rhythms-button"
    TOGGLE_DOCTOR_SHARING = "Toggle doctor sharing"
    SIGN_OUT_BTN = "Sign out of your account"

    def is_loaded(self, timeout: float = 8.0) -> bool:
        return self.is_visible_text("Profile", timeout=timeout)

    def increment_cycle_length(self, steps: int = 1) -> None:
        for _ in range(steps):
            self.tap_accessibility(self.INC_CYCLE_LEN)

    def decrement_cycle_length(self, steps: int = 1) -> None:
        for _ in range(steps):
            self.tap_accessibility(self.DEC_CYCLE_LEN)

    def increment_lmp_days(self, steps: int = 1) -> None:
        for _ in range(steps):
            self.tap_accessibility(self.INC_LMP_DAYS)

    def decrement_lmp_days(self, steps: int = 1) -> None:
        for _ in range(steps):
            self.tap_accessibility(self.DEC_LMP_DAYS)

    def save_rhythms(self) -> None:
        self.tap_accessibility(self.SAVE_RHYTHMS_BTN)

    def toggle_doctor_sharing(self) -> None:
        try:
            self.tap_accessibility(self.TOGGLE_DOCTOR_SHARING, timeout=3.0)
        except Exception:
            self.scroll_down()
            self.tap_accessibility(self.TOGGLE_DOCTOR_SHARING, timeout=5.0)

    def sign_out(self) -> None:
        try:
            self.tap_accessibility(self.SIGN_OUT_BTN, timeout=3.0)
        except Exception:
            self.scroll_down()
            self.tap_accessibility(self.SIGN_OUT_BTN, timeout=5.0)

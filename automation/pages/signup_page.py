"""Page Object for PCOSense SignupScreen."""

from __future__ import annotations

from appium.webdriver.common.appiumby import AppiumBy

from automation.pages.base_page import BasePage


class SignupPage(BasePage):
    NAME_INPUT = "signup-name-input"
    EMAIL_INPUT = "signup-email-input"
    PASSWORD_INPUT = "signup-password-input"
    TOGGLE_PW_BTN = "signup-toggle-password"
    SUBMIT_BTN = "signup-submit-button"
    SIGNIN_LINK = "signup-signin-link"
    ERROR_BANNER = "signup-error-banner"
    SUCCESS_SIGNIN_BTN = "signup-success-signin-button"

    def is_loaded(self, timeout: float = 8.0) -> bool:
        return self.is_visible_accessibility(self.NAME_INPUT, timeout=timeout)

    def enter_form(self, name: str, email: str, password: str, dismiss: bool = True) -> None:
        self.type_into_accessibility(self.NAME_INPUT, name)
        self.type_into_accessibility(self.EMAIL_INPUT, email)
        self.type_into_accessibility(self.PASSWORD_INPUT, password)
        if dismiss:
            self.dismiss_keyboard()

    def is_submit_enabled(self) -> bool:
        btn = self.find_by_accessibility(self.SUBMIT_BTN)
        return str(btn.get_attribute("enabled")).lower() == "true"

    def submit(self) -> None:
        self.tap_accessibility(self.SUBMIT_BTN)

    def register(self, name: str, email: str, password: str) -> None:
        self.enter_form(name, email, password)
        self.submit()

    def toggle_password_visibility(self) -> None:
        self.tap_accessibility(self.TOGGLE_PW_BTN)

    def confirm_success_modal_to_login(self) -> None:
        self.tap_accessibility(self.SUCCESS_SIGNIN_BTN, timeout=8.0)

    def go_to_login(self) -> None:
        try:
            self.tap_accessibility(self.SIGNIN_LINK, timeout=3.0)
        except Exception:
            self.scroll_down()
            self.tap_accessibility(self.SIGNIN_LINK, timeout=5.0)

    def error_text(self, timeout: float = 5.0) -> str:
        banner = self.wait_for(AppiumBy.ACCESSIBILITY_ID, self.ERROR_BANNER, timeout=timeout)
        text_els = banner.find_elements(AppiumBy.CLASS_NAME, "android.widget.TextView")
        joined = " ".join(el.text for el in text_els if el.text).strip()
        return joined or (banner.text or "").strip()

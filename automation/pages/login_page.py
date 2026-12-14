"""Page Object for PCOSense LoginScreen."""

from __future__ import annotations

from appium.webdriver.common.appiumby import AppiumBy

from automation.pages.base_page import BasePage


class LoginPage(BasePage):
    EMAIL_INPUT = "login-email-input"
    PASSWORD_INPUT = "login-password-input"
    TOGGLE_PW_BTN = "login-toggle-password"
    REMEMBER_ME_BTN = "login-remember-me"
    FORGOT_PW_BTN = "login-forgot-password"
    SUBMIT_BTN = "login-submit-button"
    CREATE_ACCOUNT_LINK = "login-create-account-link"
    ERROR_BANNER = "login-error-banner"

    def is_loaded(self, timeout: float = 10.0) -> bool:
        return self.is_visible_accessibility(self.EMAIL_INPUT, timeout=timeout)

    def enter_credentials(self, email: str, password: str, dismiss: bool = True) -> None:
        self.type_into_accessibility(self.EMAIL_INPUT, email)
        self.type_into_accessibility(self.PASSWORD_INPUT, password)
        if dismiss:
            self.dismiss_keyboard()

    def is_submit_enabled(self) -> bool:
        btn = self.find_by_accessibility(self.SUBMIT_BTN)
        enabled_attr = str(btn.get_attribute("enabled")).lower()
        return enabled_attr == "true"

    def submit(self) -> None:
        self.tap_accessibility(self.SUBMIT_BTN)

    def login(self, email: str, password: str) -> None:
        self.enter_credentials(email, password)
        self.submit()

    def toggle_password_visibility(self) -> None:
        self.tap_accessibility(self.TOGGLE_PW_BTN)

    def is_password_masked(self) -> bool:
        pw = self.find_by_accessibility(self.PASSWORD_INPUT)
        return str(pw.get_attribute("password")).lower() == "true"

    def toggle_remember_me(self) -> None:
        self.tap_accessibility(self.REMEMBER_ME_BTN)

    def tap_forgot_password(self) -> None:
        self.tap_accessibility(self.FORGOT_PW_BTN)

    def go_to_signup(self) -> None:
        try:
            self.tap_accessibility(self.CREATE_ACCOUNT_LINK, timeout=3.0)
        except Exception:
            self.scroll_down()
            self.tap_accessibility(self.CREATE_ACCOUNT_LINK, timeout=5.0)

    def error_text(self, timeout: float = 5.0) -> str:
        banner = self.wait_for(AppiumBy.ACCESSIBILITY_ID, self.ERROR_BANNER, timeout=timeout)
        text_els = banner.find_elements(AppiumBy.CLASS_NAME, "android.widget.TextView")
        joined = " ".join(el.text for el in text_els if el.text).strip()
        return joined or (banner.text or "").strip()

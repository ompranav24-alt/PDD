"""Base Page Object with explicit waits, scrolling, accessibility checks, and screenshot helpers."""

from __future__ import annotations

import time
from typing import Any

from appium.webdriver.common.appiumby import AppiumBy
from selenium.common.exceptions import NoSuchElementException, TimeoutException
from selenium.webdriver.support import expected_conditions as EC
from selenium.webdriver.support.ui import WebDriverWait

from automation.utils.retry import retry_on_exception


class BasePage:
    """Shared mobile interaction primitives for all PCOSense screens."""

    def __init__(self, driver: Any, timeout: float = 12.0) -> None:
        self.driver = driver
        self.timeout = timeout

    def wait_for(self, by: str, locator: str, timeout: float | None = None) -> Any:
        wait_sec = self.timeout if timeout is None else timeout
        return WebDriverWait(self.driver, wait_sec).until(
            EC.presence_of_element_located((by, locator))
        )

    def wait_visible(self, by: str, locator: str, timeout: float | None = None) -> Any:
        wait_sec = self.timeout if timeout is None else timeout
        return WebDriverWait(self.driver, wait_sec).until(
            EC.visibility_of_element_located((by, locator))
        )

    def find_by_accessibility(self, label: str, timeout: float | None = None) -> Any:
        return self.wait_for(AppiumBy.ACCESSIBILITY_ID, label, timeout=timeout)

    def find_by_text(self, text: str, exact: bool = False, timeout: float | None = None) -> Any:
        if exact:
            expr = f'new UiSelector().text("{text}")'
        else:
            expr = f'new UiSelector().textContains("{text}")'
        return self.wait_for(AppiumBy.ANDROID_UIAUTOMATOR, expr, timeout=timeout)

    def is_visible_text(self, text: str, timeout: float = 2.0) -> bool:
        try:
            self.find_by_text(text, exact=False, timeout=timeout)
            return True
        except (TimeoutException, NoSuchElementException):
            return False

    def is_visible_accessibility(self, label: str, timeout: float = 2.0) -> bool:
        try:
            self.find_by_accessibility(label, timeout=timeout)
            return True
        except (TimeoutException, NoSuchElementException):
            return False

    @retry_on_exception(max_attempts=2, delay_sec=0.3)
    def tap_accessibility(self, label: str, timeout: float | None = None) -> None:
        el = self.find_by_accessibility(label, timeout=timeout)
        el.click()

    @retry_on_exception(max_attempts=2, delay_sec=0.3)
    def tap_text(self, text: str, exact: bool = False, timeout: float | None = None) -> None:
        el = self.find_by_text(text, exact=exact, timeout=timeout)
        el.click()

    def type_into_accessibility(self, label: str, value: str, clear_first: bool = True) -> Any:
        el = self.find_by_accessibility(label)
        if clear_first:
            el.clear()
        if value != "":
            el.send_keys(value)
        return el

    def scroll_down(self) -> None:
        size = self.driver.get_window_size()
        start_x = int(size["width"] * 0.5)
        start_y = int(size["height"] * 0.78)
        end_y = int(size["height"] * 0.25)
        self.driver.swipe(start_x, start_y, start_x, end_y, 350)

    def scroll_up(self) -> None:
        size = self.driver.get_window_size()
        start_x = int(size["width"] * 0.5)
        start_y = int(size["height"] * 0.28)
        end_y = int(size["height"] * 0.78)
        self.driver.swipe(start_x, start_y, start_x, end_y, 350)

    def dismiss_keyboard(self) -> None:
        try:
            self.driver.hide_keyboard()
        except Exception:
            pass

    def window_size(self) -> dict[str, int]:
        return self.driver.get_window_size()

    def pause(self, seconds: float = 0.25) -> None:
        time.sleep(seconds)

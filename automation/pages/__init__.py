"""Page Object Model package."""
from automation.pages.base_page import BasePage
from automation.pages.login_page import LoginPage
from automation.pages.signup_page import SignupPage
from automation.pages.app_pages import (
    AnalyzePage,
    ChatModalPage,
    HomePage,
    ProfilePage,
    ReportPage,
    TabBarPage,
    WellnessPage,
)

__all__ = [
    "BasePage",
    "LoginPage",
    "SignupPage",
    "TabBarPage",
    "HomePage",
    "AnalyzePage",
    "ReportPage",
    "ChatModalPage",
    "WellnessPage",
    "ProfilePage",
]

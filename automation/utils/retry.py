"""Retry helper and flaky-operation decorator for mobile UI synchronization."""

from __future__ import annotations

import functools
import time
from typing import Callable, TypeVar

T = TypeVar("T")


def retry_on_exception(
    max_attempts: int = 3,
    delay_sec: float = 0.5,
    exceptions: tuple[type[BaseException], ...] = (Exception,),
) -> Callable[[Callable[..., T]], Callable[..., T]]:
    """Retry transient UI/WebDriver actions with fixed backoff."""

    def decorator(func: Callable[..., T]) -> Callable[..., T]:
        @functools.wraps(func)
        def wrapper(*args, **kwargs) -> T:
            last_exc: BaseException | None = None
            for attempt in range(1, max_attempts + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions as exc:
                    last_exc = exc
                    if attempt < max_attempts:
                        time.sleep(delay_sec)
            assert last_exc is not None
            raise last_exc

        return wrapper

    return decorator

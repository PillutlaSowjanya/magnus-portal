import time
from collections import defaultdict, deque
from threading import Lock

from fastapi import Depends, Request

from app.core.config import Settings, get_settings
from app.core.exceptions import TooManyRequestsError


class SlidingWindowRateLimiter:
    """Thread-safe in-memory sliding window limiter (swap for Redis in multi-node prod)."""

    def __init__(self) -> None:
        self._hits: dict[str, deque[float]] = defaultdict(deque)
        self._lock = Lock()

    def check(self, key: str, *, max_requests: int, window_seconds: int = 60) -> None:
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._hits[key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= max_requests:
                raise TooManyRequestsError(
                    "Too many requests. Please wait a moment and try again."
                )
            bucket.append(now)

    def reset(self) -> None:
        with self._lock:
            self._hits.clear()


rate_limiter = SlidingWindowRateLimiter()


def limit_auth_requests(
    request: Request,
    settings: Settings = Depends(get_settings),
) -> None:
    if not settings.rate_limit_enabled:
        return
    client_ip = request.client.host if request.client else "unknown"
    key = f"auth:{client_ip}:{request.url.path}"
    rate_limiter.check(key, max_requests=settings.rate_limit_auth_per_minute, window_seconds=60)

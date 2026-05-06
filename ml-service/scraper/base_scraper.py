"""
Base Scraper — Abstract interface all portal scrapers must implement.
"""
import logging
import random
import time
from abc import ABC, abstractmethod
from typing import List, Dict, Optional

logger = logging.getLogger(__name__)

USER_AGENTS = [
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/123.0.0.0 Safari/537.36",
    "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:124.0) Gecko/20100101 Firefox/124.0",
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_4_1) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4.1 Safari/605.1.15",
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36 Edg/124.0.0.0",
]


def get_headers() -> Dict[str, str]:
    """Return randomized headers to reduce bot detection."""
    return {
        "User-Agent": random.choice(USER_AGENTS),
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8",
        "Accept-Language": "en-US,en;q=0.9",
        "Accept-Encoding": "gzip, deflate, br",
        "Connection": "keep-alive",
        "Upgrade-Insecure-Requests": "1",
        "Cache-Control": "max-age=0",
    }


def normalize_job(
    title: str,
    company: str,
    location: str,
    url: str,
    source: str,
    description: str = "",
    salary_display: str = "Not Disclosed",
    salary_min: Optional[float] = None,
    salary_max: Optional[float] = None,
    job_type: str = "full-time",
    posted_at: Optional[str] = None,
    skills: Optional[List[str]] = None,
    experience_required: int = 0,
) -> Dict:
    """Return a standardized job dict used by all scrapers."""
    return {
        "title": (title or "").strip(),
        "company": (company or "").strip(),
        "location": (location or "India").strip(),
        "url": (url or "").strip(),
        "source": source,
        "description": (description or "")[:1200].strip(),
        "salary": {
            "min": salary_min,
            "max": salary_max,
            "currency": "INR",
            "display": salary_display,
        },
        "jobType": job_type,
        "postedAt": posted_at,
        "skills": skills or [],
        "experienceRequired": experience_required,
        "isActive": True,
    }


class BaseScraper(ABC):
    """Abstract base scraper. Each portal subclasses this."""

    name: str = "base"
    polite_delay: float = 1.0  # seconds between requests

    def _sleep(self):
        time.sleep(self.polite_delay + random.uniform(0.2, 0.8))

    @abstractmethod
    def scrape(self, keywords: List[str], location: str = "india", max_results: int = 15) -> List[Dict]:
        """
        Scrape jobs matching the given keywords.
        Must return a list of normalized job dicts (use normalize_job()).
        Must NOT raise — catch all exceptions internally and return [].
        """
        ...

"""
LinkedIn Jobs Scraper
Scrapes LinkedIn's public job search using the full query list from the orchestrator.
Iterates through all queries, deduplicates by URL, returns up to max_results jobs.
"""
import logging
import re
from datetime import datetime, timezone, timedelta
from typing import List, Dict
from urllib.parse import quote_plus

import requests
from bs4 import BeautifulSoup

from .base_scraper import BaseScraper, get_headers, normalize_job

logger = logging.getLogger(__name__)

LINKEDIN_SEARCH = "https://www.linkedin.com/jobs/search"


def _parse_linkedin_age(age_str: str) -> str:
    now = datetime.now(timezone.utc)
    s = (age_str or "").lower().strip()
    try:
        if any(x in s for x in ("second", "minute", "hour", "just now")):
            return now.isoformat()
        if "day" in s:
            n = int(re.search(r"\d+", s).group()) if re.search(r"\d+", s) else 1
            return (now - timedelta(days=n)).isoformat()
        if "week" in s:
            n = int(re.search(r"\d+", s).group()) if re.search(r"\d+", s) else 1
            return (now - timedelta(weeks=n)).isoformat()
        if "month" in s:
            n = int(re.search(r"\d+", s).group()) if re.search(r"\d+", s) else 1
            return (now - timedelta(days=n * 30)).isoformat()
    except Exception:
        pass
    return now.isoformat()


class LinkedInScraper(BaseScraper):
    name = "linkedin"
    polite_delay = 1.2

    def scrape(self, keywords: List[str], location: str = "India", max_results: int = 20) -> List[Dict]:
        jobs = []
        seen_urls: set = set()

        # Iterate through ALL queries — stop early only when max_results hit
        for keyword in keywords:
            if len(jobs) >= max_results:
                break
            try:
                query = quote_plus(keyword)
                loc   = quote_plus(location)
                # f_TPR=r604800 = last 7 days, sortBy=DD = date descending
                url = f"{LINKEDIN_SEARCH}?keywords={query}&location={loc}&f_TPR=r604800&sortBy=DD"

                resp = requests.get(url, headers=get_headers(), timeout=15)
                if resp.status_code == 429:
                    logger.warning("[LinkedIn] Rate limited — stopping early")
                    break
                if resp.status_code != 200:
                    logger.debug(f"[LinkedIn] HTTP {resp.status_code} for '{keyword}'")
                    self._sleep()
                    continue

                soup = BeautifulSoup(resp.text, "lxml")

                # LinkedIn renders job cards in multiple possible containers
                job_cards = (
                    soup.find_all("div", {"class": re.compile(r"base-card", re.I)})
                    or soup.find_all("li", class_=lambda c: c and "result-card" in c)
                    or soup.find_all("div", {"class": re.compile(r"job-card-container", re.I)})
                )

                for card in job_cards:
                    if len(jobs) >= max_results:
                        break
                    try:
                        title_el   = card.find(["h3", "span"], {"class": re.compile(r"title|job-title", re.I)})
                        company_el = card.find(["h4", "a", "span"], {"class": re.compile(r"company|subtitle", re.I)})
                        loc_el     = card.find(["span", "div"], {"class": re.compile(r"location|metadata-item", re.I)})
                        link_el    = card.find("a", href=re.compile(r"linkedin\.com/jobs/view/", re.I))
                        time_el    = card.find(["time", "span"], {"class": re.compile(r"time|date|ago|listed", re.I)})

                        title   = title_el.get_text(strip=True)   if title_el   else ""
                        company = company_el.get_text(strip=True) if company_el else ""
                        loc_txt = loc_el.get_text(strip=True)     if loc_el     else location
                        age_txt = time_el.get_text(strip=True)    if time_el    else ""

                        job_url = ""
                        if link_el:
                            job_url = link_el["href"].split("?")[0]

                        if not title or not company or not job_url:
                            continue
                        if job_url in seen_urls:
                            continue

                        seen_urls.add(job_url)
                        jobs.append(normalize_job(
                            title=title,
                            company=company,
                            location=loc_txt or location,
                            url=job_url,
                            source="linkedin",
                            posted_at=_parse_linkedin_age(age_txt),
                        ))
                    except Exception as e:
                        logger.debug(f"[LinkedIn] Card parse error: {e}")
                        continue

                self._sleep()

            except Exception as e:
                logger.warning(f"[LinkedIn] Failed for '{keyword}': {e}")
                continue

        logger.info(f"[LinkedIn] {len(jobs)} jobs from {len(keywords)} queries")
        return jobs

"""
Indeed India Scraper
Iterates through the full query list from the orchestrator.
Searches in.indeed.com for real job listings.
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

INDEED_BASE = "https://in.indeed.com"


def _parse_indeed_age(age_str: str) -> str:
    now = datetime.now(timezone.utc)
    s = (age_str or "").lower().strip()
    try:
        if any(x in s for x in ("just posted", "today", "active")):
            return now.isoformat()
        if "hour" in s:
            n = int(re.search(r"\d+", s).group()) if re.search(r"\d+", s) else 1
            return (now - timedelta(hours=n)).isoformat()
        if "day" in s:
            n = int(re.search(r"\d+", s).group()) if re.search(r"\d+", s) else 1
            return (now - timedelta(days=n)).isoformat()
        if "30+" in s or "month" in s:
            return (now - timedelta(days=30)).isoformat()
    except Exception:
        pass
    return now.isoformat()


class IndeedScraper(BaseScraper):
    name = "indeed"
    polite_delay = 1.5

    def scrape(self, keywords: List[str], location: str = "India", max_results: int = 20) -> List[Dict]:
        jobs: List[Dict] = []
        seen_urls: set = set()

        for keyword in keywords:
            if len(jobs) >= max_results:
                break
            try:
                query = quote_plus(keyword)
                loc   = quote_plus(location)
                # fromage=14 = last 14 days
                url = f"{INDEED_BASE}/jobs?q={query}&l={loc}&sort=date&fromage=14"

                headers = get_headers()
                headers["Referer"] = INDEED_BASE + "/"

                resp = requests.get(url, headers=headers, timeout=20)
                if resp.status_code == 429:
                    logger.warning("[Indeed] Rate limited — stopping early")
                    break
                if resp.status_code != 200:
                    logger.debug(f"[Indeed] HTTP {resp.status_code} for '{keyword}'")
                    self._sleep()
                    continue

                soup = BeautifulSoup(resp.text, "lxml")

                # Indeed card selectors (changes frequently)
                cards = (
                    soup.find_all("div", {"class": re.compile(r"job_seen_beacon|tapItem|resultContent", re.I)})
                    or soup.find_all("td", {"class": re.compile(r"resultContent", re.I)})
                    or soup.find_all("div", attrs={"data-jk": True})
                )

                for card in cards:
                    if len(jobs) >= max_results:
                        break
                    try:
                        # Title
                        title_el = (
                            card.find(["h2", "span"], {"class": re.compile(r"jobTitle|title", re.I)})
                            or card.find("a", {"data-jk": True})
                        )
                        # Company
                        company_el = card.find(["span", "a"], {"class": re.compile(r"companyName|company", re.I)})
                        # Location
                        loc_el = card.find(["div", "span"], {"class": re.compile(r"companyLocation|location", re.I)})
                        # Date
                        date_el = card.find(["span", "div"], {"class": re.compile(r"date|postDate|posted", re.I)})
                        # Salary
                        sal_el = card.find(["div", "span"], {"class": re.compile(r"salary|salaryText", re.I)})

                        title = ""
                        if title_el:
                            inner = title_el.find("span", attrs={"aria-hidden": "true"}) or title_el.find("span") or title_el
                            title = inner.get_text(strip=True)

                        company = company_el.get_text(strip=True) if company_el else ""
                        loc_txt = loc_el.get_text(strip=True)     if loc_el     else location
                        age_txt = date_el.get_text(strip=True)    if date_el    else ""
                        sal_txt = sal_el.get_text(strip=True)     if sal_el     else "Not Disclosed"

                        # URL — try multiple approaches
                        job_url = ""
                        link = (
                            card.find("a", href=re.compile(r"/rc/clk|/pagead/clk|/viewjob", re.I))
                            or card.find("a", {"data-jk": True})
                        )
                        if link:
                            href = link.get("href", "")
                            job_url = (INDEED_BASE + href) if href.startswith("/") else href
                        if not job_url:
                            jk = card.get("data-jk") or (title_el.get("data-jk") if title_el else None)
                            if jk:
                                job_url = f"{INDEED_BASE}/viewjob?jk={jk}"

                        if not title or not company or not job_url:
                            continue
                        # Normalize: strip tracking params but keep core URL
                        clean_url = re.sub(r"[?&](from|tk|atk|vjs)=[^&]*", "", job_url)
                        if clean_url in seen_urls:
                            continue

                        seen_urls.add(clean_url)
                        jobs.append(normalize_job(
                            title=title, company=company,
                            location=loc_txt, url=clean_url,
                            source="indeed", salary_display=sal_txt,
                            posted_at=_parse_indeed_age(age_txt),
                        ))
                    except Exception as e:
                        logger.debug(f"[Indeed] Card error: {e}")
                        continue

                self._sleep()

            except Exception as e:
                logger.warning(f"[Indeed] Failed for '{keyword}': {e}")
                continue

        logger.info(f"[Indeed] {len(jobs)} jobs from {len(keywords)} queries")
        return jobs

"""
Internshala Scraper
Iterates through the full query list for jobs (great for freshers/juniors).
"""
import logging
import re
from datetime import datetime, timezone, timedelta
from typing import List, Dict

import requests
from bs4 import BeautifulSoup

from .base_scraper import BaseScraper, get_headers, normalize_job

logger = logging.getLogger(__name__)

INTERNSHALA_BASE = "https://internshala.com"


def _parse_internshala_age(age_str: str) -> str:
    now = datetime.now(timezone.utc)
    s = (age_str or "").lower().strip()
    try:
        if any(x in s for x in ("today", "hour", "just")):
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


class InternShalaScraper(BaseScraper):
    name = "internshala"
    polite_delay = 1.2

    def scrape(self, keywords: List[str], location: str = "india", max_results: int = 20) -> List[Dict]:
        jobs: List[Dict] = []
        seen_urls: set = set()

        for keyword in keywords:
            if len(jobs) >= max_results:
                break
            try:
                kw_slug = re.sub(r"[^a-z0-9]+", "-", keyword.lower()).strip("-")
                url = f"{INTERNSHALA_BASE}/jobs/{kw_slug}-jobs/"

                headers = get_headers()
                headers["Referer"] = INTERNSHALA_BASE + "/"

                resp = requests.get(url, headers=headers, timeout=20)
                if resp.status_code == 429:
                    logger.warning("[Internshala] Rate limited — stopping early")
                    break
                if resp.status_code != 200:
                    logger.debug(f"[Internshala] HTTP {resp.status_code} for '{keyword}'")
                    self._sleep()
                    continue

                soup = BeautifulSoup(resp.text, "lxml")

                cards = (
                    soup.find_all("div", {"class": re.compile(r"individual_internship|job-container", re.I)})
                    or soup.find_all("div", attrs={"data-internship_id": True})
                    or soup.find_all("div", {"class": re.compile(r"internship_meta|job_meta", re.I)})
                )

                for card in cards:
                    if len(jobs) >= max_results:
                        break
                    try:
                        title_el   = card.find(["a", "h3", "div"], {"class": re.compile(r"job-title|profile|title", re.I)})
                        company_el = card.find(["a", "p", "div", "span"], {"class": re.compile(r"company-name|company_name|employer", re.I)})
                        loc_els    = card.find_all(["p", "span", "div"], {"class": re.compile(r"location|city|location_link", re.I)})
                        sal_el     = card.find(["span", "div"], {"class": re.compile(r"stipend|salary|ctc", re.I)})
                        date_el    = card.find(["p", "span", "div"], {"class": re.compile(r"status|posted|apply-by|date", re.I)})

                        title   = title_el.get_text(strip=True)   if title_el   else ""
                        company = company_el.get_text(strip=True) if company_el else ""
                        loc_txt = " / ".join(el.get_text(strip=True) for el in loc_els[:2]) if loc_els else "India"
                        sal_txt = sal_el.get_text(strip=True)     if sal_el     else "Not Disclosed"
                        age_txt = date_el.get_text(strip=True)    if date_el    else ""

                        # URL
                        job_url = ""
                        link = card.find("a", href=re.compile(r"/jobs/detail/|/internships/detail/"))
                        if link:
                            href = link.get("href", "")
                            job_url = (INTERNSHALA_BASE + href) if href.startswith("/") else href
                        elif title_el and title_el.name == "a":
                            href = title_el.get("href", "")
                            job_url = (INTERNSHALA_BASE + href) if href.startswith("/") else href

                        if not title or not company or not job_url:
                            continue
                        if job_url in seen_urls:
                            continue

                        seen_urls.add(job_url)
                        jobs.append(normalize_job(
                            title=title, company=company,
                            location=loc_txt, url=job_url,
                            source="internshala", salary_display=sal_txt,
                            job_type="internship" if "intern" in url else "full-time",
                            posted_at=_parse_internshala_age(age_txt),
                        ))
                    except Exception as e:
                        logger.debug(f"[Internshala] Card error: {e}")
                        continue

                self._sleep()

            except Exception as e:
                logger.warning(f"[Internshala] Failed for '{keyword}': {e}")
                continue

        logger.info(f"[Internshala] {len(jobs)} jobs from {len(keywords)} queries")
        return jobs

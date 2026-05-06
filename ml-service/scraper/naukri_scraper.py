"""
Naukri.com Scraper
Iterates through the full query list from the orchestrator.
Uses URL slug format + JSON-LD structured data fallback.
"""
import json
import logging
import re
from datetime import datetime, timezone, timedelta
from typing import List, Dict
from urllib.parse import quote_plus

import requests
from bs4 import BeautifulSoup

from .base_scraper import BaseScraper, get_headers, normalize_job

logger = logging.getLogger(__name__)

NAUKRI_BASE = "https://www.naukri.com"


def _parse_naukri_age(age_str: str) -> str:
    now = datetime.now(timezone.utc)
    s = (age_str or "").lower().strip()
    try:
        if any(x in s for x in ("few hour", "today", "just")):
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


def _extract_jsonld_jobs(soup, seen_urls: set, location: str) -> List[Dict]:
    """Extract jobs from JSON-LD structured data embedded in the page."""
    jobs = []
    for script in soup.find_all("script", {"type": "application/ld+json"}):
        try:
            raw = script.string
            if not raw:
                continue
            data = json.loads(raw)
            items = data if isinstance(data, list) else [data]
            for item in items:
                if item.get("@type") != "JobPosting":
                    continue
                title   = item.get("title", "").strip()
                company = (item.get("hiringOrganization") or {}).get("name", "").strip()
                loc     = (item.get("jobLocation") or {}).get("address", {}).get("addressLocality", location)
                url     = item.get("url", "").strip()
                desc    = item.get("description", "").strip()
                date    = item.get("datePosted", "")

                if title and company and url and url not in seen_urls:
                    seen_urls.add(url)
                    jobs.append(normalize_job(
                        title=title, company=company,
                        location=loc, url=url,
                        source="naukri", description=desc[:1000],
                        posted_at=date,
                    ))
        except Exception:
            continue
    return jobs


class NaukriScraper(BaseScraper):
    name = "naukri"
    polite_delay = 1.8

    def scrape(self, keywords: List[str], location: str = "india", max_results: int = 20) -> List[Dict]:
        jobs: List[Dict] = []
        seen_urls: set = set()

        for keyword in keywords:
            if len(jobs) >= max_results:
                break
            try:
                kw_slug  = re.sub(r"[^a-z0-9]+", "-", keyword.lower()).strip("-")
                loc_slug = re.sub(r"[^a-z0-9]+", "-", location.lower()).strip("-")
                url = f"{NAUKRI_BASE}/{kw_slug}-jobs-in-{loc_slug}"

                headers = get_headers()
                headers["Referer"] = NAUKRI_BASE + "/"

                resp = requests.get(url, headers=headers, timeout=20)
                if resp.status_code == 429:
                    logger.warning("[Naukri] Rate limited — stopping early")
                    break
                if resp.status_code != 200:
                    logger.debug(f"[Naukri] HTTP {resp.status_code} for '{keyword}'")
                    self._sleep()
                    continue

                soup = BeautifulSoup(resp.text, "lxml")

                # Try JSON-LD first (cleanest data)
                ld_jobs = _extract_jsonld_jobs(soup, seen_urls, location)
                jobs.extend(ld_jobs)

                # Fallback: article/div card selectors
                if not ld_jobs:
                    cards = (
                        soup.find_all("article", {"class": re.compile(r"jobTuple|job-card", re.I)})
                        or soup.find_all("div", {"class": re.compile(r"cust-job-tuple|job-tuple", re.I)})
                        or soup.find_all("div", {"class": re.compile(r"srp-jobtuple-wrapper", re.I)})
                    )

                    for card in cards:
                        if len(jobs) >= max_results:
                            break
                        try:
                            title_el   = card.find("a", {"class": re.compile(r"title|jobTitle", re.I)})
                            company_el = card.find(["a", "span"], {"class": re.compile(r"company|org", re.I)})
                            loc_el     = card.find(["span", "li"], {"class": re.compile(r"location|loc", re.I)})
                            sal_el     = card.find(["span", "li"], {"class": re.compile(r"salary|sal", re.I)})
                            date_el    = card.find(["span", "div"], {"class": re.compile(r"freshness|date|ago|posted", re.I)})

                            title   = title_el.get_text(strip=True)   if title_el   else ""
                            company = company_el.get_text(strip=True) if company_el else ""
                            loc_txt = loc_el.get_text(strip=True)     if loc_el     else location
                            sal_txt = sal_el.get_text(strip=True)     if sal_el     else "Not Disclosed"
                            age_txt = date_el.get_text(strip=True)    if date_el    else ""

                            job_url = ""
                            if title_el and title_el.get("href"):
                                job_url = title_el["href"]

                            if not title or not company or not job_url:
                                continue
                            if job_url in seen_urls:
                                continue

                            seen_urls.add(job_url)
                            jobs.append(normalize_job(
                                title=title, company=company,
                                location=loc_txt, url=job_url,
                                source="naukri", salary_display=sal_txt,
                                posted_at=_parse_naukri_age(age_txt),
                            ))
                        except Exception as e:
                            logger.debug(f"[Naukri] Card error: {e}")
                            continue

                self._sleep()

            except Exception as e:
                logger.warning(f"[Naukri] Failed for '{keyword}': {e}")
                continue

        logger.info(f"[Naukri] {len(jobs)} jobs from {len(keywords)} queries")
        return jobs

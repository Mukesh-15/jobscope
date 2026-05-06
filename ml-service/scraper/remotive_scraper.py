"""
Remotive Scraper
Uses Remotive's free public JSON API — no scraping, very reliable.
Iterates through all queries to maximize coverage.
API: https://remotive.com/api/remote-jobs?search=python&limit=20
"""
import logging
from datetime import datetime, timezone
from typing import List, Dict

import requests

from .base_scraper import BaseScraper, get_headers, normalize_job

logger = logging.getLogger(__name__)

REMOTIVE_API = "https://remotive.com/api/remote-jobs"

JOBTYPE_MAP = {
    "full_time":  "full-time",
    "part_time":  "part-time",
    "contract":   "contract",
    "freelance":  "freelance",
    "internship": "internship",
    "other":      "full-time",
}


class RemotiveScraper(BaseScraper):
    name = "remotive"
    polite_delay = 0.3  # API — minimal delay

    def scrape(self, keywords: List[str], location: str = "india", max_results: int = 20) -> List[Dict]:
        jobs: List[Dict] = []
        seen_urls: set = set()

        for keyword in keywords:
            if len(jobs) >= max_results:
                break
            try:
                resp = requests.get(
                    REMOTIVE_API,
                    params={"search": keyword, "limit": 20},
                    headers=get_headers(),
                    timeout=15,
                )
                if resp.status_code != 200:
                    logger.debug(f"[Remotive] HTTP {resp.status_code} for '{keyword}'")
                    continue

                data  = resp.json()
                items = data.get("jobs", [])

                for item in items:
                    if len(jobs) >= max_results:
                        break
                    try:
                        title    = (item.get("title") or "").strip()
                        company  = (item.get("company_name") or "").strip()
                        job_url  = (item.get("url") or "").strip()
                        desc     = (item.get("description") or "").strip()
                        jt_raw   = item.get("job_type", "full_time")
                        job_type = JOBTYPE_MAP.get(jt_raw, "full-time")
                        loc_text = item.get("candidate_required_location", "Remote") or "Remote"
                        salary   = (item.get("salary") or "Not Disclosed").strip()
                        pub_date = item.get("publication_date", "")
                        tags     = item.get("tags") or []
                        skills   = [t.strip().lower() for t in tags if isinstance(t, str) and len(t) > 1]

                        posted_at = datetime.now(timezone.utc).isoformat()
                        if pub_date:
                            try:
                                posted_at = datetime.fromisoformat(
                                    pub_date.replace("Z", "+00:00")
                                ).isoformat()
                            except Exception:
                                pass

                        if not title or not company or not job_url:
                            continue
                        if job_url in seen_urls:
                            continue

                        seen_urls.add(job_url)
                        jobs.append(normalize_job(
                            title=title, company=company,
                            location=loc_text, url=job_url,
                            source="remotive", description=desc,
                            salary_display=salary if salary else "Not Disclosed",
                            job_type=job_type, posted_at=posted_at,
                            skills=skills,
                        ))
                    except Exception as e:
                        logger.debug(f"[Remotive] Item error: {e}")
                        continue

            except Exception as e:
                logger.warning(f"[Remotive] Failed for '{keyword}': {e}")
                continue

        logger.info(f"[Remotive] {len(jobs)} jobs from {len(keywords)} queries")
        return jobs

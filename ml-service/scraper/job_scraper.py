"""
JobScope Multi-Portal Scraper Orchestrator
==========================================
Builds SMART search queries from ALL resume skills + roles,
then runs all portal scrapers IN PARALLEL for maximum volume.

Strategy for 30-40 jobs per fetch:
  1. Build diverse queries: top skills individually + skill combos + role titles
  2. Run 5 portals concurrently (max_per_portal = 20)
  3. Deduplicate by URL across portals
  4. Target 60-100 raw jobs before ML ranking trims to top 30-40
"""

import logging
import time
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from typing import List, Dict, Optional, Set

from .linkedin_scraper import LinkedInScraper
from .naukri_scraper import NaukriScraper
from .indeed_scraper import IndeedScraper
from .internshala_scraper import InternShalaScraper
from .remotive_scraper import RemotiveScraper

logger = logging.getLogger(__name__)

# Instantiate scrapers once (stateless, safe to reuse)
SCRAPERS = [
    LinkedInScraper(),
    NaukriScraper(),
    IndeedScraper(),
    InternShalaScraper(),
    RemotiveScraper(),
]

# ── Query Builder ────────────────────────────────────────────────────────────

LEVEL_PREFIXES = {
    "fresher":  ["fresher", "entry level", "graduate"],
    "junior":   ["junior", "entry level"],
    "mid":      [""],
    "senior":   ["senior"],
    "lead":     ["lead", "principal", "staff"],
    "unknown":  [""],
}

# Technology groupings — combine related skills into power queries
TECH_GROUPS = {
    "frontend": ["react", "angular", "vue", "nextjs", "svelte", "typescript", "javascript"],
    "backend":  ["python", "node", "java", "golang", "django", "fastapi", "spring"],
    "mobile":   ["flutter", "react native", "android", "ios", "kotlin", "swift"],
    "data":     ["data science", "machine learning", "pandas", "tensorflow", "pytorch", "scikit-learn"],
    "devops":   ["devops", "docker", "kubernetes", "aws", "terraform", "ci/cd"],
    "database": ["sql", "mongodb", "postgresql", "mysql", "redis"],
    "fullstack": ["full stack", "fullstack", "mern", "mean", "lamp"],
}

# Common role title templates built from skill combos
ROLE_TEMPLATES = [
    "{skill} developer",
    "{skill} engineer",
    "software developer {skill}",
]


def _build_search_queries(
    skills: List[str],
    roles: List[str],
    level: str,
) -> List[str]:
    """
    Build a rich, diverse set of search queries from resume data.
    Covers:
      - Top skills individually
      - Skill pairs (most important combos)
      - Role titles from resume
      - Tech group combos (e.g. "React Node developer")
      - Level-prefixed queries for top skills
    """
    queries: List[str] = []
    skills_lower = [s.lower() for s in skills]
    prefixes = LEVEL_PREFIXES.get(level, [""])

    # ── 1. Top skills individually ─────────────────────────────────────────
    for skill in skills[:8]:
        for prefix in prefixes[:1]:
            q = f"{prefix} {skill}".strip() if prefix else skill
            queries.append(q)

    # ── 2. Top skill PAIRS (most powerful queries) ─────────────────────────
    for i in range(min(4, len(skills))):
        for j in range(i + 1, min(5, len(skills))):
            combo = f"{skills[i]} {skills[j]}"
            queries.append(combo)
            # With level prefix
            for prefix in prefixes[:1]:
                if prefix:
                    queries.append(f"{prefix} {combo}")

    # ── 3. Role titles from resume ─────────────────────────────────────────
    for role in roles[:4]:
        queries.append(role)
        for prefix in prefixes[:1]:
            if prefix:
                queries.append(f"{prefix} {role}")

    # ── 4. Tech group detection → combined role queries ───────────────────
    detected_groups = set()
    for group_name, group_skills in TECH_GROUPS.items():
        matches = [s for s in skills_lower if any(g in s for g in group_skills)]
        if len(matches) >= 2:
            detected_groups.add(group_name)
            # Build a combined query from matched skills
            combined = " ".join(matches[:2])
            queries.append(f"{combined} developer")

    # ── 5. Role templates for top 3 skills ────────────────────────────────
    for skill in skills[:3]:
        for template in ROLE_TEMPLATES:
            q = template.format(skill=skill)
            queries.append(q)

    # Deduplicate, lowercase, strip; filter out too-short queries
    seen: Set[str] = set()
    final = []
    for q in queries:
        q_clean = re.sub(r'\s+', ' ', q.strip().lower())
        if len(q_clean) >= 3 and q_clean not in seen:
            seen.add(q_clean)
            final.append(q_clean)

    logger.info(f"[QueryBuilder] Built {len(final)} search queries from {len(skills)} skills")
    return final[:20]  # Cap at 20 diverse queries


def _run_scraper(scraper, queries: List[str], location: str, max_per_portal: int) -> Dict:
    """
    Run a single scraper with a full list of queries.
    The scraper handles iteration internally.
    Always returns a dict — never raises.
    """
    start = time.time()
    try:
        jobs = scraper.scrape(queries, location, max_per_portal)
        elapsed = round(time.time() - start, 2)
        logger.info(f"[{scraper.name}] {len(jobs)} jobs in {elapsed}s")
        return {
            "portal": scraper.name,
            "jobs": jobs,
            "count": len(jobs),
            "status": "ok",
            "elapsed": elapsed,
        }
    except Exception as e:
        elapsed = round(time.time() - start, 2)
        logger.warning(f"[{scraper.name}] Failed in {elapsed}s: {e}")
        return {
            "portal": scraper.name,
            "jobs": [],
            "count": 0,
            "status": "error",
            "error": str(e),
            "elapsed": elapsed,
        }


def fetch_jobs_live(
    keywords: List[str],
    experience_level: str = "unknown",
    location: str = "india",
    max_per_portal: int = 20,
    roles: Optional[List[str]] = None,
) -> Dict:
    """
    Core function: build smart queries then scrape all portals in parallel.
    Target: 60-100 raw jobs so ML can trim to top 30-40.

    Returns:
      - jobs:          merged, deduplicated, sorted-by-recency list
      - portal_summary: per-portal counts/status
      - total:         unique job count
      - keywords_used: queries used
    """
    if not keywords:
        logger.warning("[Orchestrator] No keywords provided")
        return {"jobs": [], "portal_summary": {}, "total": 0, "keywords_used": []}

    # Build rich, diverse queries from full resume data
    queries = _build_search_queries(keywords, roles or [], experience_level)

    logger.info(
        f"[Orchestrator] Scraping {len(SCRAPERS)} portals | "
        f"{len(queries)} queries | level={experience_level} | "
        f"skills_count={len(keywords)}"
    )

    portal_summary = {}
    all_jobs: Dict[str, Dict] = {}  # url → job (dedup by URL)

    # Run all scrapers concurrently with the full query set
    with ThreadPoolExecutor(max_workers=len(SCRAPERS)) as executor:
        futures = {
            executor.submit(_run_scraper, scraper, queries, location, max_per_portal): scraper.name
            for scraper in SCRAPERS
        }
        for future in as_completed(futures):
            result = future.result()
            portal = result["portal"]
            portal_summary[portal] = {
                "count": result["count"],
                "status": result["status"],
                "elapsed": result["elapsed"],
            }
            for job in result["jobs"]:
                url = job.get("url", "").strip()
                if url and url not in all_jobs:
                    all_jobs[url] = job

    merged = list(all_jobs.values())

    # Sort: most recently posted first
    def sort_key(j):
        raw = j.get("postedAt")
        if not raw:
            return datetime.min.replace(tzinfo=timezone.utc)
        try:
            return datetime.fromisoformat(str(raw).replace("Z", "+00:00"))
        except Exception:
            return datetime.min.replace(tzinfo=timezone.utc)

    merged.sort(key=sort_key, reverse=True)

    logger.info(
        f"[Orchestrator] Done — {len(merged)} unique jobs | "
        f"portals={portal_summary}"
    )

    return {
        "jobs": merged,
        "portal_summary": portal_summary,
        "total": len(merged),
        "keywords_used": queries,
    }


# ── Legacy compatibility ──────────────────────────────────────────────────────

def run_full_scrape(skills: Optional[List[str]] = None) -> Dict:
    kw = skills or ["software developer", "python developer", "react developer"]
    result = fetch_jobs_live(kw, location="india")
    return {
        "total": result["total"],
        "portal_summary": result["portal_summary"],
        "keywords_used": result["keywords_used"],
        "source": "multi-portal",
    }


def fetch_personalized_jobs(
    skills: List[str],
    experience_level: str = "unknown",
    experience_years: int = 0,
    location: str = "india",
) -> int:
    result = fetch_jobs_live(skills, experience_level, location)
    return result["total"]

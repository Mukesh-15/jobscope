"""
TF-IDF + Recency Recommendation Engine
========================================
Ranks live-scraped jobs for a specific user based on:
  1. Hard experience-band filtering (juniors see junior jobs only)
  2. TF-IDF cosine similarity on skills + description vs. resume
  3. Direct skill overlap bonus
  4. Recency bonus: recently posted jobs rank higher
  5. URL filter: only jobs with real application links are returned

v4 changes vs v3:
  - Accepts live_jobs list directly (no MongoDB read for job data)
  - Returns full job objects in results (not just job_id refs)
  - Jobs scraped live are ranked in-memory and returned to Express
"""

import logging
from datetime import datetime, timezone
from typing import List, Dict, Any, Tuple, Optional

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity

logger = logging.getLogger(__name__)


# ── Experience Band Definitions ───────────────────────────────────────────────
EXPERIENCE_BANDS: Dict[str, Tuple[int, int]] = {
    "fresher": (0, 1),
    "junior":  (0, 3),
    "mid":     (2, 6),
    "senior":  (4, 12),
    "lead":    (7, 20),
    "unknown": (0, 20),
}

BAND_STRETCH: Dict[str, int] = {
    "fresher": 1, "junior": 1, "mid": 2, "senior": 2, "lead": 2, "unknown": 0,
}

SENIORITY_KEYWORDS = {
    "intern":      0, "internship":  0, "trainee":     0,
    "entry":       0, "graduate":    0,
    "junior":      1, "jr":          1,
    "associate":   2,
    "mid":         3, "intermediate": 3,
    "senior":      5, "sr":          5,
    "lead":        7, "principal":   8,
    "staff":       8, "architect":   8,
    "manager":     6, "director":    10,
    "head of":     10, "vp":         12,
}


# ── Recency Bonus Tiers ───────────────────────────────────────────────────────
RECENCY_TIERS = [
    (1,   0.30),   # Posted today         → +0.30
    (3,   0.25),   # Posted within 3 days → +0.25
    (7,   0.20),   # Posted within 7 days → +0.20
    (14,  0.12),   # Posted within 14 days→ +0.12
    (30,  0.06),   # Posted within 30 days→ +0.06
    (999, 0.0),    # Older                → no bonus
]


def _recency_bonus(posted_at_str: Optional[str]) -> float:
    """Calculate recency score bonus from posting date ISO string."""
    if not posted_at_str:
        return 0.0
    try:
        posted_at = datetime.fromisoformat(str(posted_at_str).replace("Z", "+00:00"))
        if posted_at.tzinfo is None:
            posted_at = posted_at.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        age_days = (now - posted_at).days
        for threshold, bonus in RECENCY_TIERS:
            if age_days <= threshold:
                return bonus
    except Exception:
        pass
    return 0.0


# ── Experience helpers ────────────────────────────────────────────────────────

def _estimate_experience_from_title(title: str) -> int:
    title_lower = title.lower()
    for keyword, years in sorted(SENIORITY_KEYWORDS.items(), key=lambda x: -x[1]):
        if keyword in title_lower:
            return years
    return 2


def _effective_experience(job: Dict) -> int:
    explicit = job.get("experienceRequired", 0)
    if explicit and explicit > 0:
        return explicit
    return _estimate_experience_from_title(job.get("title", ""))


def _filter_by_experience(jobs: List[Dict], user_level: str, user_years: int) -> List[Dict]:
    band_min, band_max = EXPERIENCE_BANDS.get(user_level, (0, 20))
    stretch = BAND_STRETCH.get(user_level, 2)
    upper = band_max + stretch

    filtered = [j for j in jobs if band_min <= _effective_experience(j) <= upper]

    if not filtered:
        logger.warning(
            f"Experience filter ({user_level}, {band_min}–{upper}y) matched 0 jobs. Falling back to all jobs."
        )
        return jobs

    logger.info(f"Experience filter: {len(jobs)} → {len(filtered)} jobs (level={user_level}, band={band_min}–{upper}y)")
    return filtered


# ── TF-IDF document builders ──────────────────────────────────────────────────

def _job_to_document(job: Dict) -> str:
    title       = job.get("title", "")
    skills      = " ".join(job.get("skills", []))
    description = job.get("description", "")
    location    = job.get("location", "")
    return (
        f"{title} {title} {title} "
        f"{skills} {skills} {skills} "
        f"{description} {description} {description} "
        f"{location}"
    ).strip()


def _user_to_query(skills: List[str], experience: Dict) -> str:
    skills_str = " ".join(skills)
    roles_str  = " ".join(experience.get("roles", []))
    level      = experience.get("level", "")
    return (
        f"{skills_str} {skills_str} {skills_str} {skills_str} {skills_str} "
        f"{roles_str} {roles_str} {level}"
    ).strip()


def _skill_overlap_bonus(user_skills: List[str], job_skills: List[str]) -> float:
    if not user_skills or not job_skills:
        return 0.0
    user_set = set(s.lower() for s in user_skills)
    job_set  = set(s.lower() for s in job_skills)
    overlap  = len(user_set & job_set)
    ratio    = overlap / len(job_set)
    return round(min(ratio * 0.30, 0.30), 4)


def _description_skill_bonus(user_skills: List[str], description: str) -> float:
    if not user_skills or not description:
        return 0.0
    desc_lower   = description.lower()
    match_count  = sum(1 for s in user_skills if s.lower() in desc_lower)
    ratio        = match_count / len(user_skills)
    return round(min(ratio * 0.20, 0.20), 4)


# ── Main recommendation function ──────────────────────────────────────────────

def recommend_jobs(
    user_id: str,
    skills: List[str],
    experience: Dict,
    top_n: int = 30,
    live_jobs: Optional[List[Dict]] = None,
) -> List[Dict[str, Any]]:
    """
    Recommend top-N real jobs for a user using TF-IDF + recency scoring.

    Args:
        user_id:   User identifier (for logging)
        skills:    List of resume skills
        experience: { years, roles, level }
        top_n:     Max results to return
        live_jobs: List of freshly scraped job dicts (from orchestrator).
                   Each job must have: title, company, location, url, source,
                   description, skills, experienceRequired, postedAt, salary, jobType.

    Returns:
        List of scored job dicts (full job objects with score/rank added).
    """
    if not skills:
        logger.warning(f"No skills for user {user_id}. Cannot recommend.")
        return []

    jobs = live_jobs or []

    # Only keep jobs with a real URL
    jobs = [j for j in jobs if j.get("url", "").strip()]

    if not jobs:
        logger.warning(f"No jobs with URLs available for user {user_id}.")
        return []

    logger.info(f"Ranking {len(jobs)} live jobs for user {user_id}.")

    user_level = experience.get("level", "unknown")
    user_years = experience.get("years", 0)

    # ── Step 1: Hard experience-band filter ──────────────────────────────────
    filtered_jobs = _filter_by_experience(jobs, user_level, user_years)

    # ── Step 2: TF-IDF cosine similarity ─────────────────────────────────────
    user_query = _user_to_query(skills, experience)
    corpus     = [user_query] + [_job_to_document(j) for j in filtered_jobs]

    try:
        vectorizer = TfidfVectorizer(
            ngram_range=(1, 2),
            min_df=1,
            max_df=0.95,
            sublinear_tf=True,
            stop_words="english",
        )
        tfidf_matrix = vectorizer.fit_transform(corpus)
    except ValueError as e:
        logger.error(f"TF-IDF vectorization failed: {e}")
        return filtered_jobs[:top_n]  # Return unranked as fallback

    user_vector  = tfidf_matrix[0]
    job_vectors  = tfidf_matrix[1:]
    similarities = cosine_similarity(user_vector, job_vectors).flatten()

    # ── Step 3: Compute final scores ─────────────────────────────────────────
    scored = []
    for i, (job, sim) in enumerate(zip(filtered_jobs, similarities)):
        job_skills  = job.get("skills", [])
        job_desc    = job.get("description", "")
        posted_at   = job.get("postedAt")
        user_yrs    = user_years

        skill_bonus = _skill_overlap_bonus(skills, job_skills)
        desc_bonus  = _description_skill_bonus(skills, job_desc)

        job_exp = _effective_experience(job)
        exp_gap = max(0, job_exp - (user_yrs + 2))
        penalty = max(0.70, 1.0 - (exp_gap * 0.05))

        recency     = _recency_bonus(posted_at)
        base_score  = (sim + skill_bonus + desc_bonus) * penalty
        final_score = round(base_score + recency, 4)

        scored.append((i, final_score))

    # ── Step 4: Sort and return top-N full job objects ────────────────────────
    scored.sort(key=lambda x: x[1], reverse=True)
    top = scored[:top_n]

    results = []
    for rank, (idx, score) in enumerate(top, start=1):
        if score < 0.01:
            continue
        job = filtered_jobs[idx].copy()
        job["score"] = score
        job["rank"]  = rank
        results.append(job)

    logger.info(
        f"Recommendations for {user_id}: {len(results)} jobs "
        f"(level={user_level}, {user_years}yrs, {len(skills)} skills)"
    )
    return results

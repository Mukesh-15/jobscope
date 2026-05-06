"""
Resume NLP Extractor
Extracts skills, experience, and roles from raw resume text.

Dependencies: spacy (en_core_web_sm), re, skill_list
"""
import re
import logging
from typing import Dict, List, Any

# Import skill vocabulary
from nlp.skill_list import (
    ALL_SKILLS,
    TECHNICAL_SKILLS,
    SOFT_SKILLS,
    EXPERIENCE_KEYWORDS,
    JOB_TITLE_PATTERNS,
)

logger = logging.getLogger(__name__)


def extract_skills(text: str) -> Dict[str, List[str]]:
    """
    Match skills from the curated vocabulary against resume text.
    Returns separate lists for technical and soft skills.
    """
    text_lower = text.lower()
    technical = []
    soft = []

    for skill in TECHNICAL_SKILLS:
        # Use word boundary matching for short skills to avoid false positives
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, text_lower):
            technical.append(skill)

    for skill in SOFT_SKILLS:
        pattern = r'\b' + re.escape(skill) + r'\b'
        if re.search(pattern, text_lower):
            soft.append(skill)

    return {
        "technical": sorted(list(set(technical))),
        "soft": sorted(list(set(soft))),
        "all": sorted(list(set(technical + soft))),
    }


def extract_experience_years(text: str) -> int:
    """
    Extract years of experience from resume text using regex patterns.
    Returns the maximum years found (best estimate).
    """
    patterns = [
        r'(\d+)\+?\s*years?\s*(?:of\s+)?(?:relevant\s+)?(?:work\s+)?experience',
        r'(\d+)\+?\s*yrs?\s*(?:of\s+)?experience',
        r'experience\s*(?:of\s+)?(\d+)\+?\s*years?',
        r'(\d+)\+?\s*years?\s*(?:of\s+)?(?:industry|professional)',
    ]

    found_years = []
    for pattern in patterns:
        matches = re.findall(pattern, text, re.IGNORECASE)
        found_years.extend([int(m) for m in matches])

    if not found_years:
        return 0

    # Return the max (users often list total career experience)
    return max(found_years)


def extract_roles(text: str) -> List[str]:
    """
    Extract job titles/roles mentioned in the resume.
    """
    found_roles = []
    text_lower = text.lower()

    for pattern in JOB_TITLE_PATTERNS:
        if re.search(pattern, text_lower):
            # Capitalize nicely
            match = re.search(pattern, text_lower)
            if match:
                found_roles.append(match.group().title())

    return sorted(list(set(found_roles)))


def determine_level(years: int, text: str) -> str:
    """
    Determine experience level from years or keyword signals.
    """
    text_lower = text.lower()

    # Check for explicit level keywords in text
    for keyword, min_years in EXPERIENCE_KEYWORDS.items():
        if keyword in text_lower:
            if keyword in ("fresher", "entry level", "entry-level"):
                return "fresher"
            if keyword in ("junior", "associate"):
                return "junior"
            if keyword in ("senior", "sr."):
                return "senior"
            if keyword in ("lead", "principal", "staff", "architect"):
                return "lead"

    # Fall back to year-based classification
    if years == 0:
        return "fresher"
    elif years <= 2:
        return "junior"
    elif years <= 5:
        return "mid"
    elif years <= 8:
        return "senior"
    else:
        return "lead"


def extract_resume_data(text: str) -> Dict[str, Any]:
    """
    Main extraction function. Processes raw resume text and returns
    structured skills + experience data.

    Args:
        text: Raw text content of the resume

    Returns:
        {
          "skills": [...],         # all skills (technical + soft)
          "experience": {
            "years": int,
            "roles": [...],
            "level": str
          }
        }
    """
    if not text or len(text.strip()) < 20:
        logger.warning("Resume text too short or empty.")
        return {
            "skills": [],
            "experience": {"years": 0, "roles": [], "level": "unknown"},
        }

    # Clean text: remove special chars, normalize whitespace
    clean_text = re.sub(r'[^\w\s\.\+\#\/]', ' ', text)
    clean_text = re.sub(r'\s+', ' ', clean_text).strip()

    # Extract all components
    skills_data = extract_skills(clean_text)
    years = extract_experience_years(clean_text)
    roles = extract_roles(clean_text)
    level = determine_level(years, clean_text)

    result = {
        "skills": skills_data["all"],
        "technical_skills": skills_data["technical"],
        "soft_skills": skills_data["soft"],
        "experience": {
            "years": years,
            "roles": roles,
            "level": level,
        },
    }

    logger.info(
        f"Extraction complete: {len(result['skills'])} skills, "
        f"{years} years experience, level={level}"
    )
    return result

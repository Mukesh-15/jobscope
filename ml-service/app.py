"""
JobScope ML Service — Flask API
Provides endpoints for:
  - Resume NLP extraction (/extract)
  - ML-based job recommendations (/recommend)
  - Live multi-portal job scraping (/fetch-jobs)   ← NEW
  - Legacy scraping trigger (/scrape)
  - Health check (/health)
"""
import logging
import os
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv

load_dotenv()

logging.basicConfig(
    level=logging.INFO,
    format="[%(asctime)s] %(levelname)s %(name)s — %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
logger = logging.getLogger(__name__)

from nlp.extractor import extract_resume_data
from recommender.engine import recommend_jobs
from scraper.job_scraper import run_full_scrape, fetch_personalized_jobs, fetch_jobs_live

app = Flask(__name__)
CORS(app, origins=["http://localhost:3000", "http://localhost:5000", "http://localhost:5173"])


# ── Health Check ────────────────────────────────────────────────────────────
@app.route("/health", methods=["GET"])
def health():
    return jsonify({"success": True, "service": "JobScope ML Service", "status": "running"}), 200


# ── Resume NLP Extraction ───────────────────────────────────────────────────
@app.route("/extract", methods=["POST"])
def extract():
    """
    Extract skills and experience from resume text.
    Body: { "text": "<raw resume text>" }
    """
    try:
        body = request.get_json(force=True)
        if not body or "text" not in body:
            return jsonify({"success": False, "message": "Missing 'text' field."}), 400

        text = body["text"]
        if not isinstance(text, str) or len(text.strip()) < 20:
            return jsonify({"success": False, "message": "Text too short or invalid."}), 400

        result = extract_resume_data(text)
        return jsonify({"success": True, "data": result}), 200

    except Exception as e:
        logger.exception(f"[/extract] Error: {e}")
        return jsonify({"success": False, "message": f"Extraction failed: {str(e)}"}), 500


# ── Live Multi-Portal Job Fetch ─────────────────────────────────────────────
@app.route("/fetch-jobs", methods=["POST"])
def fetch_jobs():
    """
    Scrape real jobs from all portals in parallel using resume keywords.
    Returns jobs DIRECTLY (not stored in DB — ephemeral per request).

    Body:
        {
            "keywords": ["python", "react", ...],
            "experience_level": "mid",    (optional)
            "location": "india",          (optional)
            "max_per_portal": 15          (optional)
        }
    """
    try:
        body = request.get_json(force=True)
        if not body:
            return jsonify({"success": False, "message": "Empty request body."}), 400

        keywords = body.get("keywords", [])
        experience_level = body.get("experience_level", "unknown")
        location = body.get("location", "india")
        max_per_portal = int(body.get("max_per_portal", 15))

        if not isinstance(keywords, list) or len(keywords) == 0:
            return jsonify({
                "success": False,
                "message": "No keywords provided. Please upload a resume first.",
            }), 400

        logger.info(f"[/fetch-jobs] Live scrape: keywords={keywords[:5]}, level={experience_level}, location={location}")

        result = fetch_jobs_live(
            keywords=keywords,
            experience_level=experience_level,
            location=location,
            max_per_portal=max_per_portal,
        )

        return jsonify({
            "success": True,
            "data": result["jobs"],
            "count": result["total"],
            "portal_summary": result["portal_summary"],
            "keywords_used": result["keywords_used"],
        }), 200

    except Exception as e:
        logger.exception(f"[/fetch-jobs] Error: {e}")
        return jsonify({"success": False, "message": f"Job fetch failed: {str(e)}"}), 500


# ── Job Recommendations (ML ranking) ───────────────────────────────────────
@app.route("/recommend", methods=["POST"])
def recommend():
    """
    Generate ML-ranked job recommendations from live-scraped jobs.

    Body:
        {
            "user_id": "...",
            "skills": ["python", "react", ...],
            "experience": { "years": 3, "roles": [...], "level": "mid" },
            "top_n": 30,          (optional, default 30)
            "location": "india"   (optional)
        }
    """
    try:
        body = request.get_json(force=True)
        if not body:
            return jsonify({"success": False, "message": "Empty request body."}), 400

        user_id    = body.get("user_id", "unknown")
        skills     = body.get("skills", [])
        experience = body.get("experience", {"years": 0, "roles": [], "level": "unknown"})
        location   = body.get("location", "india")
        top_n      = int(body.get("top_n", 40))

        if not isinstance(skills, list) or len(skills) == 0:
            return jsonify({
                "success": False,
                "message": "No skills provided. Please upload a resume first.",
            }), 400

        level = experience.get("level", "unknown")
        years = experience.get("years", 0)

        # 1. Scrape fresh jobs from all portals using ALL resume skills + roles
        roles = experience.get("roles", [])
        logger.info(f"[/recommend] Live scraping for user {user_id}: skills={skills[:6]}, roles={roles[:3]}, level={level}")
        scrape_result = fetch_jobs_live(
            keywords=skills,
            experience_level=level,
            location=location,
            max_per_portal=20,
            roles=roles,
        )

        live_jobs = scrape_result["jobs"]
        logger.info(f"[/recommend] {len(live_jobs)} live jobs scraped across {len(scrape_result['portal_summary'])} portals")

        # 2. ML rank
        ranked = recommend_jobs(user_id, skills, experience, top_n, live_jobs=live_jobs)

        return jsonify({
            "success":          True,
            "data":             ranked,
            "count":            len(ranked),
            "new_jobs_fetched": len(live_jobs),
            "experience_level": level,
            "portal_summary":   scrape_result["portal_summary"],
        }), 200

    except Exception as e:
        logger.exception(f"[/recommend] Error: {e}")
        return jsonify({"success": False, "message": f"Recommendation failed: {str(e)}"}), 500


# ── Legacy Scrape Trigger ────────────────────────────────────────────────────
@app.route("/scrape", methods=["POST"])
def scrape():
    """
    Trigger a multi-portal scrape.
    Body (optional): { "skills": ["python", "react"] }
    """
    try:
        body = request.get_json(force=True, silent=True) or {}
        skills = body.get("skills", [])
        logger.info(f"[/scrape] Triggered with skills: {skills[:5] if skills else 'none'}")
        summary = run_full_scrape(skills=skills if skills else None)
        return jsonify({"success": True, "message": "Scrape completed.", "summary": summary}), 200

    except Exception as e:
        logger.exception(f"[/scrape] Error: {e}")
        return jsonify({"success": False, "message": f"Scrape failed: {str(e)}"}), 500


# ── Entry Point ─────────────────────────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.getenv("FLASK_PORT", 8000))
    logger.info(f"Starting JobScope ML Service on port {port}...")
    app.run(host="0.0.0.0", port=port, debug=True)

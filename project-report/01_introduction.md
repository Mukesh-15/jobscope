# 1. Introduction

## 1.1 Motivation

The modern job market is overwhelmingly large and fragmented. Job seekers must manually search across dozens of platforms — LinkedIn, Naukri, Indeed, Internshala, Remotive — spending hours filtering irrelevant results. At the same time, employers post the same role on multiple boards, creating duplicate noise for candidates.

The traditional job portal experience is generic: everyone sees the same listings regardless of their skills, experience level, or career goals. A fresher with Python skills and a senior architect both see the same "Python Developer" search results. This mismatch wastes time and lowers placement rates.

**JobScope** was conceived to solve this problem by combining real-time job scraping with AI-powered personalisation. The platform reads a candidate's resume, extracts skills and experience automatically using NLP, and then searches five major job portals simultaneously using those exact keywords — returning only jobs that are genuinely relevant to that individual.

---

## 1.2 Problem Statement

Job seekers in India face three core problems:

1. **Information overload** — hundreds of listings per search, most irrelevant to their actual skills.
2. **Platform fragmentation** — relevant jobs are spread across LinkedIn, Naukri, Indeed, Internshala, and remote job boards with no unified view.
3. **Stale data** — many aggregator platforms cache old listings, showing jobs that are already filled or expired.

Existing solutions either require manual input of skills (error-prone), charge subscription fees for advanced filtering, or rely on a single platform's dataset (incomplete coverage).

There is a clear need for a free, intelligent platform that:
- Automatically understands a candidate's profile from their resume.
- Searches multiple job portals simultaneously in real time.
- Ranks results using machine learning based on skill relevance and recency.
- Allows candidates to save and track interesting opportunities.

---

## 1.3 Project Objectives

The primary objectives of JobScope are:

1. **Resume Intelligence** — Parse uploaded PDF/DOCX resumes using NLP to extract technical skills, soft skills, years of experience, job roles, and experience level (fresher / junior / mid / senior / lead) without requiring manual input.

2. **Multi-Portal Live Scraping** — On each fetch request, simultaneously scrape five job portals (LinkedIn, Naukri, Indeed, Internshala, Remotive) using smart keyword queries derived from the user's resume. Return only fresh, real listings with valid application URLs.

3. **Smart Query Generation** — Build up to 20 diverse search queries per fetch: individual skills, skill pairs, role titles, tech-group combinations (e.g., "React Node developer"), and experience-level prefixed queries (e.g., "senior python developer").

4. **ML-Based Ranking** — Rank scraped jobs using TF-IDF cosine similarity combined with skill-overlap bonuses, description keyword matching, experience band filtering, and a recency bonus that prioritises recently posted jobs.

5. **Saved Jobs** — Allow users to bookmark jobs into a personal collection that persists even after future scrape sessions return different results.

6. **Market Insights Dashboard** — Provide analytics on top in-demand skills, salary distributions, job-type breakdowns, and location trends aggregated from scraped data.

7. **Secure Authentication** — Implement JWT-based authentication with Email OTP verification to ensure only verified users access the platform.

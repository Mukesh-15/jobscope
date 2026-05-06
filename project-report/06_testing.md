# 6. Testing

## Testing Methodologies

JobScope was tested using a combination of unit, integration, and system-level testing to ensure reliability across all three service tiers (React frontend, Express API, Flask ML service).

---

## 6.1 Unit Testing

Unit tests verify individual functions and modules in isolation.

### ML Service — NLP Extractor
**What was tested:**
- `extract_skills()` — verified correct extraction of skills like "Python", "React", "Docker" from sample resume text
- `extract_experience_years()` — verified detection of patterns like "3+ years", "5 years of experience"
- `determine_level()` — verified level classification (fresher/junior/mid/senior/lead) based on year counts
- `_build_search_queries()` — verified generation of diverse queries: skill pairs, role templates, tech-group combinations

**Sample test case:**
```python
text = "3 years of experience in Python, React, and Django. Junior Software Developer."
skills = extract_skills(text)
assert "python" in skills["technical"]
assert "react" in skills["technical"]
years = extract_experience_years(text)
assert years == 3
level = determine_level(years, text)
assert level == "junior"
```

### ML Service — Ranking Engine
**What was tested:**
- `_recency_bonus()` — verified +0.30 for today's date, 0.0 for 60-day-old job
- `_skill_overlap_bonus()` — verified 0.30 cap for perfect overlap, 0.0 for no overlap
- `_filter_by_experience()` — verified freshers don't see senior jobs (5+ yrs required)

### Express API — Controller Logic
**What was tested manually:**
- Password hashing — compared bcrypt output for same input (should differ due to salt)
- OTP generation — verified 6-digit numeric format, 10-minute expiry
- JWT sign/verify — verified decoded payload contains correct `userId`

---

## 6.2 Integration Testing

Integration tests verify that modules communicate correctly across service boundaries.

### Resume Upload → NLP Extraction Pipeline
**Steps:**
1. POST `/api/resume/upload` with a real PDF resume via Postman
2. Verify Express sends raw text to Flask `/extract`
3. Verify response contains `skills[]`, `experience.years`, `experience.level`
4. Verify User document in MongoDB updated with `extractedSkills`

**Result:** Skills correctly extracted and stored. Level classification accurate for test resumes.

### Fetch Jobs → Scraping → Ranking Pipeline
**Steps:**
1. POST `/api/recommendations/refresh` with JWT for a user who has a resume
2. Verify Express calls Flask `/recommend` with user skills + experience
3. Verify Flask calls all 5 scrapers in parallel and returns merged results
4. Verify ranked jobs returned to Express contain valid `url`, `title`, `company`
5. Verify `isSaved` flag correctly set based on user's SavedJob collection

**Result:** End-to-end fetch completes in 45–120 seconds depending on portal response times.

### Save Job Flow
**Steps:**
1. POST `/api/jobs/save` with job object
2. Verify SavedJob document created in MongoDB with embedded job
3. POST same URL again → verify 409 Conflict returned (duplicate prevention)
4. DELETE `/api/jobs/saved/:id` → verify document removed
5. GET `/api/jobs/saved` → verify job no longer appears

**Result:** All CRUD operations on saved jobs work correctly.

---

## 6.3 System Testing

System testing validates the complete application from the user's perspective.

### Test Scenario 1 — New User Registration
| Step | Action | Expected | Result |
|---|---|---|---|
| 1 | Fill signup form, submit | OTP email received | Pass |
| 2 | Enter correct OTP | Redirected to dashboard | Pass |
| 3 | Enter wrong OTP | Error message shown | Pass |
| 4 | Enter expired OTP (11 min) | "OTP expired" error | Pass |

### Test Scenario 2 — Resume Upload and Skill Extraction
| Step | Action | Expected | Result |
|---|---|---|---|
| 1 | Upload Python developer resume (PDF) | Skills: python, django, sql, git shown | Pass |
| 2 | Upload React developer resume (DOCX) | Skills: react, javascript, css extracted | Pass |
| 3 | Upload non-resume file type | "Only PDF/DOCX allowed" error | Pass |
| 4 | Upload file >5MB | "File too large" error | Pass |

### Test Scenario 3 — Fetch Real Jobs
| Step | Action | Expected | Result |
|---|---|---|---|
| 1 | Click "Fetch Real Jobs" with resume | Portal progress indicators appear | Pass |
| 2 | Wait for scraping to complete | 20–40 jobs displayed with real URLs | Pass |
| 3 | Filter by "Remotive" | Only remote jobs shown | Pass |
| 4 | Search "senior python" | Cards filtered to matching titles | Pass |
| 5 | Click "Apply Now" | Opens real job portal in new tab | Pass |

### Test Scenario 4 — Saved Jobs
| Step | Action | Expected | Result |
|---|---|---|---|
| 1 | Click bookmark on a job | Job saved, button turns gold | Pass |
| 2 | Navigate to Saved tab | Saved job appears | Pass |
| 3 | Click bookmark again | Job unsaved, removed from Saved tab | Pass |
| 4 | Refresh page | Saved jobs still present (persisted in DB) | Pass |

---

## 6.4 Testing Tools Used

| Tool | Purpose |
|---|---|
| **Postman** | Manual API endpoint testing for all Express and Flask routes |
| **MongoDB Compass** | Visual inspection of database documents and indexes |
| **Browser DevTools** | Network tab monitoring of API call timing and responses |
| **Python REPL** | Interactive testing of NLP extractor and scraper functions |
| **curl** | Quick health checks for Flask service (`curl localhost:8000/health`) |

### Performance Observations
| Operation | Typical Duration |
|---|---|
| Resume text extraction (Flask) | < 1 second |
| Remotive API scrape (all queries) | 5–10 seconds |
| LinkedIn + Naukri scrape | 30–60 seconds |
| Indeed + Internshala scrape | 20–40 seconds |
| TF-IDF ranking (60–100 jobs) | < 2 seconds |
| Total end-to-end fetch | 45–120 seconds |

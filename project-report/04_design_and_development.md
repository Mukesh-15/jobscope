# 4. Project Design and Development

## 4.1 System Architecture

JobScope follows a **three-tier microservice architecture**:

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION TIER                        │
│           React 18 + Vite (Port 5173)                      │
│  Pages: Login, Signup, Dashboard, Jobs, Upload, Insights   │
└─────────────────────────┬───────────────────────────────────┘
                          │ REST API (Axios, JWT Bearer)
┌─────────────────────────▼───────────────────────────────────┐
│                    APPLICATION TIER                         │
│            Node.js + Express 5 (Port 5000)                 │
│  Auth │ Resume │ Jobs │ Recommendations │ Insights │ Cron   │
└──────────────┬──────────────────────────┬───────────────────┘
               │ Mongoose ODM             │ Axios HTTP
               │                          │
┌──────────────▼──────────┐  ┌────────────▼──────────────────┐
│      DATA TIER          │  │         ML SERVICE TIER        │
│   MongoDB (Port 27017)  │  │   Python Flask (Port 8000)    │
│  Collections:           │  │  /extract  /recommend         │
│  · users                │  │  /fetch-jobs  /scrape         │
│  · jobs                 │  │                               │
│  · savedjobs            │  │  NLP Extractor                │
│  · recommendations      │  │  TF-IDF Recommender           │
└─────────────────────────┘  │  Multi-Portal Scrapers        │
                              └───────────────────────────────┘
```

**Communication Pattern:**
- Frontend ↔ Express: REST/JSON over HTTP with JWT Authorization header
- Express ↔ Flask: Internal REST/JSON (Axios with 150s timeout)
- Express ↔ MongoDB: Mongoose ODM (connection pooling)
- Flask ↔ Job Portals: HTTP requests with rotating user-agents (BeautifulSoup)

---

## 4.2 Module Design

### 4.2.1 Authentication Module (`server/controllers/authController.js`)
- **Register**: Validates input → hashes password → saves user → generates 6-digit OTP → sends via Nodemailer
- **Verify OTP**: Checks OTP + expiry → marks `isVerified: true` → issues JWT
- **Login**: Validates credentials → generates new OTP → sends email → awaits verification
- **Me**: Decodes JWT → returns current user profile

### 4.2.2 Resume Processing Module (`server/controllers/resumeController.js`)
- Accepts PDF or DOCX via Multer (max 5MB, stored in `server/uploads/`)
- Extracts raw text using `pdf-parse` (PDF) or `mammoth` (DOCX)
- Sends raw text to Flask `/extract` endpoint
- Stores extracted `skills`, `experience.years`, `experience.roles`, `experience.level` on the User document

### 4.2.3 NLP Extractor (`ml-service/nlp/extractor.py`)
- Matches against a curated vocabulary of 200+ technical skills (Python, React, Docker, etc.) using regex word-boundary matching
- Extracts years of experience via pattern matching (e.g., "3+ years of experience")
- Detects job roles from a pattern list (e.g., "software developer", "data scientist")
- Classifies experience level: fresher (0y), junior (≤2y), mid (≤5y), senior (≤8y), lead (8y+)

### 4.2.4 Multi-Portal Scraper (`ml-service/scraper/`)

**Query Builder** (`job_scraper.py → _build_search_queries()`):
Generates 20 diverse search queries:
1. Top 8 skills individually
2. Top skill pairs (Python + React, Python + Django, etc.)
3. Resume role titles
4. Tech-group combinations (frontend, backend, data, devops detected automatically)
5. Role templates ("python developer", "react engineer")
6. Level-prefixed queries ("senior python", "junior react developer")

**Orchestrator** (`job_scraper.py → fetch_jobs_live()`):
- Runs all 5 scrapers concurrently via `ThreadPoolExecutor`
- Each scraper receives all 20 queries and iterates until `max_results` (20 per portal)
- Deduplicates by URL across all portals
- Sorts merged results by `postedAt` (most recent first)
- Target: 60–100 raw jobs before ML ranking

**Individual Scrapers:**
| Scraper | Data Source | Method |
|---|---|---|
| `linkedin_scraper.py` | linkedin.com/jobs/search | BeautifulSoup, lxml parser |
| `naukri_scraper.py` | naukri.com/{kw}-jobs-in-{loc} | BeautifulSoup + JSON-LD fallback |
| `indeed_scraper.py` | in.indeed.com/jobs | BeautifulSoup, multiple selectors |
| `internshala_scraper.py` | internshala.com/jobs/{kw}-jobs | BeautifulSoup |
| `remotive_scraper.py` | remotive.com/api/remote-jobs | Public JSON API (most reliable) |

### 4.2.5 ML Ranking Engine (`ml-service/recommender/engine.py`)

**Scoring formula:**
```
base_score  = (tfidf_cosine_sim + skill_overlap_bonus + description_keyword_bonus) × exp_gap_penalty
final_score = base_score + recency_bonus
```

**Components:**
- **TF-IDF Vectorization**: `TfidfVectorizer(ngram_range=(1,2), sublinear_tf=True)` — user resume is query vector; each job document is weighted (title ×3, skills ×3, description ×3)
- **Skill Overlap Bonus**: Direct set intersection of resume skills vs. job skill tags (0–0.30)
- **Description Keyword Bonus**: Skills found in full job description text (0–0.20)
- **Experience Band Filter**: Hard filter — fresher sees 0–2y jobs, mid sees 2–8y, senior sees 4–14y, etc.
- **Recency Bonus**: +0.30 (today), +0.25 (≤3d), +0.20 (≤7d), +0.12 (≤14d), +0.06 (≤30d)

### 4.2.6 Saved Jobs Module (`server/controllers/jobController.js`)
- **Save**: Embeds full job object in `SavedJob` document (snapshot — persists even if future scrapes differ)
- **Get Saved**: Returns all saved jobs sorted by `createdAt` descending
- **Unsave**: Deletes by `SavedJob._id` or by `job.url`
- **Get URLs**: Lightweight endpoint returning `{url → savedJobId}` map for marking saved state on job cards

### 4.2.7 Insights Module (`server/controllers/insightsController.js`)
MongoDB aggregation pipelines compute:
- Top 15 in-demand skills (unwind skills array, group + count)
- Top 10 job locations
- Salary distribution (bucketed by INR ranges)
- Experience level distribution
- Job type breakdown (full-time, internship, contract, etc.)
- Source breakdown (which portals contributed most jobs)

---

## 4.3 Development Workflow

```
1. Local Setup
   ├── MongoDB running locally (port 27017)
   ├── Flask ML service: python app.py (port 8000)
   └── Express + React: npm run dev (ports 5000, 5173)

2. Resume Upload Flow
   Resume file → Multer → pdf-parse/mammoth → Flask /extract
   → skills[] stored on User document

3. Job Fetch Flow
   Button click → Express /recommendations/refresh
   → Flask /recommend → Scrapers (parallel)
   → TF-IDF rank → Express attaches savedStatus
   → Frontend renders JobCards

4. Save Flow
   Bookmark click → Express POST /jobs/save
   → SavedJob created → Toast notification
   → Saved tab updates

5. Scheduled Jobs (node-cron)
   02:00 AM → run_full_scrape() via Flask
   08:00 AM → email alerts for users with new matches
```

# 10. Appendix

## Appendix A — Full API Reference

### Express API (Port 5000)

#### Authentication Routes (`/api/auth`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/signup` | No | Register new user, send OTP |
| POST | `/api/auth/verify-otp` | No | Verify OTP, receive JWT |
| POST | `/api/auth/login` | No | Login, trigger OTP |
| GET | `/api/auth/me` | JWT | Get current user profile |

**Signup Request Body:**
```json
{ "name": "Aarav Shah", "email": "aarav@example.com", "password": "pass1234" }
```

**OTP Verification Response:**
```json
{ "success": true, "token": "eyJhbGci...", "user": { "_id": "...", "name": "Aarav Shah" } }
```

---

#### Resume Routes (`/api/resume`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/resume/upload` | JWT | Upload PDF/DOCX resume |
| GET | `/api/resume/data` | JWT | Get extracted skills and experience |

**Upload Response:**
```json
{
  "success": true,
  "extractedSkills": ["python", "react", "sql", "docker"],
  "extractedExperience": { "years": 2, "roles": ["Software Developer"], "level": "junior" }
}
```

---

#### Job Routes (`/api/jobs`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/jobs` | JWT | Paginated job listings |
| GET | `/api/jobs/saved` | JWT | Get user's saved jobs |
| GET | `/api/jobs/saved/urls` | JWT | Get `{url → savedJobId}` map |
| POST | `/api/jobs/save` | JWT | Save a job (embedded snapshot) |
| DELETE | `/api/jobs/saved/:id` | JWT | Remove saved job |
| GET | `/api/jobs/:id` | JWT | Get job by MongoDB ObjectId |

**Save Job Request:**
```json
{
  "job": {
    "title": "Python Developer",
    "company": "TechCorp",
    "location": "Bengaluru",
    "url": "https://linkedin.com/jobs/view/12345",
    "source": "linkedin",
    "skills": ["python", "django", "postgresql"]
  }
}
```

---

#### Recommendation Routes (`/api/recommendations`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/recommendations` | JWT | Returns empty (prompts fresh fetch) |
| POST | `/api/recommendations/refresh` | JWT | Triggers live scrape + ML ranking |

**Refresh Response:**
```json
{
  "success": true,
  "message": "Found 38 real job matches from 4 portals.",
  "data": [ { "title": "...", "company": "...", "score": 0.87, "rank": 1, "isSaved": false } ],
  "count": 38,
  "portal_summary": {
    "linkedin": { "count": 12, "status": "ok", "elapsed": 45.2 },
    "naukri": { "count": 9, "status": "ok", "elapsed": 38.1 },
    "indeed": { "count": 8, "status": "ok", "elapsed": 31.5 },
    "internshala": { "count": 5, "status": "ok", "elapsed": 20.3 },
    "remotive": { "count": 4, "status": "ok", "elapsed": 8.7 }
  }
}
```

---

#### Insights Routes (`/api/insights`)
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/api/insights` | JWT | Dashboard analytics data |

---

### Flask ML Service (Port 8000)

| Method | Endpoint | Description |
|---|---|---|
| GET | `/health` | Service health check |
| POST | `/extract` | Extract skills from raw resume text |
| POST | `/recommend` | Live scrape + TF-IDF rank, return top N jobs |
| POST | `/fetch-jobs` | Raw scrape without ranking (used internally) |
| POST | `/scrape` | Legacy trigger for background scraping |

**POST `/extract` Request:**
```json
{ "text": "3 years Python Django developer with React experience..." }
```

**POST `/recommend` Request:**
```json
{
  "user_id": "userId123",
  "skills": ["python", "django", "react", "sql"],
  "experience": { "years": 3, "roles": ["Software Developer"], "level": "mid" },
  "location": "india",
  "top_n": 40
}
```

---

## Appendix B — Environment Variables

### `server/.env`
```env
PORT=5000
NODE_ENV=development
MONGO_URI=mongodb://localhost:27017/jobscope
JWT_SECRET=your_very_long_random_secret_key_here
EMAIL_USER=yourname@gmail.com
EMAIL_PASS=your_16_char_gmail_app_password
FLASK_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:5173
```

### `ml-service/.env`
```env
MONGO_URI=mongodb://localhost:27017/jobscope
FLASK_PORT=8000
```

### `client/.env`
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Appendix C — Project Folder Structure

```
job-project/
│
├── client/                          # React 18 + Vite frontend
│   ├── src/
│   │   ├── api/axiosConfig.js       # Axios instance with JWT interceptor
│   │   ├── context/AuthContext.jsx  # Global auth state
│   │   ├── components/
│   │   │   ├── JobCard.jsx          # Job listing card with save button
│   │   │   ├── JobCard.css
│   │   │   ├── Navbar.jsx
│   │   │   ├── ResumeUploader.jsx
│   │   │   └── charts/Charts.jsx    # Chart.js wrappers
│   │   └── pages/
│   │       ├── LoginPage.jsx
│   │       ├── SignupPage.jsx
│   │       ├── DashboardPage.jsx
│   │       ├── JobsPage.jsx         # Main jobs + saved tab
│   │       ├── JobsPage.css
│   │       ├── UploadPage.jsx
│   │       └── InsightsPage.jsx
│   └── index.html
│
├── server/                          # Node.js + Express 5 API
│   ├── controllers/
│   │   ├── authController.js        # Register, OTP, login, me
│   │   ├── resumeController.js      # Upload, parse, store skills
│   │   ├── jobController.js         # CRUD + saved jobs
│   │   ├── recommendationController.js  # Live scrape + rank trigger
│   │   └── insightsController.js    # MongoDB aggregation analytics
│   ├── models/
│   │   ├── User.js
│   │   ├── Job.js
│   │   ├── SavedJob.js
│   │   └── Recommendation.js
│   ├── routes/
│   │   ├── authRoutes.js
│   │   ├── resumeRoutes.js
│   │   ├── jobRoutes.js
│   │   ├── recommendationRoutes.js
│   │   └── insightRoutes.js
│   ├── middleware/
│   │   ├── authMiddleware.js        # JWT verify
│   │   └── errorHandler.js
│   ├── utils/cronJobs.js            # node-cron scheduled tasks
│   └── index.js                     # App entry point
│
├── ml-service/                      # Python 3.9+ Flask ML service
│   ├── app.py                       # Flask routes
│   ├── requirements.txt
│   ├── nlp/
│   │   ├── extractor.py             # Resume NLP extraction
│   │   └── skill_list.py            # 200+ skill vocabulary
│   ├── recommender/
│   │   └── engine.py                # TF-IDF ranking engine
│   └── scraper/
│       ├── base_scraper.py          # Base class, user-agent rotation
│       ├── job_scraper.py           # Orchestrator + query builder
│       ├── linkedin_scraper.py
│       ├── naukri_scraper.py
│       ├── indeed_scraper.py
│       ├── internshala_scraper.py
│       └── remotive_scraper.py
│
└── project-report/                  # This report
    ├── 01_introduction.md
    ├── 02_requirement_analysis.md
    ├── 03_uml_diagrams.md
    ├── 04_design_and_development.md
    ├── 05_tools_and_technologies.md
    ├── 06_testing.md
    ├── 07_user_guide.md
    ├── 08_conclusion.md
    ├── 09_references.md
    └── 10_appendix.md
```

---

## Appendix D — Cron Job Schedule

```javascript
// server/utils/cronJobs.js

// Every day at 2:00 AM — scrape all portals
cron.schedule('0 2 * * *', () => scrapeJobs());

// Every day at 8:00 AM — send email alerts
cron.schedule('0 8 * * *', () => sendJobAlerts());
```

---

## Appendix E — Skill Vocabulary Categories

The NLP extractor (`nlp/skill_list.py`) categorises 200+ skills:

| Category | Example Skills |
|---|---|
| Languages | python, javascript, java, typescript, go, rust, kotlin, swift, c++, php |
| Frontend | react, angular, vue, nextjs, svelte, html, css, tailwind, bootstrap |
| Backend | django, fastapi, flask, express, spring, laravel, rails |
| Databases | mongodb, postgresql, mysql, redis, elasticsearch, sqlite |
| Cloud & DevOps | aws, azure, gcp, docker, kubernetes, terraform, jenkins, github actions |
| Data Science | machine learning, deep learning, pandas, numpy, tensorflow, pytorch, scikit-learn |
| Mobile | flutter, react native, android, ios |
| Tools | git, jira, figma, postman, linux |
| Soft Skills | communication, teamwork, leadership, problem solving |

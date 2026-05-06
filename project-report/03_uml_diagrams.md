# 3. UML Diagrams

## 3.1 Class Diagram

```
┌─────────────────────────────────┐
│              User               │
├─────────────────────────────────┤
│ - _id: ObjectId                 │
│ - name: String                  │
│ - email: String                 │
│ - password: String (hashed)     │
│ - otp: String                   │
│ - otpExpiry: Date               │
│ - isVerified: Boolean           │
│ - resumeFilePath: String        │
│ - resumeFileName: String        │
│ - extractedSkills: [String]     │
│ - extractedExperience: Object   │
│   · years: Number               │
│   · roles: [String]             │
│   · level: String               │
│ - preferredLocation: String     │
│ - emailNotifications: Boolean   │
├─────────────────────────────────┤
│ + comparePassword()             │
│ + pre('save') hash password     │
└──────────────┬──────────────────┘
               │ 1
               │ has many
               ▼ *
┌─────────────────────────────────┐
│           SavedJob              │
├─────────────────────────────────┤
│ - _id: ObjectId                 │
│ - user: ObjectId (ref: User)    │
│ - job: Object (embedded)        │
│   · title: String               │
│   · company: String             │
│   · location: String            │
│   · url: String                 │
│   · source: String              │
│   · salary: Object              │
│   · jobType: String             │
│   · postedAt: String            │
│   · skills: [String]            │
│ - notes: String                 │
│ - createdAt: Date               │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│              Job                │
├─────────────────────────────────┤
│ - _id: ObjectId                 │
│ - title: String                 │
│ - company: String               │
│ - description: String           │
│ - skills: [String]              │
│ - location: String              │
│ - experienceRequired: Number    │
│ - salary: Object                │
│   · min, max: Number            │
│   · currency, display: String   │
│ - jobType: String               │
│ - source: String                │
│ - url: String                   │
│ - isActive: Boolean             │
│ - postedAt: Date                │
└─────────────────────────────────┘

┌─────────────────────────────────┐
│         Recommendation          │
├─────────────────────────────────┤
│ - _id: ObjectId                 │
│ - user: ObjectId (ref: User)    │
│ - job: ObjectId (ref: Job)      │
│ - score: Number (0–1)           │
│ - rank: Number                  │
│ - trigger: String               │
│ - status: String                │
│ - createdAt: Date               │
└─────────────────────────────────┘
```

---

## 3.2 Use Case Diagram

```
                    ┌────────────────────────────────────────┐
                    │            JobScope System             │
                    │                                        │
  ┌──────────┐      │  ┌─────────────────────────────────┐  │
  │          │─────►│  │       Register / Login          │  │
  │          │      │  │       (Email OTP Verify)        │  │
  │          │      │  └─────────────────────────────────┘  │
  │          │      │                                        │
  │          │─────►│  ┌─────────────────────────────────┐  │
  │          │      │  │       Upload Resume             │  │
  │  Job     │      │  │  (PDF/DOCX → NLP Extraction)   │  │
  │ Seeker   │      │  └─────────────────────────────────┘  │
  │          │      │                                        │
  │          │─────►│  ┌─────────────────────────────────┐  │
  │          │      │  │    Fetch Real Jobs              │  │
  │          │      │  │ (5-portal live scrape + rank)   │  │
  │          │      │  └─────────────────────────────────┘  │
  │          │      │                                        │
  │          │─────►│  ┌─────────────────────────────────┐  │
  │          │      │  │   Save / Unsave Jobs            │  │
  │          │      │  └─────────────────────────────────┘  │
  │          │      │                                        │
  │          │─────►│  ┌─────────────────────────────────┐  │
  │          │      │  │   View Market Insights          │  │
  │          │      │  │ (Skills, Salary, Location)      │  │
  └──────────┘      │  └─────────────────────────────────┘  │
                    │                                        │
  ┌──────────┐      │  ┌─────────────────────────────────┐  │
  │  Cron    │─────►│  │  Auto Scrape + Email Alerts     │  │
  │  Scheduler│     │  └─────────────────────────────────┘  │
  └──────────┘      │                                        │
                    └────────────────────────────────────────┘
```

---

## 3.3 Sequence Diagram — Fetch Jobs Flow

```
User        Frontend       Express API      Flask ML         Job Portals
 │              │               │               │                 │
 │─ Click ─────►│               │               │                 │
 │  Fetch Jobs  │               │               │                 │
 │              │── POST ──────►│               │                 │
 │              │  /recommendations/refresh     │                 │
 │              │               │               │                 │
 │              │               │── POST ──────►│                 │
 │              │               │  /recommend   │                 │
 │              │               │  {skills,exp} │                 │
 │              │               │               │                 │
 │              │               │               │── Parallel ────►│
 │              │               │               │  scrape all 5   │
 │              │               │               │  portals with   │
 │              │               │               │  20 queries     │
 │              │               │               │◄── results ─────│
 │              │               │               │                 │
 │              │               │               │── TF-IDF rank   │
 │              │               │               │   top 40 jobs   │
 │              │               │               │                 │
 │              │               │◄── ranked ────│                 │
 │              │               │    jobs JSON  │                 │
 │              │               │               │                 │
 │              │               │── attach saved status           │
 │              │               │   (check SavedJob collection)   │
 │              │◄── 200 JSON ──│                                 │
 │              │   {data, portal_summary}                        │
 │◄─ Display ───│                                                 │
 │  Job Cards   │                                                 │
```

---

## 3.4 Database Schema

### users collection
```json
{
  "_id": "ObjectId",
  "name": "string",
  "email": "string (unique)",
  "password": "string (bcrypt hashed)",
  "isVerified": "boolean",
  "extractedSkills": ["python", "react", "sql"],
  "extractedExperience": {
    "years": 2,
    "roles": ["Software Developer"],
    "level": "junior"
  },
  "preferredLocation": "india",
  "emailNotifications": true,
  "createdAt": "ISODate"
}
```

### savedjobs collection
```json
{
  "_id": "ObjectId",
  "user": "ObjectId (ref: users)",
  "job": {
    "title": "string",
    "company": "string",
    "location": "string",
    "url": "string",
    "source": "linkedin|naukri|indeed|internshala|remotive",
    "salary": { "display": "string", "min": null, "max": null },
    "jobType": "full-time",
    "postedAt": "ISO string",
    "skills": ["string"],
    "experienceRequired": 2
  },
  "notes": "string",
  "createdAt": "ISODate"
}
```

### jobs collection (cached/historical)
```json
{
  "_id": "ObjectId",
  "title": "string",
  "company": "string",
  "description": "string",
  "skills": ["string"],
  "location": "string",
  "experienceRequired": "number",
  "salary": { "min": null, "max": null, "currency": "INR", "display": "string" },
  "jobType": "string",
  "source": "string",
  "url": "string (unique sparse)",
  "isActive": true,
  "postedAt": "ISODate"
}
```

**Indexes:**
- `users.email` — unique
- `savedjobs.{user, job.url}` — unique compound (prevents duplicate saves)
- `jobs.url` — unique sparse
- `jobs.{title, company, source}` — compound

---

## 3.5 Data Flow Diagram

```
Level 0 — Context DFD
─────────────────────
[Job Seeker] ──resume,clicks──► [JobScope System] ──jobs,insights──► [Job Seeker]
                                       │
                              [Job Portal Websites]
                              [MongoDB Database]


Level 1 — System DFD
─────────────────────

[User] ──upload resume──► [1. Resume Parser]
                                │ skills, experience
                                ▼
                          [User Profile DB]
                                │
[User] ──fetch jobs click──► [2. Query Builder]
                                │ 20 search queries
                                ▼
                          [3. Multi-Portal Scraper]
                          ├── LinkedIn Scraper
                          ├── Naukri Scraper
                          ├── Indeed Scraper
                          ├── Internshala Scraper
                          └── Remotive Scraper
                                │ raw jobs (60-100)
                                ▼
                          [4. ML Ranking Engine]
                          ├── TF-IDF Vectorization
                          ├── Cosine Similarity
                          ├── Experience Band Filter
                          ├── Skill Overlap Bonus
                          └── Recency Bonus
                                │ top 40 ranked jobs
                                ▼
[User] ◄──job cards──────── [5. Response Layer]
                          (attaches saved status)

[User] ──save/unsave──► [6. SavedJobs Store]
                          [SavedJob MongoDB Collection]

[User] ──dashboard──► [7. Insights Aggregator]
                          [MongoDB Aggregation Pipelines]
```

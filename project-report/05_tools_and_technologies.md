# 5. Tools and Technologies

## 5.1 React 18 + Vite

**React 18** is the frontend UI library used to build the single-page application. It provides:
- **Component-based architecture**: Each page (Dashboard, Jobs, Upload, Insights) and reusable element (JobCard, Navbar) is an isolated component.
- **Hooks**: `useState`, `useEffect`, `useCallback`, and a custom `useAuth` context hook manage state without class components.
- **React Router DOM v6**: Client-side routing between `/dashboard`, `/jobs`, `/upload`, `/insights` with protected routes that redirect unauthenticated users to login.

**Vite** replaces Create React App as the build tool, providing:
- Sub-second Hot Module Replacement (HMR) during development
- ES module-based dev server (no bundling on startup)
- Environment variable injection via `VITE_API_URL`

**Why chosen**: Vite is the modern standard for React development — significantly faster than webpack-based toolchains. React 18's concurrent features ensure the UI remains responsive during long scraping operations.

---

## 5.2 Node.js + Express

**Node.js 18** provides the JavaScript runtime for the backend API server. Key advantages:
- Non-blocking I/O handles concurrent requests efficiently
- Same language as frontend (JavaScript), reducing context-switching

**Express 5** handles all REST API routing:
- Route groups: `/api/auth`, `/api/resume`, `/api/jobs`, `/api/recommendations`, `/api/insights`
- Middleware pipeline: CORS → body-parser → auth middleware → route handler → error handler
- `node-cron` integrated for scheduled background jobs (scraping, email alerts)

**Nodemailer** with Gmail SMTP sends OTP emails. A 6-digit OTP with 10-minute expiry is generated for every login and signup, implementing two-factor authentication.

**Multer** handles resume file uploads with:
- 5MB size limit
- MIME type validation (PDF, DOCX only)
- Files saved to `server/uploads/` directory

---

## 5.3 Python + Flask

**Python 3.9+** powers the ML service, chosen for its rich ecosystem of data science and web scraping libraries.

**Flask 3.0** provides a lightweight REST API framework:
- Endpoints: `/health`, `/extract`, `/recommend`, `/fetch-jobs`, `/scrape`
- `flask-cors` enables cross-origin requests from Express
- Runs on port 8000, called internally by Express (never exposed to the browser directly)

**scikit-learn 1.5**:
- `TfidfVectorizer` converts text (resume + job descriptions) into TF-IDF feature vectors
- `cosine_similarity` measures how closely a job matches the user's resume profile
- Configured with `ngram_range=(1,2)` to capture phrases like "machine learning", `sublinear_tf=True` to reduce dominance of very frequent terms

**requests + BeautifulSoup4 + lxml**:
- `requests` makes HTTP GET calls to job portal pages with rotating user-agent headers
- `BeautifulSoup4` with `lxml` parser extracts job data from HTML
- `concurrent.futures.ThreadPoolExecutor` runs all 5 scrapers in parallel

---

## 5.4 MongoDB + Mongoose

**MongoDB** is a document-oriented NoSQL database that stores all application data:
- Schema-free nature accommodates scraped job data that varies by portal (some have salary, some don't)
- Aggregation pipeline is used for computing analytics (group, bucket, sort, project)
- Sparse unique index on `jobs.url` prevents duplicate job insertions

**Mongoose 8** provides ODM (Object Document Mapping):
- Schema definitions with validation, type coercion, and default values
- Pre-save hooks for password hashing
- `.lean()` queries return plain JS objects for better performance when data is not modified
- Compound indexes optimise frequently accessed query patterns

**Collections used:**
| Collection | Purpose |
|---|---|
| `users` | Authentication, profile, extracted resume data |
| `jobs` | Scraped job listings cache |
| `savedjobs` | User-bookmarked jobs (embedded job snapshot) |
| `recommendations` | Historical ML ranking records |

---

## 5.5 Chart.js

**Chart.js** with the `react-chartjs-2` wrapper renders the Market Insights dashboard:
- **Bar Chart**: Top 15 in-demand skills with job count
- **Doughnut Chart**: Job type distribution (full-time, internship, contract)
- **Pie Chart**: Jobs by location (city breakdown)
- **Bar Chart**: Experience level distribution

Charts are configured with custom colour palettes matching the dark-mode design system (indigo/purple gradient theme).

---

## 5.6 Ionicons

**Ionicons** (web components from Ionic) provides the icon library used throughout the UI. Loaded via CDN script tags in `index.html`:
```html
<script type="module" src="https://unpkg.com/ionicons@7.1.0/dist/ionicons/ionicons.esm.js"></script>
```

Used as `<ion-icon name="briefcase-outline" />` in JSX. Covers all UI icons: navigation, actions, status indicators, portal icons, and metadata icons. Replaces all emoji characters that were originally used.

---

## 5.7 JWT + bcryptjs Authentication

**jsonwebtoken**: Generates signed JWT tokens on successful OTP verification. Tokens include user ID, expire in 7 days, and are verified by the `authMiddleware` on every protected route.

**bcryptjs**: Passwords are hashed with salt rounds of 12 before storage. The `comparePassword()` instance method on the User model provides timing-safe comparison during login.

---

## 5.8 Git and GitHub

**Git** is used for version control throughout development:
- Feature branches for each major feature (scraper system, saved jobs, insights)
- Commit messages follow conventional format (`feat:`, `fix:`, `refactor:`)

**GitHub** hosts the remote repository:
- `.gitignore` excludes `node_modules/`, `venv/`, `*.env`, `uploads/`, `__pycache__/`
- Environment variables are documented in `.env.example` (values never committed)

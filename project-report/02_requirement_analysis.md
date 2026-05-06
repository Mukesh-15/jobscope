# 2. Requirement Analysis

## 2.1 Software Requirements

### Frontend
| Requirement | Technology |
|---|---|
| UI Framework | React 18 with Vite |
| Routing | React Router DOM v6 |
| HTTP Client | Axios |
| Charts | Chart.js with react-chartjs-2 |
| Icons | Ionicons (web component) |
| Notifications | React-Toastify |
| Styling | Vanilla CSS with CSS custom properties |

### Backend (Express API)
| Requirement | Technology |
|---|---|
| Runtime | Node.js 18+ |
| Framework | Express 5 |
| Database ODM | Mongoose 8 |
| Authentication | JSON Web Token (jsonwebtoken) |
| Password Hashing | bcryptjs |
| File Upload | Multer |
| Email (OTP) | Nodemailer with Gmail SMTP |
| Scheduling | node-cron |
| PDF Parsing | pdf-parse |
| DOCX Parsing | mammoth |
| Environment | dotenv |
| Cross-Origin | cors |

### ML Service (Flask)
| Requirement | Technology |
|---|---|
| Runtime | Python 3.9+ |
| Framework | Flask 3.0 with Flask-CORS |
| ML Library | scikit-learn 1.5 (TF-IDF, cosine similarity) |
| Web Scraping | requests 2.32, BeautifulSoup4, lxml |
| Database | pymongo 4.8 |
| Environment | python-dotenv |

### Database
| Requirement | Technology |
|---|---|
| Primary Store | MongoDB (local or Atlas) |
| Collections | users, jobs, recommendations, savedjobs |

### Development Tools
| Tool | Purpose |
|---|---|
| Git + GitHub | Version control |
| Visual Studio Code | Primary IDE |
| Postman | API testing |
| MongoDB Compass | Database inspection |

---

## 2.2 Hardware Requirements

### Minimum (Development)
| Component | Specification |
|---|---|
| Processor | Intel Core i5 / AMD Ryzen 5 (4 cores) |
| RAM | 8 GB |
| Storage | 10 GB free disk space |
| OS | Windows 10 / macOS 11 / Ubuntu 20.04 |
| Network | Broadband internet (scraping requires outbound requests) |

### Recommended (Production)
| Component | Specification |
|---|---|
| Processor | 4 vCPU (cloud VM) |
| RAM | 16 GB |
| Storage | 50 GB SSD |
| OS | Ubuntu 22.04 LTS |
| Network | 100 Mbps with static IP |
| Database | MongoDB Atlas M10 cluster or self-hosted replica set |

### Ports Used
| Service | Port |
|---|---|
| React (Vite) | 5173 |
| Express API | 5000 |
| Flask ML | 8000 |
| MongoDB | 27017 |

---

## 2.3 Functional Requirements

1. User can register with name, email, and password; receive OTP via email for verification.
2. User can log in; receive OTP for two-factor authentication.
3. User can upload a resume (PDF/DOCX); system extracts skills and experience automatically.
4. User can click "Fetch Real Jobs" to trigger a live multi-portal scrape using their resume keywords.
5. System returns 30–40 ranked job recommendations per fetch with real application URLs.
6. User can filter fetched jobs by source portal (LinkedIn, Naukri, etc.) and search by keyword.
7. User can bookmark any job; saved jobs persist in a dedicated "Saved" tab.
8. User can remove saved jobs individually.
9. Dashboard displays market analytics: top skills, salary distribution, job types, location trends.
10. System runs nightly cron jobs for job scraping and recommendation email alerts.

---

## 2.4 Non-Functional Requirements

| Attribute | Requirement |
|---|---|
| Performance | Job fetch (scrape + rank) completes within 2.5 minutes |
| Availability | 99% uptime for API in production |
| Security | JWT tokens expire in 7 days; passwords hashed with bcrypt (salt rounds: 12) |
| Scalability | Stateless Flask service can be horizontally scaled |
| Usability | Single-page application with mobile-responsive design |
| Reliability | If one scraper fails, others continue; user always gets partial results |

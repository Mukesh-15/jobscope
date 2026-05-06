# 🎯 JobScope — AI-Powered Job Market Intelligence Platform

JobScope is a full-stack web application that analyzes job market data and provides personalized job recommendations using resume-based AI/NLP.

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│  React (Vite)  │  Express API  │  Flask ML Service       │
│  Port: 5173    │  Port: 5000   │  Port: 8000             │
└────────────────┴───────────────┴─────────────────────────┘
                         │
                    MongoDB (local)
```

## 📁 Folder Structure

```
job-project/
├── client/          # React frontend
├── server/          # Node.js + Express backend
├── ml-service/      # Python Flask ML/NLP service
├── .env.example     # Root env template
└── README.md
```

---

## 🚀 Setup Instructions

### Prerequisites
- Node.js 18+
- Python 3.9+
- MongoDB (local or Atlas)
- Gmail account with App Password (for email OTP)

---

### 1. Clone and Configure Environment

```bash
# Copy and fill environment files
cp .env.example server/.env
```

Edit `server/.env`:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/jobscope
JWT_SECRET=your_long_random_secret
EMAIL_USER=your_gmail@gmail.com
EMAIL_PASS=your_gmail_app_password
FLASK_SERVICE_URL=http://localhost:8000
CLIENT_URL=http://localhost:5173
```

Edit `ml-service/.env`:
```env
MONGO_URI=mongodb://localhost:27017/jobscope
FLASK_PORT=8000
```

Edit `client/.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

---

### 2. Start the Backend (Node.js)

```bash
cd server
npm install       # Already done if you followed setup
npm run dev
```

> Server starts on http://localhost:5000

---

### 3. Set Up the Python ML Service

```bash
cd ml-service

# Create virtual environment
python -m venv venv

# Activate (Windows)
venv\Scripts\activate

# Activate (Mac/Linux)
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Start Flask service
python app.py
```

> Flask ML service starts on http://localhost:8000

---

### 4. Seed Job Data (Run Once)

With the Flask service running, seed the database:

```bash
# From ml-service directory (with venv activated)
python -c "from scraper.job_scraper import run_full_scrape; run_full_scrape()"
```

This inserts 20 realistic mock job listings into MongoDB.

---

### 5. Start the Frontend (React)

```bash
cd client
npm run dev
```

> React app starts on http://localhost:5173

---

## 🔐 Email OTP Setup (Gmail)

1. Enable 2FA on your Gmail account
2. Go to: Google Account → Security → App Passwords
3. Create an app password for "Mail"
4. Copy the 16-char password into `EMAIL_PASS` in `server/.env`

---

## 🌐 API Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/api/auth/signup` | Register + send OTP |
| POST | `/api/auth/verify-otp` | Verify OTP, get JWT |
| POST | `/api/auth/login` | Login + send OTP |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/resume/upload` | Upload + analyze resume |
| GET | `/api/resume/data` | Get extracted resume data |
| GET | `/api/jobs` | List jobs (paginated) |
| GET | `/api/recommendations` | Get AI recommendations |
| POST | `/api/recommendations/refresh` | Trigger fresh ML matching |
| GET | `/api/insights` | Dashboard analytics |

## 🤖 ML Service Endpoints

| Method | Route | Description |
|--------|-------|-------------|
| POST | `/extract` | Extract skills from resume text |
| POST | `/recommend` | Get ranked job matches |
| POST | `/scrape` | Trigger job scraping |
| GET | `/health` | Health check |

---

## ⏰ Cron Jobs (Automatic Daily)

| Time | Task |
|------|------|
| 2:00 AM | Job scraping |
| 3:00 AM | ML recommendations for all users |
| 8:00 AM | Job alert emails |

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18 + Vite + Chart.js |
| Backend | Node.js + Express 5 |
| Database | MongoDB + Mongoose |
| Auth | JWT + Email OTP (Nodemailer) |
| File Upload | Multer |
| ML/NLP | Python Flask + scikit-learn + TF-IDF |
| Scraping | BeautifulSoup + requests |
| Scheduling | node-cron (Node) |

---

## 📝 Notes

- Web scraping stubs for LinkedIn/Naukri/Indeed will fallback to mock data (sites block scrapers)
- For production scraping, use official APIs (LinkedIn Jobs API, Indeed Publisher API)
- Resume processing falls back to keyword matching if Flask service is unavailable
- All sensitive data is stored in `.env` files (never committed to git)

---

## 📄 License

MIT License — Free to use and modify.

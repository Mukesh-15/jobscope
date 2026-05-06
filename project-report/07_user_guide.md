# 7. User Guide

## 7.1 Accessing the Platform

1. Ensure all three services are running:
   - **MongoDB**: Running on port 27017 (local) or MongoDB Atlas connected
   - **Flask ML Service**: `cd ml-service && python app.py` → http://localhost:8000
   - **Express API**: `cd server && npm run dev` → http://localhost:5000
   - **React Frontend**: `cd client && npm run dev` → http://localhost:5173

2. Open your browser and navigate to: **http://localhost:5173**

3. You will land on the **Login page**. New users should click **"Create an account"** to register.

---

## 7.2 For New Users — Registration

### Step 1: Create an Account
- Navigate to the **Sign Up** page
- Enter your **Full Name**, **Email Address**, and a **Password** (minimum 6 characters)
- Click **Create Account**

### Step 2: Verify Your Email (OTP)
- A **6-digit OTP** is sent to your registered email address
- Enter the OTP in the verification modal within **10 minutes**
- Click **Verify OTP**
- On success, you are redirected to the **Dashboard**

> **Note:** If you do not receive the OTP, check your spam folder or click **Resend OTP**.

---

## 7.3 For Registered Users — Core Workflows

### Upload Your Resume
Your resume is the foundation of all personalisation. The system extracts your skills, experience, and roles from it.

1. Click **"Upload"** in the navigation sidebar or the **"Upload Resume to Start"** button on Dashboard
2. On the Upload page, drag and drop your resume file or click **"Choose File"**
3. Supported formats: **PDF** or **DOCX** (max 5 MB)
4. Click **"Analyse Resume"**
5. The system displays extracted **skills** and **experience level** within seconds
6. Review the extracted data — this will be used to search jobs

> **Tip:** A detailed, well-structured resume yields better skill extraction and more accurate job matches.

---

### Fetch Personalised Job Recommendations

1. Click **"Jobs"** in the navigation sidebar
2. Click the **"Fetch Real Jobs"** button (top right)
3. The scraping progress panel appears showing all 5 portals:
   - **LinkedIn** — live job listings
   - **Naukri** — India's largest job board
   - **Indeed India** — `in.indeed.com` listings
   - **Internshala** — great for freshers and juniors
   - **Remotive** — remote job opportunities
4. Wait for the scrape to complete (typically 45–120 seconds)
5. **30–40 ranked job cards** appear, sorted by AI match score + recency

**Reading a Job Card:**
- **#Rank** — position in the AI ranking (lower = better match)
- **Match %** — percentage similarity between your resume and this job
- **Portal badge** — which site this job was scraped from
- **Posted date** — green = today, yellow = this week, red = older
- **Apply Now** — opens the real job listing in a new browser tab

---

### Filter and Search Jobs

After fetching jobs, use the toolbar to narrow results:

- **Search bar** — type any keyword (skill, company name, location, job title) to filter cards live
- **Source filter pills** — click LinkedIn, Naukri, Indeed, Internshala, or Remotive to see only those jobs
- Click the active filter again to reset to "All"

---

### Save Jobs for Later

1. Click the **bookmark icon** (top-right of any job card) to save a job
2. The bookmark turns gold and a "Job saved!" notification appears
3. Navigate to the **"Saved" tab** (next to "Jobs" tab) to view all saved jobs
4. Saved jobs persist across sessions — they remain even after you fetch new jobs
5. To remove a saved job, click the bookmark icon again (turns hollow)

> **Note:** Saved jobs store a snapshot of the job at the time of saving. If the portal removes the listing, your saved copy remains intact.

---

### View Market Insights

1. Click **"Insights"** in the navigation sidebar
2. The dashboard shows:
   - **Top In-Demand Skills** — bar chart of most frequently requested skills across all scraped jobs
   - **Jobs by Location** — distribution of jobs across cities
   - **Experience Distribution** — how many jobs target each experience level
   - **Job Type Breakdown** — full-time vs internship vs contract vs freelance

Use this data to identify skills worth learning and cities with the most opportunities in your domain.

---

## 7.4 Dashboard Overview

The **Dashboard** (home page after login) provides:

| Card | Description |
|---|---|
| Total Jobs | Count of all jobs in the database |
| Companies | Unique companies with active listings |
| Your Matches | Number of job recommendations fetched for you |
| Skills Found | Number of skills extracted from your resume |

**Your Skills** section shows all extracted skills as chips. Your current **experience level** (fresher/junior/mid/senior/lead) badge is displayed next to it.

**Quick Actions:**
- **View Recommendations** → navigates to Jobs page
- **Update Resume** → navigates to Upload page to refresh your skill profile
- **Market Insights** → navigates to the Insights page

---

## 7.5 Account and Profile

- Your profile data (name, email, skills) is visible across the application
- To update your skills profile, re-upload a new or updated resume on the Upload page
- Skills are replaced (not appended) on each upload
- Notification preferences can be managed in your profile settings

---

## 7.6 Support and Troubleshooting

| Issue | Solution |
|---|---|
| OTP not received | Check spam folder; wait 2 min and click Resend OTP |
| Resume upload fails | Ensure file is PDF or DOCX and under 5MB |
| "Please upload your resume first" | Go to Upload page and analyse your resume before fetching jobs |
| Fetch Jobs takes too long | Wait up to 2.5 minutes; scraping 5 portals takes time |
| No jobs returned | Some portals may be temporarily blocking scrapers; try again in 10 minutes |
| "ML service unavailable" | Ensure Flask is running (`python app.py` in ml-service directory) |
| Apply Now opens wrong page | The URL is the real portal URL; if it redirects to a search, the original listing may be removed |

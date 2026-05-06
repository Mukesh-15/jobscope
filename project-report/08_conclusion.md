# 8. Conclusion

## 8.1 Summary

JobScope successfully addresses the core problem of fragmented, impersonal job discovery by delivering a real-time, resume-driven, multi-portal job aggregation and recommendation platform.

The system was built across three tiers — a React 18 single-page application, an Express 5 REST API, and a Python Flask ML microservice — each independently scalable and communicating through well-defined REST interfaces.

### Key Achievements

| Objective | Outcome |
|---|---|
| Live multi-portal scraping | 5 portals scraped concurrently (LinkedIn, Naukri, Indeed, Internshala, Remotive) |
| Resume-driven personalisation | NLP extracts 200+ skills; smart queries built from full resume profile |
| Volume target | 60–100 raw jobs scraped per fetch; top 40 ranked and returned |
| Accuracy | TF-IDF cosine similarity + skill overlap + recency bonus multi-factor scoring |
| Saved Jobs | Persistent user bookmarks with embedded snapshots independent of future scrapes |
| Market Insights | Real-time analytics dashboard from MongoDB aggregation pipelines |
| Security | JWT + Email OTP two-factor authentication; bcrypt password hashing |
| UX | Dark-mode, animated, icon-driven interface with portal badges and recency colour coding |

---

## 8.2 Challenges Encountered

### 1. Bot Detection on Job Portals
LinkedIn, Naukri, and Indeed actively detect and block automated scrapers. They fingerprint request headers, JavaScript execution, and session cookies. The project addressed this by:
- Rotating user-agent strings (Windows, macOS, Linux Chrome/Firefox combinations)
- Adding polite delays between requests (1.2–1.8 seconds per request)
- Using the `lxml` parser for faster page processing

However, occasional 403/429 responses still occur. The orchestrator gracefully handles scraper failures — if one portal is blocked, the other four continue and their results are returned.

### 2. Token Limit and Response Volume
Scraping 5 portals with 20 queries each theoretically generates up to 2000 raw jobs. Managing deduplication, memory, and response payload size required:
- URL-based deduplication dictionary (`url → job` dict, first-seen wins)
- Hard cap of 20 jobs per portal (100 total before ranking)
- Only top 40 ranked results transmitted to frontend

### 3. Resume Text Variability
Resumes come in many formats — single-column, multi-column, tables, graphics. PDF text extraction via `pdf-parse` sometimes produces jumbled character sequences from multi-column PDFs. This was mitigated by:
- Cleaning extracted text with regex (removing special chars, normalising whitespace)
- Using broad regex word-boundary matching for skills (not strict phrase matching)

### 4. ML Ranking Without Training Data
A traditional supervised ML recommender requires labelled training data (user + job + outcome). Without user interaction data, the system uses unsupervised similarity scoring (TF-IDF cosine similarity + heuristic bonuses). This produces reasonable results but cannot learn from individual user behaviour over time.

---

## 8.3 Limitations

1. **Scraper fragility**: HTML structure of job portals changes frequently. Selectors may break when portals redesign their pages.
2. **No user feedback loop**: The system cannot learn from which jobs a user applied to, rejected, or ignored.
3. **Location filtering**: Geographic filtering is query-based (passing "india" or city name to search), not coordinate-based. Remote jobs from Remotive may not be India-specific.
4. **Single language support**: NLP extractor is English-only; resumes in other languages yield poor extraction.

---

## 8.4 Future Enhancements

| Enhancement | Description |
|---|---|
| **Browser Automation** | Replace BeautifulSoup with Playwright/Selenium for portals that require JavaScript rendering |
| **Proxy Rotation** | Integrate a proxy pool (e.g., Bright Data) to overcome IP-level rate limiting |
| **User Feedback Learning** | Track applied/saved/dismissed actions to re-rank future recommendations using collaborative filtering |
| **Resume Builder** | AI-assisted resume editor that suggests improvements based on top-ranked job descriptions |
| **Salary Negotiation Insights** | Compare user's expected salary against market data scraped from Naukri and LinkedIn |
| **Mobile App** | React Native app sharing the same Express API for on-the-go job browsing |
| **Multilingual NLP** | spaCy language models for Hindi and other regional languages |
| **Interview Prep** | Link each recommended job to relevant LeetCode/HackerRank problems and company interview guides |

---

## 8.5 Final Remarks

JobScope demonstrates that a highly personalised career intelligence platform can be built with open-source tools and publicly available job portal data — without relying on paid APIs. The modular microservice architecture ensures that each component (scraper, ranker, frontend) can be improved independently. Adding a new job portal requires only dropping a new scraper file into the `ml-service/scraper/` directory; no changes to the orchestrator, API, or frontend are needed.

The project provides a strong foundation for a production-grade job discovery product targeted at the Indian job market, where millions of candidates compete for roles across dozens of platforms simultaneously.

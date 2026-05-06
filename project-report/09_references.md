# 9. References

## Academic / Technical References

1. **Salton, G. and Buckley, C.** (1988). "Term-weighting approaches in automatic text retrieval." *Information Processing & Management*, 24(5), 513–523.
   - Foundation for TF-IDF algorithm used in the ML ranking engine.

2. **Manning, C. D., Raghavan, P., and Schütze, H.** (2008). *Introduction to Information Retrieval*. Cambridge University Press.
   - Reference for cosine similarity, vector space model, and text classification concepts.

3. **Pedregosa, F. et al.** (2011). "Scikit-learn: Machine Learning in Python." *Journal of Machine Learning Research*, 12, 2825–2830.
   - Documentation for TfidfVectorizer and cosine_similarity used in `recommender/engine.py`.

4. **MongoDB Inc.** (2024). *MongoDB Aggregation Pipeline Documentation*. https://www.mongodb.com/docs/manual/aggregation/
   - Reference for aggregation stages ($unwind, $group, $bucket, $sort) used in the Insights module.

---

## Official Documentation

5. **React Documentation** — https://react.dev/
   - Component lifecycle, hooks (useState, useEffect, useCallback), and context API.

6. **Vite Documentation** — https://vitejs.dev/
   - Build tool configuration, environment variables, and HMR setup.

7. **Express.js Documentation** — https://expressjs.com/
   - Middleware pipeline, routing, and error handling.

8. **Mongoose Documentation** — https://mongoosejs.com/docs/
   - Schema definitions, indexing, and aggregation integration.

9. **Flask Documentation** — https://flask.palletsprojects.com/
   - Routing, request handling, and CORS configuration.

10. **BeautifulSoup4 Documentation** — https://www.crummy.com/software/BeautifulSoup/bs4/doc/
    - HTML parsing strategies and selector methods used in all five scrapers.

11. **scikit-learn TfidfVectorizer** — https://scikit-learn.org/stable/modules/generated/sklearn.feature_extraction.text.TfidfVectorizer.html
    - Parameter reference for `ngram_range`, `sublinear_tf`, `max_features`.

12. **Remotive API** — https://remotive.com/api/remote-jobs
    - Public JSON API documentation used by `remotive_scraper.py`.

13. **Ionicons** — https://ionic.io/ionicons
    - Icon library reference for all UI icons used in the frontend.

14. **Chart.js** — https://www.chartjs.org/docs/latest/
    - Configuration reference for Bar, Doughnut, and Pie charts on the Insights page.

15. **Nodemailer** — https://nodemailer.com/
    - SMTP transport configuration for Gmail OTP email delivery.

---

## Libraries and Packages

16. **jsonwebtoken** — https://www.npmjs.com/package/jsonwebtoken — JWT signing and verification
17. **bcryptjs** — https://www.npmjs.com/package/bcryptjs — Password hashing
18. **multer** — https://www.npmjs.com/package/multer — File upload middleware
19. **pdf-parse** — https://www.npmjs.com/package/pdf-parse — PDF text extraction
20. **mammoth** — https://www.npmjs.com/package/mammoth — DOCX to plain text conversion
21. **node-cron** — https://www.npmjs.com/package/node-cron — Scheduled background jobs
22. **axios** — https://axios-http.com/ — HTTP client (both frontend and Express→Flask)
23. **react-toastify** — https://fkhadra.github.io/react-toastify/ — Toast notifications
24. **react-chartjs-2** — https://react-chartjs-2.js.org/ — React wrapper for Chart.js
25. **lxml** — https://lxml.de/ — Fast XML/HTML parser for BeautifulSoup
26. **pymongo** — https://pymongo.readthedocs.io/ — Python MongoDB driver
27. **python-dotenv** — https://pypi.org/project/python-dotenv/ — Environment variable loading in Flask

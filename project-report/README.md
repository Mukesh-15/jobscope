# JobScope — Full Project Report

**Project:** JobScope — AI-Powered Career Intelligence Platform  
**Technology Stack:** React 18 | Node.js + Express | Python Flask | MongoDB  

---

## Table of Contents

| # | Section | File |
|---|---|---|
| 1 | [Introduction](./01_introduction.md) | Motivation, Problem Statement, Objectives |
| 2 | [Requirement Analysis](./02_requirement_analysis.md) | Software, Hardware, Functional, Non-Functional |
| 3 | [UML Diagrams](./03_uml_diagrams.md) | Class, Use Case, Sequence, Schema, DFD |
| 4 | [Project Design & Development](./04_design_and_development.md) | Architecture, Module Design, Workflow |
| 5 | [Tools and Technologies](./05_tools_and_technologies.md) | React, Node, Flask, MongoDB, Chart.js, Git |
| 6 | [Testing](./06_testing.md) | Unit, Integration, System Testing, Tools |
| 7 | [User Guide](./07_user_guide.md) | Registration, Resume Upload, Fetch Jobs, Save Jobs |
| 8 | [Conclusion](./08_conclusion.md) | Summary, Challenges, Limitations, Future Work |
| 9 | [References](./09_references.md) | Academic papers, Documentation, Libraries |
| 10 | [Appendix](./10_appendix.md) | Full API reference, Env vars, Folder structure |

---

## Project Overview

JobScope is a real-time, personalised job aggregation and recommendation platform for the Indian job market.

### How It Works

```
Upload Resume → NLP extracts skills
      ↓
Click "Fetch Real Jobs"
      ↓
5 portals scraped in parallel using your resume keywords
(LinkedIn · Naukri · Indeed · Internshala · Remotive)
      ↓
TF-IDF ML engine ranks 60-100 raw jobs → top 40 returned
      ↓
Job cards displayed with match %, portal badge, recency
      ↓
Bookmark jobs → Saved Jobs tab (persists across sessions)
```

### Architecture

```
React Frontend (5173)  ←→  Express API (5000)  ←→  Flask ML (8000)
                                   ↕
                             MongoDB (27017)
```

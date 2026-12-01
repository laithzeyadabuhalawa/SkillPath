# 🎯 SkillPath

> **Bilingual (AR ⇄ EN) learning platform for building practical personal, social, and professional skills — guided by a seven-skill development framework.**

![Status](https://img.shields.io/badge/status-active-brightgreen)
![Language](https://img.shields.io/badge/i18n-Arabic%20%7C%20English-blue)
![Backend](https://img.shields.io/badge/backend-Node.js%2022.13%2B-339933?logo=node.js&logoColor=white)
![Database](https://img.shields.io/badge/database-SQLite-003B57?logo=sqlite&logoColor=white)
![AI](https://img.shields.io/badge/AI-Ollama-000000)
![Express](https://img.shields.io/badge/express-5.x-000000?logo=express)
![License](https://img.shields.io/badge/license-Private-lightgrey)

> 📚 **Inspired by:** *The 7 Habits of Highly Effective People* — Stephen R. Covey (first published 1998).

---

## 📑 Table of Contents

1. [Overview](#-overview)
2. [Sources & Attribution](#-sources--attribution)
3. [Tech Stack](#-tech-stack)
4. [Learning Framework](#-learning-framework)
5. [Learning Path](#-learning-path)
6. [Platform Features](#-platform-features)
7. [Current Feature Notes](#-current-feature-notes)
8. [Architecture](#-architecture)
9. [Project Structure](#-project-structure)
10. [Authentication Flow](#-authentication-flow)
11. [API Reference](#-api-reference)
12. [Database Schema](#-database-schema)
13. [Security Model](#-security-model)
14. [Rate Limits](#-rate-limits)
15. [Environment Variables](#-environment-variables)
16. [Getting Started](#-getting-started)
17. [Available Scripts](#-available-scripts)
18. [Configuration](#-configuration)
19. [Deployment](#-deployment)
20. [Data Retention](#-data-retention)
21. [Troubleshooting](#-troubleshooting)
22. [FAQ](#-faq)
23. [Roadmap](#-roadmap)
24. [Contributing](#-contributing)
25. [Changelog](#-changelog)

---

## 🌍 Overview

**SkillPath** is a bilingual Arabic–English learning platform that transforms a **seven-skill development framework** into a guided learning experience for everyday life, study, and work.

The seven-skill framework is **directly inspired by and derived from** the principles presented in **_The 7 Habits of Highly Effective People_** by **Stephen R. Covey**, first published in **1998**.

| Attribute | Value |
|---|---|
| 🌐 Languages | Arabic (RTL) · English (LTR) |
| 🎓 Framework | 7 skills · 3 stages |
| 📖 **Source** | **_The 7 Habits of Highly Effective People_** — Stephen R. Covey (1998) |
| 🤖 AI Coach | Ollama (server-configured) |
| 💾 Data | SQLite-backed accounts |
| 🖥️ Stack | Node.js 22.13+ · Express 5 · SQLite |
| 🎨 Frontend | Static HTML/CSS/JS served by backend |
| 🔒 Security | Helmet · CSP · Rate limiting · Bcrypt · HMAC |

```mermaid
mindmap
  root((SkillPath))
    Learn
      Skills Catalog
      Baseline Assessment
      Learning Path
      Practice Scenarios
    Track
      Progress Views
      Skill Passport
    Personalize
      Profile
      Appearance
      Language AR/EN
    Assist
      AI Coach
    Source
      The 7 Habits of Highly Effective People
      Stephen R. Covey
      1998

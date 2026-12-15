<div align="center">

<!-- ═══════════════ HERO ═══════════════ -->

```text
███████╗██╗  ██╗██╗██╗     ██╗     ██████╗  █████╗ ████████╗██╗  ██╗
██╔════╝██║ ██╔╝██║██║     ██║     ██╔══██╗██╔══██╗╚══██╔══╝██║  ██║
███████╗█████╔╝ ██║██║     ██║     ██████╔╝███████║   ██║   ███████║
╚════██║██╔═██╗ ██║██║     ██║     ██╔═══╝ ██╔══██║   ██║   ██╔══██║
███████║██║  ██╗██║███████╗███████╗██║     ██║  ██║   ██║   ██║  ██║
╚══════╝╚═╝  ╚═╝╚═╝╚══════╝╚══════╝╚═╝     ╚═╝  ╚═╝   ╚═╝   ╚═╝  ╚═╝
```

### 🎯 Bilingual · Bite-sized · Beautiful

**A bilingual (AR ⇄ EN) learning platform that turns a seven-skill framework into a guided learning experience for real life, study, and work.**

[![Status](https://img.shields.io/badge/status-active-brightgreen?style=for-the-badge)](#)
[![i18n](https://img.shields.io/badge/i18n-العربية%20%7C%20English-blue?style=for-the-badge)](#)
[![Node](https://img.shields.io/badge/Node.js-22.13%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](#)
[![Express](https://img.shields.io/badge/Express-5.x-000000?style=for-the-badge&logo=express&logoColor=white)](#)
[![SQLite](https://img.shields.io/badge/SQLite-WAL-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](#)
[![AI](https://img.shields.io/badge/AI-Ollama-000000?style=for-the-badge)](#)
[![License](https://img.shields.io/badge/license-Private-lightgrey?style=for-the-badge)](#)

**[📖 Overview](#-overview)** · **[🚀 Quick Start](#-quick-start)** · **[🧩 Framework](#-learning-framework)** · **[🔌 API](#-api-reference)** · **[🛡️ Security](#️-security-model)** · **[🌐 Deployment](#-deployment)**

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━◆━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

> 📚 **Inspired by:** *The 7 Habits of Highly Effective People* — Stephen R. Covey (first published 1998)

</div>

---

## 📑 Table of Contents

<details open>
<summary><b>Expand / collapse</b></summary>

| # | Section | # | Section |
|:-:|---|---:|:---|
| 1 | [🎯 Why SkillPath](#-why-skillpath) | 15 | [🔧 Environment Variables](#-environment-variables) |
| 2 | [🌍 Overview](#-overview) | 16 | [🚀 Getting Started](#-getting-started) |
| 3 | [📚 Sources & Attribution](#-sources--attribution) | 17 | [📜 Available Scripts](#-available-scripts) |
| 4 | [🛠️ Tech Stack](#️-tech-stack) | 18 | [⚙️ Configuration](#️-configuration) |
| 5 | [🧭 Learning Framework](#-learning-framework) | 19 | [🌐 Deployment](#-deployment) |
| 6 | [🛤️ Learning Path](#️-learning-path) | 20 | [💾 Data Retention](#-data-retention) |
| 7 | [✨ Platform Features](#-platform-features) | 21 | [🧪 Testing](#-testing) |
| 8 | [⚠️ Current Feature Notes](#️-current-feature-notes) | 22 | [♿ Accessibility](#-accessibility) |
| 9 | [🖼️ Screenshots](#️-screenshots) | 23 | [📊 Monitoring](#-monitoring) |
| 10 | [🏗️ Architecture](#️-architecture) | 24 | [🩺 Troubleshooting](#-troubleshooting) |
| 11 | [📁 Project Structure](#-project-structure) | 25 | [❓ FAQ](#-faq) |
| 12 | [🔐 Authentication Flow](#-authentication-flow) | 26 | [🗺️ Roadmap](#️-roadmap) |
| 13 | [🔌 API Reference](#-api-reference) | 27 | [🧠 Design Decisions](#-design-decisions) |
| 14 | [🗄️ Database Schema](#️-database-schema) | 28 | [🤝 Contributing](#-contributing) |

**Also:** [🛡️ Security Model](#️-security-model) · [⏱️ Rate Limits](#️-rate-limits) · [🔐 Security Disclosure](#-security-disclosure) · [📖 Glossary](#-glossary) · [📝 Changelog](#-changelog) · [📄 License](#-license) · [🙏 Acknowledgements](#-acknowledgements)

</details>

---

## 🎯 Why SkillPath

Most self-improvement content is **scattered**, **monolingual**, and **hard to act on**. SkillPath solves that:

| Problem | SkillPath's Answer |
|---|---|
| 📚 **Too much theory** | **7 focused skills**, **3 stages**, **1 guided path** |
| 🌐 **English-only content** | Native **Arabic (RTL) + English (LTR)** with runtime switch |
| 🤔 **No starting point** | **Baseline assessment** tells you where to begin |
| 📉 **No accountability** | **Progress tracking** + **Skill Passport** summary |
| 🧊 **Cold feedback** | **AI Coach** (Ollama) answers questions on demand |
| 🔒 **Cloud lock-in** | **Self-hosted** — SQLite + local Ollama, no third-party SaaS |
| 🧩 **No structure** | **Three developmental stages** mirror real growth |

```mermaid
quadrantChart
    title Why SkillPath — Design Priorities
    x-axis "Cold / Impersonal" --> "Warm / Guided"
    y-axis "Fragmented" --> "Cohesive"
    quadrant-1 "SkillPath"
    quadrant-2 "Theory-heavy"
    quadrant-3 "Noise"
    quadrant-4 "Friendly but shallow"
    "SkillPath": [0.85, 0.9]
    "SkillPath": [0.8, 0.85]
    "Self-help books": [0.35, 0.55]
    "Video courses": [0.6, 0.5]
    "AI chatbots": [0.7, 0.3]
    "Social feeds": [0.25, 0.15]
```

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
```

---

## 📚 Sources & Attribution

All concepts, skills, stages, and the underlying development framework presented on SkillPath are **sourced from and based on** the following work:

> ### 📖 _The 7 Habits of Highly Effective People_
>
> **Author:** Stephen R. Covey — **ستيفن كوفي**
>
> **First published:** 1998 — **نُشر لأول مرة عام 1998**

### Attribution Summary

| Field | Detail |
|---|---|
| 📕 **Book title (EN)** | *The 7 Habits of Highly Effective People* |
| 📘 **Book title (AR)** | *العادات السبع للناس الأكثر فعالية* |
| ✍️ **Author (EN)** | Stephen R. Covey |
| ✍️ **Author (AR)** | ستيفن كوفي |
| 📅 **First published** | 1998 |
| 🎯 **Usage in SkillPath** | Framework, skills, stages, learning philosophy |

### Ownership & Disclaimer

- SkillPath **does not claim ownership** of the seven-habits framework.
- The framework is presented for **educational and learning purposes**, with full credit attributed to the author.
- The **platform, interface, AI Coach, progress tracking, Skill Passport, and bilingual experience** are SkillPath's own original contributions.
- SkillPath is **not officially affiliated with, endorsed by, or published by** the author, his estate, or any rights holder.

```mermaid
flowchart LR
    A["📕 The 7 Habits of<br/>Highly Effective People<br/>(Stephen R. Covey, 1998)"]
    B["🧩 Seven-Skill<br/>Framework"]
    C["🚀 SkillPath Platform<br/>UI · AI Coach · Progress<br/>Skill Passport · i18n"]
    A -->|inspires & informs| B
    B -->|implemented in| C
    style A fill:#4F46E5,color:#fff
    style B fill:#F59E0B,color:#fff
    style C fill:#10B981,color:#fff
```

---

## 🛠️ Tech Stack

```mermaid
graph TB
    subgraph Frontend["🖥️ Frontend"]
        HTML[HTML5 + CSS3]
        JS[Vanilla JS]
        I18N[AR RTL · EN LTR]
    end

    subgraph Backend["⚙️ Backend — Node.js 22.13+"]
        EXP[Express 5]
        HEL[Helmet CSP]
        COMP[Compression]
        RL[express-rate-limit]
        MUL[Multer]
        SHRP[Sharp]
        BC[Bcrypt.js]
    end

    subgraph Data["💾 Data"]
        SQLITE[(SQLite · WAL mode)]
        UPL[Uploads · WebP]
    end

    subgraph AI["🤖 AI"]
        OLL[Ollama · llama3.2]
    end

    Frontend -->|HTTP/JSON| Backend
    Backend --> Data
    Backend --> AI
```

### Dependencies

| Package | Version | Purpose |
|---|---|:-:|---|
| `express` | ^5.1.0 | HTTP server & routing |
| `helmet` | ^8.1.0 | Security headers & CSP |
| `compression` | ^1.8.1 | Gzip responses |
| `express-rate-limit` | ^8.1.0 | Per-route rate limiting |
| `multer` | ^2.0.2 | File uploads |
| `sharp` | ^0.35.6 | Image processing (WebP) |
| `bcryptjs` | ^3.0.2 | Password hashing |
| `dotenv` | ^16.6.1 | Environment variables |
| `node:sqlite` | built-in | Database (experimental in Node 22) |

### Browser requirements

| Browser | Minimum |
|---|:-:|
| Chrome / Edge | Last 2 versions |
| Firefox | Last 2 versions |
| Safari | Last 2 versions |
| JavaScript | **Required** |
| Cookies | **Required** (session + trusted device) |

---

## 🧭 Learning Framework

> 📖 **Framework source:** Based on **_The 7 Habits of Highly Effective People_** by **Stephen R. Covey** (1998).

The framework covers **seven core skills** grouped into **three developmental stages**.

```mermaid
graph TD
    A[🎯 SkillPath Framework<br/>based on The 7 Habits<br/>Stephen R. Covey, 1998] --> B[Stage 1: Personal Independence]
    A --> C[Stage 2: Social Effectiveness]
    A --> D[Stage 3: Continuous Growth]

    B --> B1[1️⃣ Proactivity & Personal Responsibility]
    B --> B2[2️⃣ Strategic Planning & Goal Setting]
    B --> B3[3️⃣ Priorities & Time Management]

    C --> C1[4️⃣ Win-Win Thinking & Mutual Benefit]
    C --> C2[5️⃣ Effective Communication & Empathic Listening]
    C --> C3[6️⃣ Creative Collaboration & Teamwork]

    D --> D1[7️⃣ Self-Renewal & Continuous Growth]

    style A fill:#4F46E5,color:#fff
    style B fill:#10B981,color:#fff
    style C fill:#3B82F6,color:#fff
    style D fill:#F59E0B,color:#fff
```

### Skills → Stages → Covey Habits Matrix

| # | SkillPath Skill | Stage | Covey Habit (Inspiration) | Focus Area |
|:-:|---|---|---|---|
| 1 | Proactivity & Personal Responsibility | 🟢 Personal Independence | *Be Proactive* | Ownership, initiative |
| 2 | Strategic Planning & Goal Setting | 🟢 Personal Independence | *Begin with the End in Mind* | Direction, vision |
| 3 | Priorities & Time Management | 🟢 Personal Independence | *Put First Things First* | Execution, focus |
| 4 | Win-Win Thinking & Mutual Benefit | 🔵 Social Effectiveness | *Think Win-Win* | Collaboration mindset |
| 5 | Effective Communication & Empathic Listening | 🔵 Social Effectiveness | *Seek First to Understand, Then to Be Understood* | Interpersonal skills |
| 6 | Creative Collaboration & Teamwork | 🔵 Social Effectiveness | *Synergize* | Team performance |
| 7 | Self-Renewal & Continuous Growth | 🟠 Continuous Growth | *Sharpen the Saw* | Lifelong learning |

> 💡 The three stages correspond to Covey's **Private Victory** (habits 1–3 → independence), **Public Victory** (habits 4–6 → interdependence), and **Renewal** (habit 7 → continuous growth).

---

## 🛤️ Learning Path

```mermaid
flowchart LR
    S([👤 Learner]) --> A

    subgraph P1["🟢 Stage 1 — Personal Independence"]
        A[📊 Baseline<br/>Assessment] --> B[🧭 Explore<br/>Skills Catalog]
        B --> C[🎯 Follow<br/>Learning Path]
    end

    subgraph P2["🔵 Stage 2 — Social Effectiveness"]
        C --> D[🧪 Practice<br/>Scenarios]
        D --> E[💬 AI Coach<br/>Guidance]
    end

    subgraph P3["🟠 Stage 3 — Continuous Growth"]
        E --> F[📈 Track<br/>Progress]
        F --> G[📔 Skill<br/>Passport]
    end

    G --> R([🏆 Continuous<br/>Growth])

    style S fill:#4F46E5,color:#fff
    style R fill:#10B981,color:#fff
    style P1 fill:#ECFDF5,stroke:#10B981
    style P2 fill:#EFF6FF,stroke:#3B82F6
    style P3 fill:#FFFBEB,stroke:#F59E0B
```

### Journey at a Glance

```
  ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐   ┌──────────────┐
  │ 1. Baseline  │ → │ 2. Explore   │ → │ 3. Follow    │ → │ 4. Practice  │ → │ 5. Passport  │
  │  Assessment  │   │  Skills      │   │  Learning    │   │  Scenarios   │   │  & Progress  │
  └──────────────┘   └──────────────┘   └──────────────┘   └──────────────┘   └──────────────┘
       🟢                  🟢                  🟢                  🔵                  🟠
```

---

## ✨ Platform Features

| Feature | Purpose | Status |
|---|:-:|:-:|
| 📚 **Skills Catalog** | Browse all seven skills | ✅ |
| 📊 **Baseline Assessment** | Find a starting point | ✅ |
| 🛤️ **Learning Path** | Guided stage-by-stage journey | ✅ |
| 🧪 **Practice Scenarios** | Reflection-based practice | ✅ |
| 📈 **Progress Views** | Track skill completion | ✅ |
| 📔 **Skill Passport** | Printable summary of activity | ✅ |
| 👤 **Profile** | Account & preferences | ✅ |
| 🎨 **Appearance** | UI theme preferences | ✅ |
| 🌐 **Bilingual UI** | Arabic RTL / English LTR | ✅ |
| 🤖 **AI Coach** | Ollama-powered guidance | ✅ |
| 🖼️ **Avatar Upload** | Image upload (Sharp → WebP) | ✅ |
| 🏆 **Community Showcase** | Public completion highlights | ✅ |
| 👥 **Trainer Directory** | Directory of trainers | ⚠️ Not verified |
| 💳 **Paid Plans** | Payment & subscriptions | ❌ Not available |
| 📧 **Email Verification** | Production delivery | ⚠️ Requires provider |

**Legend:** ✅ Available · ⚠️ Partial / requires config · ❌ Not available

---

## ⚠️ Current Feature Notes

| Area | Current Behavior | Limitation |
|---|---|---|
| 🧪 **Practice Scenarios** | Support reflection | Choices **not saved** as progress |
| 📈 **Progress** | Records completion for **one skill** | No **dated history** · No **verified mastery** |
| 📔 **Skill Passport** | Summarizes saved activity | **Not** external certification |
| 👥 **Trainer Directory** | Lists trainers | Not **verified profiles** |
| 💳 **Payments** | None | **Not available** |
| 📧 **Email** | Dev: printed code | Production: **503** until provider |
| 🗑️ **Account Deletion** | Manual (DB) | No self-serve endpoint yet |

---

## 🖼️ Screenshots

> 📸 **Screenshots live in `Frontend/assets/images/screenshots/`.** Replace these placeholders with real captures.

| View | Preview |
|---|---|
| 🏠 Home | `![Home](./Frontend/assets/images/screenshots/home.png)` |
| 📚 Skills Catalog | `![Catalog](./Frontend/assets/images/screenshots/catalog.png)` |
| 🛤️ Learning Path | `![Learning Path](./Frontend/assets/images/screenshots/path.png)` |
| 📊 Baseline Assessment | `![Assessment](./Frontend/assets/images/screenshots/assessment.png)` |
| 📔 Skill Passport | `![Passport](./Frontend/assets/images/screenshots/passport.png)` |
| 🤖 AI Coach | `![AI Coach](./Frontend/assets/images/screenshots/coach.png)` |
| 🌐 Arabic (RTL) | `![Arabic](./Frontend/assets/images/screenshots/arabic.png)` |

---

## 🏗️ Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️ Client (Browser)"]
        UI[Frontend UI<br/>AR · EN]
    end

    subgraph Server["⚙️ Backend — Node.js 22.13+"]
        WEB[Express 5<br/>Static + API]
        AUTH[Auth · Sessions]
        COACH[AI Coach Proxy]
        UPLOAD[Avatar Pipeline<br/>Sharp → WebP]
    end

    subgraph Storage["💾 Storage"]
        DB[(SQLite WAL)]
        FILES[/Uploads/]
    end

    subgraph AI["🤖 AI Layer"]
        OLLAMA[Ollama · llama3.2]
    end

    UI -->|HTTP| WEB
    WEB --> AUTH
    WEB --> COACH
    WEB --> UPLOAD
    AUTH --> DB
    UPLOAD --> FILES
    COACH --> OLLAMA

    style Client fill:#EFF6FF,stroke:#3B82F6
    style Server fill:#ECFDF5,stroke:#10B981
    style Storage fill:#FFFBEB,stroke:#F59E0B
    style AI fill:#F5F3FF,stroke:#8B5CF6
```

### Request Lifecycle

```mermaid
sequenceDiagram
    participant B as Browser
    participant E as Express
    participant S as Sessions
    participant D as SQLite
    participant O as Ollama

    B->>E: GET /api/me (cookie)
    E->>E: X-Request-ID
    E->>E: Helmet · Compression
    E->>S: verify session
    S->>D: SELECT sessions
    D-->>S: session row
    S->>D: SELECT users
    D-->>S: user row
    S-->>E: req.user
    E->>D: SELECT user_data
    D-->>E: progress · prefs
    E-->>B: 200 JSON

    B->>E: POST /api/ai/chat
    E->>S: verify session
    E->>O: POST /v1/chat/completions
    O-->>E: reply
    E-->>B: 200 { reply }
```

### Deployment Topology

```
┌──────────────────────────────────────────────────────────────────────┐
│                         🌍 Public Internet                          │
└──────────────────────────────────────────────────────────────────────┘
                              │  HTTPS (443)
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│  ⚡ Reverse Proxy (Nginx / Caddy)  ·  TLS termination               │
└──────────────────────────────────────────────────────────────────────┘
                              │  HTTP (3000)
                              ▼
┌──────────────────────────────────────────────────────────────────────┐
│  ⚙️  Node.js 22.13+  ·  Express 5  ·  Helmet · Rate-limit           │
│  ┌───────────────┐  ┌───────────────┐  ┌──────────────────────┐     │
│  │  Static UI    │  │  Auth / API   │  │  AI Coach proxy      │     │
│  └───────────────┘  └───────────────┘  └──────────────────────┘     │
└──────────────────────────────────────────────────────────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐   ┌────────────────────┐   ┌────────────────────┐
│  💾 SQLite      │   │  🖼️ Data/Uploads/  │   │  🤖 Ollama         │
│  Data/*.db      │   │  (WebP avatars)    │   │  127.0.0.1:11434   │
└─────────────────┘   └────────────────────┘   └────────────────────┘
```

---

## 📁 Project Structure

```
skillpath/
├── start.js                  ← Launcher (health check + browser open)
├── package.json              ← Root workspace scripts
├── README.md                 ← This file
│
├── Backend/                  ← Node.js server
│   ├── server.js             ← Express app (auth, API, static)
│   ├── package.json          ← Backend deps
│   ├── node_modules/
│   └── README.md             ← Backend configuration
│
├── Frontend/                 ← Static UI (served by Express)
│   ├── Pages/
│   │   ├── home.html
│   │   ├── catalog.html
│   │   ├── trainers.html
│   │   ├── how.html
│   │   ├── pricing.html
│   │   ├── contact.html
│   │   └── 404.html
│   └── assets/
│       ├── images/
│       │   └── screenshots/  ← README previews
│       ├── css/
│       └── js/
│
├── Data/                     ← Runtime data
│   ├── SkillPath.db          ← SQLite database
│   ├── Uploads/              ← User avatars (WebP)
│   └── AI/
│       └── systemprompt.md   ← AI Coach system prompt
│
└── Securty/                  ← Secrets & config
    ├── .env                  ← Runtime secrets (do NOT commit)
    └── .env.example          ← Template
```

> ⚠️ **Security note:** The folder is named `Securty` (not `Security`) in the codebase — keep it as-is to match `server.js` and `start.js` imports.

### Files at a glance

| File | Role | ~Size |
|---|---|:-:|
| `start.js` | Boots backend, waits, opens browser | small |
| `Backend/server.js` | Express app, auth, API, static | **large** |
| `Frontend/Pages/*.html` | Static HTML pages | medium |
| `Frontend/assets/css/*` | Dark theme + responsive | medium |
| `Frontend/assets/js/*` | UI logic + API calls | medium |
| `Data/AI/systemprompt.md` | AI Coach prompt | small |

---

## 🔐 Authentication Flow

SkillPath uses **password + six-digit verification code** with a **30-day trusted device cookie**.

### Signup Flow

```mermaid
sequenceDiagram
    autonumber
    participant U as User
    participant E as Express
    participant D as SQLite
    participant L as Server Log

    U->>E: POST /api/auth/signup/request<br/>{email, name, password}
    E->>D: check email uniqueness
    E->>D: bcrypt hash password
    E->>D: INSERT verification_codes (signup)
    E->>L: log masked email + 6-digit code (DEV)
    E-->>U: { codeRequired: true }

    U->>E: POST /api/auth/verify-code<br/>{email, purpose: signup, code}
    E->>D: verify HMAC + attempts < 5
    E->>D: INSERT users
    E->>D: INSERT sessions
    E->>D: INSERT trusted_devices
    E-->>U: Set-Cookie: skillpath_session<br/>Set-Cookie: skillpath_device<br/>{ user }
```

### Login Flow

```mermaid
flowchart TD
    A([👤 Login]) --> B[POST /api/auth/login]
    B --> C{Password OK?}
    C -->|No| Z[401 INVALID_CREDENTIALS]
    C -->|Yes| D{Trusted device?}
    D -->|Yes| E[✅ Session issued<br/>no code needed]
    D -->|No| F[Send 6-digit code<br/>via log DEV / email PROD]
    F --> G[POST /api/auth/verify-code]
    G --> H{Code valid?}
    H -->|No| Z2[400 INVALID_CODE]
    H -->|Yes| E

    style A fill:#4F46E5,color:#fff
    style E fill:#10B981,color:#fff
    style Z fill:#EF4444,color:#fff
    style Z2 fill:#EF4444,color:#fff
```

### Cookies

| Cookie | Purpose | Duration | Flags |
|---|---|:-:|---|
| `skillpath_session` | Active session token | 30 days | HttpOnly · Secure (prod) · SameSite=Lax |
| `skillpath_device` | Trusted device (skip code) | 30 days | HttpOnly · Secure (prod) · SameSite=Lax |

> 💡 Logging out clears the **session** but retains the **device trust**, so re-login on the same browser only needs the password.

---

## 🔌 API Reference

All endpoints return JSON. Errors use `{ error: { code, message, requestId } }`.

### Public

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/healthz` | Liveness probe |
| `GET` | `/readyz` | Readiness (SQLite check) |
| `GET` | `/api/health` | Service health + AI config |
| `GET` | `/api/community/completions` | Public completions showcase |
| `GET` | `/robots.txt` | Crawler rules |
| `GET` | `/sitemap.xml` | Sitemap |

### Authentication

| Method | Endpoint | Body | Purpose |
|---|---|---|---|
| `POST` | `/api/auth/signup/request` | email, name, password | Request signup code |
| `POST` | `/api/auth/login` | email, password | Initiate login |
| `POST` | `/api/auth/verify-code` | email, purpose, code | Verify code → session |
| `POST` | `/api/auth/password/reset/request` | email | Request reset |
| `POST` | `/api/auth/logout` | — | End session |
| `POST` | `/api/auth/logout-other-sessions` | — | Revoke all others |

### User (Auth required)

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/api/me` | Current user + data |
| `PATCH` | `/api/me/profile` | Update profile fields |
| `POST` | `/api/me/email/change/request` | Request email change |
| `POST` | `/api/me/email/change/verify` | Verify new email |
| `PUT` | `/api/me/data` | Save progress/prefs |
| `POST` | `/api/me/avatar` | Upload avatar (multipart) |
| `GET` | `/uploads/:filename` | Serve own avatar |

### AI

| Method | Endpoint | Body | Purpose |
|---|---|---|---|
| `POST` | `/api/ai/chat` | `{ message }` (≤ 8,000 chars) | AI Coach reply |

### Supported data keys (`PUT /api/me/data`)

| Key | Purpose |
|---|---|
| `sp-prog` | Learning progress |
| `sp-prefs` | UI preferences |
| `sp-msgs` | Practice messages |
| `sp-coach` | AI Coach history |

### 📋 curl examples

**Signup — request code**
```bash
curl -X POST http://localhost:3000/api/auth/signup/request \
  -H "Content-Type: application/json" \
  -d '{"email":"me@example.com","name":"Laith","password":"CorrectHorseBatteryStaple!"}'
```

**Verify code → receive session cookie**
```bash
curl -i -X POST http://localhost:3000/api/auth/verify-code \
  -H "Content-Type: application/json" \
  -c cookies.txt \
  -d '{"email":"me@example.com","purpose":"signup","code":"123456"}'
```

**Fetch current user**
```bash
curl http://localhost:3000/api/me -b cookies.txt
```

**Save progress**
```bash
curl -X PUT http://localhost:3000/api/me/data \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"key":"sp-prog","value":{"skill1":true,"skill2":false}}'
```

**Ask the AI Coach**
```bash
curl -X POST http://localhost:3000/api/ai/chat \
  -b cookies.txt \
  -H "Content-Type: application/json" \
  -d '{"message":"How do I start with habit 3?"}'
```

**Upload avatar**
```bash
curl -X POST http://localhost:3000/api/me/avatar \
  -b cookies.txt \
  -F "avatar=@./me.jpg"
```

---

## 🗄️ Database Schema

```mermaid
erDiagram
    users ||--o{ sessions : has
    users ||--o{ trusted_devices : has
    users ||--o{ user_data : owns
    users ||--o{ uploads : owns

    users {
        TEXT id PK
        TEXT email UK
        TEXT name
        TEXT role
        TEXT domain
        TEXT profile_json
        TEXT password_hash
        TEXT created_at
        TEXT updated_at
    }

    sessions {
        TEXT token_hash PK
        TEXT user_id FK
        INTEGER expires_at
        INTEGER created_at
    }

    trusted_devices {
        TEXT token_hash PK
        TEXT user_id FK
        TEXT label
        INTEGER expires_at
        INTEGER last_seen_at
        INTEGER created_at
    }

    verification_codes {
        TEXT email PK
        TEXT purpose PK
        TEXT code_hash
        TEXT payload_json
        INTEGER attempts
        INTEGER expires_at
        INTEGER created_at
    }

    user_data {
        TEXT user_id PK
        TEXT data_key PK
        TEXT value_json
        TEXT updated_at
    }

    uploads {
        TEXT id PK
        TEXT user_id FK
        TEXT filename UK
        TEXT mime_type
        TEXT created_at
    }
```

### Database pragmas

```sql
PRAGMA journal_mode = WAL;      -- concurrent reads + writes
PRAGMA foreign_keys = ON;       -- referential integrity
PRAGMA busy_timeout = 5000;     -- 5s lock wait
```

### Automatic cleanup (hourly)

- Expired `sessions`
- Expired `trusted_devices`
- Expired `verification_codes`

### Backup & restore

```bash
# Backup (SQLite WAL safe — copies db + wal + shm)
sqlite3 Data/SkillPath.db ".backup 'backup-$(date +%F).db'"

# Restore
sqlite3 Data/SkillPath.db ".restore 'backup-2025-01-01.db'"

# Or archive the whole Data folder (recommended for uploads too)
tar czf skillpath-data-$(date +%F).tar.gz Data/
```

> 🔐 **Encrypt backups at rest.** The database contains personal data (emails, names, hashed passwords, progress).

---

## 🛡️ Security Model

```mermaid
mindmap
  root((Security))
    Headers
      Helmet CSP
      X-Content-Type-Options
      Frame-Ancestors none
    Auth
      Bcrypt cost 12
      HMAC-SHA256 tokens
      Timing-safe compare
      Attempts limit 5
    Sessions
      HttpOnly cookies
      Secure in prod
      SameSite Lax
    Origin
      POST/PUT/DELETE origin check
      APP_ORIGIN in prod
    Rate Limits
      Auth 15/15min
      AI 12/min
      Upload 30/hr
      Write 120/15min
    Uploads
      Magic-byte validation
      Sharp re-encode to WebP
      Owner-only serving
    Input
      JSON body limit 256KB
      Data payload limit 200KB
      Upload limit 5MB
    Secrets
      SESSION_SECRET 32+ chars
      OTP_SECRET 32+ chars
      Env-only (never to browser)
```

### Content Security Policy

```
default-src 'self'
script-src 'self'
style-src 'self' 'unsafe-inline' https://fonts.googleapis.com
font-src 'self' https://fonts.gstatic.com data:
img-src 'self' data: blob:
connect-src 'self'
frame-ancestors 'none'
object-src 'none'
```

---

## ⏱️ Rate Limits

| Route group | Window | Limit | Applies to |
|---|:-:|:-:|---|
| Auth | 15 min | 15 | signup, login, verify, reset |
| AI Coach | 1 min | 12 | `/api/ai/chat` |
| Uploads | 1 hr | 30 | avatar uploads |
| Writes | 15 min | 120 | profile, data, etc. |
| Community | 15 min | 90 | `/api/community/completions` |

Rate-limited responses return `429 RATE_LIMITED`.

---

## 🔧 Environment Variables

Configured in `Securty/.env`:

| Variable | Required | Default | Purpose |
|---|:-:|---|---|
| `PORT` | — | `3000` | HTTP port |
| `HOST` | — | `0.0.0.0` | Bind address |
| `NODE_ENV` | Prod | — | `production` enables strict mode |
| `APP_ORIGIN` | **Prod** | — | HTTPS public origin (no path) |
| `TRUST_PROXY` | Prod | — | `1` when behind reverse proxy |
| `SESSION_SECRET` | **Prod** | dev default | HMAC key for sessions (32+ chars) |
| `OTP_SECRET` | **Prod** | dev default | HMAC key for OTP codes (32+ chars) |
| `SKILLPATH_URL` | — | `http://localhost:PORT` | URL opened by `start.js` |
| `OLLAMA_BASE_URL` | — | `http://127.0.0.1:11434` | Ollama endpoint |
| `OLLAMA_MODEL` | — | `llama3.2` | Model name |
| `OLLAMA_API_KEY` | — | — | Bearer auth for remote Ollama |

### Example `.env`

```env
PORT=3000
HOST=0.0.0.0
NODE_ENV=development

SESSION_SECRET=replace-with-32-plus-random-characters
OTP_SECRET=replace-with-32-plus-random-characters

OLLAMA_BASE_URL=http://127.0.0.1:11434
OLLAMA_MODEL=llama3.2
# OLLAMA_API_KEY=
```

> 🔐 **Production:** Startup **rejects** missing or non-HTTPS `APP_ORIGIN`, and rejects short/predictable secrets.

### Generate strong secrets

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

---

## 🚀 Getting Started

```mermaid
flowchart LR
    A([📦 Clone repo]) --> B[📥 npm run install:backend]
    B --> C[▶️ npm start]
    C --> D{Health check}
    D -->|Running| E[🌐 Open browser]
    D -->|Not running| F[🖥️ Spawn server]
    F --> G[⏳ Wait ≤ 20s]
    G -->|Ready| E
    G -->|Timeout| X[❌ Exit 1]
    E --> H[⏹️ Ctrl + C to stop]

    style A fill:#4F46E5,color:#fff
    style E fill:#10B981,color:#fff
    style X fill:#EF4444,color:#fff
```

### Prerequisites

| Requirement | Minimum |
|---|:-:|
| **Node.js** | **22.13+** (uses built-in `node:sqlite`) |
| **OS** | macOS · Linux · Windows |
| **Ollama** | Optional — required only for AI Coach |

### Quick Start

```bash
# 1. Clone
git clone <your-repo-url> skillpath
cd skillpath

# 2. Install backend deps
npm run install:backend

# 3. Start (health-check + browser opens)
npm start
```

> ✅ `start.js` **checks health**, **starts the server** if needed, **waits up to 20s**, and **opens the browser**.
> 🛰️ On startup the server prints LAN URLs you can open from other devices.
> ⏹️ Press `Ctrl + C` to stop.

### Server only (no browser)

```bash
npm run start:server
```

### Start Ollama (optional, for AI Coach)

```bash
# Install once
curl -fsSL https://ollama.com/install.sh | sh

# Pull the default model
ollama pull llama3.2

# Ollama runs on http://127.0.0.1:11434
ollama list
```

---

## 📜 Available Scripts

### From the repository root

| Command | Action |
|---|---|
| `npm start` | Launch `start.js` (health check + browser) |
| `npm run start:server` | Run backend server only |
| `npm run install:backend` | Install backend dependencies |
| `npm run dev` | Backend in dev mode |

### From `Backend/`

| Command | Action |
|---|---|
| `npm start` | Run server only |
| `npm run dev` | Dev mode |

---

## ⚙️ Configuration

| Component | Details |
|---|---|
| 🖥️ **Backend** | Express 5 · serves frontend + API |
| 💾 **Data Storage** | SQLite (`Data/SkillPath.db`) · WAL mode |
| 🖼️ **Uploads** | `Data/Uploads/` · WebP · max 512×512 · q82 |
| 🤖 **AI Coach** | Ollama model · system prompt in `Data/AI/systemprompt.md` |
| 📧 **Email** | Production requires provider (dev prints codes) |
| 🌐 **i18n** | Arabic (RTL) & English (LTR) |

> 📖 See `Backend/README.md` for detailed server configuration.

---

## 🌐 Deployment

### Production checklist

```mermaid
flowchart TD
    A([🚀 Deploy]) --> B[Node.js 22.13+]
    B --> C[Set NODE_ENV=production]
    C --> D[APP_ORIGIN=https://...]
    D --> E[Strong SESSION_SECRET + OTP_SECRET]
    E --> F[TRUST_PROXY=1 behind HTTPS proxy]
    F --> G[Persistent disk for Data/]
    G --> H[Configure Ollama endpoint]
    H --> I[Integrate email provider]
    I --> J[Backups + encryption at rest]
    J --> K[External monitoring]
    K --> L([✅ Live])

    style A fill:#4F46E5,color:#fff
    style L fill:#10B981,color:#fff
```

### Required for production

- ✅ `NODE_ENV=production`
- ✅ `APP_ORIGIN` = public HTTPS origin (no path)
- ✅ `SESSION_SECRET` + `OTP_SECRET` — 32+ random characters
- ✅ `TRUST_PROXY=1` (if behind proxy)
- ✅ Persistent disk for `Data/`
- ✅ HTTPS reverse proxy (Nginx/Caddy)
- ✅ Email provider integration (auth codes)
- ✅ Encrypted backups
- ✅ External monitoring

### Health endpoints

| Endpoint | Purpose | Auth |
|---|---|:-:|
| `/healthz` | Liveness | ❌ |
| `/readyz` | SQLite readiness | ❌ |
| `/api/health` | Service + AI status | ❌ |

### Option A — PM2 (bare-metal)

```bash
npm install -g pm2
pm2 start Backend/server.js --name skillpath --env production
pm2 save
pm2 startup
```

### Option B — systemd

```ini
# /etc/systemd/system/skillpath.service
[Unit]
Description=SkillPath
After=network.target

[Service]
Type=simple
User=skillpath
WorkingDirectory=/opt/skillpath/Backend
ExecStart=/usr/bin/node server.js
Restart=on-failure
EnvironmentFile=/opt/skillpath/Securty/.env

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl enable --now skillpath
```

### Option C — Docker

```dockerfile
# Dockerfile
FROM node:22.13-alpine
WORKDIR /app

COPY Backend/package*.json ./
RUN npm ci --omit=dev

COPY Backend ./Backend
COPY Frontend ./Frontend
COPY Data ./Data

ENV NODE_ENV=production
EXPOSE 3000

CMD ["node", "Backend/server.js"]
```

```yaml
# docker-compose.yml
services:
  skillpath:
    build: .
    ports:
      - "3000:3000"
    env_file:
      - ./Securty/.env
    volumes:
      - skillpath-data:/app/Data
    restart: unless-stopped

volumes:
  skillpath-data:
```

> ⚠️ Ollama typically runs **outside** the container. Point `OLLAMA_BASE_URL` at the host (e.g. `http://host.docker.internal:11434` on Docker Desktop).

### Option D — Nginx reverse proxy (reference)

```nginx
server {
    listen 443 ssl http2;
    server_name skillpath.example.com;

    ssl_certificate     /etc/letsencrypt/live/skillpath.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/skillpath.example.com/privkey.pem;

    client_max_body_size 6m;

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 💾 Data Retention

| Store | Data | Retention |
|---|---|---|
| `users` | Name, email, role, domain, profile, bcrypt hash | Until account deletion |
| `user_data` | Progress, prefs, messages, coach | Until removed |
| `sessions` / `trusted_devices` | Token hashes, timestamps | Expired rows purged hourly |
| `verification_codes` | Email, HMAC code hash, payload | 10-min expiry · hourly purge |
| `Data/Uploads/` | Avatars (WebP) | Until removed |

> ⚠️ **No column encryption and no encrypted backups** in the current setup — treat the database and uploads as **personal data** and use encrypted deployment storage.

---

## 🧪 Testing

| Layer | How to test |
|---|---|
| 🔌 **API** | `curl` examples in [API Reference](#-api-reference) |
| 🌐 **Health** | `curl http://localhost:3000/healthz` · `/readyz` · `/api/health` |
| 🖥️ **UI** | Manual walk-through in **AR** + **EN** at desktop + mobile widths |
| 🤖 **AI Coach** | `curl -X POST /api/ai/chat -b cookies.txt -d '{"message":"hi"}'` |
| 🔐 **Auth** | Sign up → verify code → `/api/me` → logout → re-login with device trust |
| 🖼️ **Uploads** | Upload JPG/PNG/WebP/GIF ≤ 5 MB → confirm WebP output |
| 🛡️ **Security** | Trigger 429 · confirm CSP · verify origin checks on POST/PUT/DELETE |

> 🧭 **No automated test suite yet** — see [Roadmap](#️-roadmap).

---

## ♿ Accessibility

SkillPath targets **WCAG 2.2 AA**:

| Area | Implementation |
|---|---|
| 🎨 **Contrast** | Dark theme tuned for AA body contrast |
| ⌨️ **Keyboard** | Full navigation without mouse |
| 🏷️ **Labels** | Form fields labelled; buttons have accessible names |
| 🌐 **i18n** | `lang` + `dir` attributes on `<html>` |
| 🎯 **Focus** | Visible focus rings |
| 🖼️ **Images** | Alt text on decorative and informative images |
| 🧭 **Landmarks** | Header, main, nav, footer |

> ♿ **Contributing:** verify AR + EN, keyboard-only, and mobile widths before opening a PR.

---

## 📊 Monitoring

### Health endpoints

```bash
curl -sf http://localhost:3000/healthz && echo "UP"
curl -sf http://localhost:3000/readyz  && echo "READY"
curl -sf http://localhost:3000/api/health | jq
```

### Logs

- `start.js` prints startup URLs, health probes, and spawned-server output.
- `Backend/server.js` logs request IDs, auth events (masked), and errors.
- **Verification codes** are logged in **development** as structured JSON with a masked email — never in production.

### What to watch

| Signal | Why |
|---|---|
| 🔴 `/healthz` failures | Server down |
| 🟡 `/readyz` failures | SQLite lock or disk issue |
| 📈 429 spikes | Rate-limit hit — possible abuse |
| 🖼️ Upload errors | Sharp failure or invalid files |
| 🤖 502/504 on `/api/ai/chat` | Ollama unreachable |
| 🗄️ Disk usage of `Data/` | SQLite WAL + uploads growth |

### Suggested tooling

- **Uptime:** UptimeRobot / Better Stack / Healthchecks.io → `/healthz`
- **Metrics:** `pm2 monit` · `docker stats` · `htop`
- **Logs:** `journalctl -u skillpath -f` (systemd) · `pm2 logs` · `docker compose logs -f`

---

## 🩺 Troubleshooting

<details>
<summary>❌ "Backend packages are not installed yet"</summary>

Run `npm run install:backend` once from the repository root, then `npm start` again.

</details>

<details>
<summary>❌ "SkillPath did not become ready within 20 seconds"</summary>

Check the server output above. Verify:

- `PORT` is not in use: `lsof -i :3000` (macOS/Linux)
- `Data/` is writable
- Node version is **22.13+**: `node --version`

</details>

<details>
<summary>❌ "Set APP_ORIGIN to the public HTTPS origin"</summary>

In production you must define `APP_ORIGIN` without path. Example:

```env
APP_ORIGIN=https://skillpath.example.com
```

</details>

<details>
<summary>❌ "Set strong SESSION_SECRET and OTP_SECRET values"</summary>

Generate 32+ random chars. Example:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

</details>

<details>
<summary>❌ AI Coach returns 502 / 504</summary>

- Check `OLLAMA_BASE_URL` is reachable: `curl http://127.0.0.1:11434/api/tags`
- Verify model exists: `ollama list`
- Pull the model if missing: `ollama pull llama3.2`

</details>

<details>
<summary>❌ Verification code not received</summary>

In **development**, the code is printed to server logs as a structured JSON entry with masked email. In **production**, you must configure an email provider first (currently returns `503`).

</details>

<details>
<summary>❌ Upload returns "not a valid image"</summary>

Supported formats: **JPG, PNG, WebP, GIF** · Max **5 MB**. The server validates magic bytes and re-encodes with Sharp.

</details>

<details>
<summary>❌ Session expired</summary>

Sessions last **30 days**. The **trusted device** cookie also lasts 30 days, so re-login only requires the password on the same browser.

</details>

<details>
<summary>❌ 429 RATE_LIMITED</summary>

You've exceeded the per-route limit — see [Rate Limits](#️-rate-limits). Wait for the window to reset (usually 1–15 min).

</details>

<details>
<summary>❌ Docker container can't reach Ollama</summary>

Ollama runs on the host. Set `OLLAMA_BASE_URL=http://host.docker.internal:11434` (Docker Desktop) or use your host's LAN IP.

</details>

---

## ❓ FAQ

<details>
<summary>Is SkillPath officially affiliated with Stephen Covey?</summary>

**No.** SkillPath is an independent educational platform inspired by *The 7 Habits of Highly Effective People*. It is not endorsed by, published by, or affiliated with the author, his estate, or rights holders.

</details>

<details>
<summary>What language does the platform support?</summary>

**Arabic (RTL)** and **English (LTR)**. Users can switch at runtime.

</details>

<details>
<summary>Which AI model powers the coach?</summary>

An **Ollama** model (default: `llama3.2`). It's fully configurable server-side via `OLLAMA_MODEL`.

</details>

<details>
<summary>Where is my data stored?</summary>

In a **local SQLite database** (`Data/SkillPath.db`). Nothing is sent to third-party services except AI prompts to your configured Ollama endpoint.

</details>

<details>
<summary>Can I self-host?</summary>

**Yes.** SkillPath runs entirely on your own Node.js server. See [Deployment](#-deployment).

</details>

<details>
<summary>How do I reset my password?</summary>

Use `POST /api/auth/password/reset/request` → receive code → `POST /api/auth/verify-code` with `purpose: password_reset` and `newPassword`. Password reset invalidates all sessions and device trust.

</details>

<details>
<summary>Why is production email disabled?</summary>

An email provider must be integrated. Until then, production auth returns `503 CODE_DELIVERY_UNAVAILABLE` — this is **intentional fail-closed behavior**.

</details>

<details>
<summary>Is my password stored in plaintext?</summary>

**No.** Passwords are hashed with **bcryptjs** (cost 12). Verification codes are **HMAC-SHA256** hashed.

</details>

<details>
<summary>Can I export my data?</summary>

Not built-in yet — you can read from `Data/SkillPath.db` (tables: `users`, `user_data`) or use the API (`GET /api/me`).

</details>

<details>
<summary>Does it work offline?</summary>

The **UI and API** work on your LAN without internet. The **AI Coach** needs Ollama running locally (no internet required if the model is pulled).

</details>

---

## 🗺️ Roadmap

```mermaid
timeline
    title SkillPath Roadmap
    section Now
        Bilingual UI : ✅ Done
        AI Coach : ✅ Done
        Skill Passport : ✅ Done
        Avatar uploads : ✅ Done
    section Next
        Email provider : 📧 Planned
        Dated activity history : 📅 Planned
        Practice choice persistence : 💾 Planned
        Verified mastery score : 🎯 Planned
        Automated test suite : 🧪 Planned
    section Later
        Self-serve account deletion : 🗑️ Planned
        Trainer verification : 👥 Planned
        Paid plans : 💳 Planned
        Mobile app : 📱 Exploring
        Data export : 📦 Planned
```

---

## 🧠 Design Decisions

<details>
<summary><b>Why SQLite (not Postgres)?</b></summary>

Single-file, zero-ops, WAL mode gives concurrent reads — perfect for a self-hosted learning platform. Easy backups (`.backup`), easy migrations.

</details>

<details>
<summary><b>Why HMAC-hashed tokens (not JWT)?</b></summary>

Server-side sessions are **revocable** and **simple**. The token is opaque, hashed at rest, and expires on a schedule — no key-rotation drama.

</details>

<details>
<summary><b>Why a trusted-device cookie?</b></summary>

The 6-digit code adds friction. Re-prompting only on **new devices** balances security with usability.

</details>

<details>
<summary><b>Why Ollama for the AI Coach?</b></summary>

Local, private, and server-configurable — no API keys required to run, no prompt data leaves your machine.

</details>

<details>
<summary><b>Why Sharp → WebP for avatars?</b></summary>

Smaller files, consistent format, strips metadata, validates magic bytes. Prevents common upload-based attacks.

</details>

<details>
<summary><b>Why static HTML/CSS/JS (no React)?</b></summary>

Zero build step, tiny attack surface, instant deploys. Fits a **learning platform** where content matters more than component churn.

</details>

---

## 🤝 Contributing

Contributions are welcome! Please:

1. **Fork** the repository
2. **Create a branch**: `git checkout -b feature/your-feature`
3. **Follow the code style** (existing `"use strict"` + comment conventions)
4. **Test locally** with `npm start`
5. **Open a PR** describing the change and any security implications

### Guidelines

- 🔐 Never commit `Securty/.env` or `Data/`
- 🧪 Test both **AR** and **EN** UI states
- 📱 Verify mobile and desktop layouts
- ♿ Preserve WCAG 2.2 AA (contrast, labels, keyboard)
- 📝 Update `Backend/README.md` when changing routes or env vars
- 🧭 Keep PRs small and focused — one concern per PR

### Commit message convention

```
<type>(<scope>): <short description>

feat(api): add /api/me/data validation
fix(auth): prevent OTP replay after window
docs(readme): add curl examples
chore(deps): bump express to 5.1.x
```

---

## 🔐 Security Disclosure

Please **do not open public issues** for security vulnerabilities.

- 📧 Email the maintainer directly (see the repo owner profile)
- 🕒 Expect a reply within **72 hours**
- 🚫 Please do not publicly disclose until a fix is released
- 🙏 Credit will be given in the changelog (unless you prefer anonymity)

---

## 📖 Glossary

| Term | Meaning |
|---|---|
| **Skill** | One of the seven core capabilities in the SkillPath framework |
| **Stage** | A developmental phase grouping related skills (1–3) |
| **Skill Passport** | Printable summary of a user's activity and progress |
| **Trusted device** | A browser that skips the 6-digit code on login |
| **AI Coach** | An Ollama-backed conversational assistant |
| **`sp-prog`** | `user_data` key storing learning progress |
| **`sp-prefs`** | `user_data` key storing UI preferences |
| **WAL** | SQLite Write-Ahead Log — concurrent read mode |
| **HMAC** | Hash-based message authentication code (used for tokens & OTP) |

---

## 📝 Changelog

### v1.0.0 — Current

- 🎉 Initial release
- 🌐 Bilingual UI (AR RTL / EN LTR)
- 📚 7-skill framework · 3 stages
- 🤖 Ollama AI Coach
- 📊 Baseline assessment · learning path · progress
- 📔 Printable Skill Passport
- 🖼️ Avatar upload (Sharp → WebP)
- 🏆 Community showcase
- 🔐 Password + OTP + trusted-device auth
- 🛡️ Helmet · CSP · rate limits · origin checks

---

## 🧩 Quick Reference

```mermaid
quadrantChart
    title SkillPath — Feature Maturity
    x-axis "Not Started" --> "Mature"
    y-axis "Low Impact" --> "High Impact"
    quadrant-1 "Invest Next"
    quadrant-2 "Core Strength"
    quadrant-3 "Monitor"
    quadrant-4 "Quick Wins"
    "Skills Catalog": [0.9, 0.85]
    "Learning Path": [0.85, 0.9]
    "AI Coach": [0.7, 0.8]
    "Baseline Assessment": [0.75, 0.7]
    "Progress Views": [0.6, 0.65]
    "Skill Passport": [0.55, 0.6]
    "Trainer Directory": [0.3, 0.5]
    "Payments": [0.05, 0.4]
    "Email Verification": [0.2, 0.7]
```

---

## 📄 License

```
SkillPath — Copyright © 2025 — All Rights Reserved
```

**License type:** Private (see repository owner)

- ✅ Personal and educational use
- ⚠️ Commercial redistribution requires **written permission**
- 📖 The underlying *seven-habits* framework is **owned by its respective rights holder** — see [Sources & Attribution](#-sources--attribution)

---

## 🙏 Acknowledgements

<div align="center">

### 📖 Primary Source

**_The 7 Habits of Highly Effective People_**

**العادات السبع للناس الأكثر فعالية**

✍️ **Stephen R. Covey — ستيفن كوفي**

📅 **First published in 1998 — نُشر لأول مرة عام 1998**

</div>

```
Covey, Stephen R.
The 7 Habits of Highly Effective People.
First published in 1998.
```

**Also thanks to:**

- 🌐 **Node.js** — for the built-in `node:sqlite`
- ⚡ **Express** — for the minimal, stable routing
- 🛡️ **Helmet** — for sane defaults
- 🖼️ **Sharp** — for reliable image processing
- 🤖 **Ollama** — for making local AI accessible

**Disclaimer:** SkillPath is an **independent educational platform** inspired by the principles of *The 7 Habits of Highly Effective People*. It is **not officially affiliated with, endorsed by, or published by** the author, his estate, or any rights holder. The framework is presented for **educational and personal-development purposes** only.

---

<div align="center">

```text
  ╭──────────────────────────────────────────────────────╮
  │                                                      │
  │   Seven skills. Three stages. One guided path.      │
  │                                                      │
  │   🌐  العربية · English                              │
  │   🤖  AI Coach     ·  📔 Skill Passport              │
  │   🛡️  Secure       ·  🏠 Self-hosted                 │
  │                                                      │
  ╰──────────────────────────────────────────────────────╯
```

**[⬆ Back to top](#-skillpath)**

*Made with ❤️ · Inspired by Stephen R. Covey (1998)*

</div>

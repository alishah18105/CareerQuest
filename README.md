<div align="center">

# CareerQuest

### Track. Improve. Achieve.

**Your all-in-one AI-powered career management workspace.**

Organize your job search, strengthen your resume, prepare for interviews, and turn everyday career activities into meaningful progress.

[![Live Demo](https://img.shields.io/badge/Explore_Live_Demo-6D4AFF?style=for-the-badge)](https://careerquest-1b3cb.web.app/)
![Version](https://img.shields.io/badge/Version-2.0.0-6D4AFF?style=for-the-badge)
![Firebase Hosting](https://img.shields.io/badge/Deployed_on-Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![Google Gemini](https://img.shields.io/badge/Google_Gemini-4285F4?style=flat-square&logo=googlegemini&logoColor=white)

[Overview](#about-careerquest) · [Features](#key-features) · [Tech Stack](#technology-stack) · [Architecture](#system-architecture) · [Getting Started](#getting-started)

</div>

---

## About CareerQuest

Managing a job search often means juggling multiple job boards, spreadsheets, resumes, reminders, and AI tools. CareerQuest brings them together in one intuitive workspace.

Designed for students, graduates, and job seekers, CareerQuest combines application tracking, AI-powered career guidance, resume improvement, actionable analytics, and gamified progress to make the career journey more organized and purposeful.

> **One workspace for every step of your career journey — from discovering an opportunity to receiving an offer.**

### Explore the live application

Visit **[CareerQuest](https://careerquest-1b3cb.web.app/)** and select **Explore Interactive Demo** to experience the platform without creating an account.

The guest workspace includes fictional applications and clearly labeled prerecorded AI examples. Sign in to access live AI functionality and save your personal career progress.

## Key Features

| Feature | What it offers |
| :--- | :--- |
| **Overview Dashboard** | Application KPIs, activity trends, today's priorities, follow-up reminders, and career momentum. |
| **Application Management** | Six-stage Kanban board (Saved, Applied, Screening, Interview, Offer, Rejected), search, filters, status history, and follow-ups. |
| **Smart Job Import** | Extract structured details from pasted job advertisements using Gemini; review and edit before saving. |
| **AI Career Coach** | Streaming AI responses, persistent conversations, cover letter assistance, interview preparation, follow-up drafting, skill gap analysis, learning roadmaps, and career strategy. |
| **AI Resume Lab** | PDF or text input, job-specific matching, general resume reviews, actionable suggestions, five AI improvement tools, saved analysis history, and downloadable PDF reports. |
| **Advanced Analytics** | Application trends, conversion metrics, source effectiveness, activity heatmaps, response-time estimates, application aging, and CSV/PDF reports. |
| **Goals & Achievements** | Eight career levels, XP, daily and weekly quests, streaks, achievement milestones, and progress history. |
| **Career Calendar** | Month, week, and agenda views for interviews, deadlines, and follow-ups, with ICS export. |
| **Notification Center** | In-app reminders, unread counts, read/dismiss controls, and notification preferences. |
| **Settings & Data** | Profile, goals, light/dark/system themes, privacy information, and personal CSV/JSON exports. |
| **Interactive Guest Demo** | Isolated fictional records, interactive workflows, and clearly labeled prerecorded AI examples without registration. |

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | React, JavaScript, Vite, Tailwind CSS |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| AI Integration | Firebase AI Logic, Google Gemini |
| Application Security | Firebase App Check, reCAPTCHA Enterprise |
| Data Visualization | Recharts |
| Reports & Exports | jsPDF, CSV, JSON, iCalendar (ICS) |
| Testing | Node.js test scripts, Firestore Emulator, oxlint |
| Deployment | Firebase Hosting |

## System Architecture

CareerQuest uses a modular React architecture with Firebase-managed authentication and cloud persistence. A dedicated AI service layer handles Gemini requests, while the isolated guest adapter provides an interactive demonstration without accessing account data or invoking live AI services.

```mermaid
flowchart TD
    H[Firebase Hosting] --> UI[React Application]
    UI --> C[Application Context and Services]
    C --> G[Guest Demo Adapter]
    G --> L[Isolated Browser Storage]
    G --> S[Prerecorded AI Samples]
    C --> A[Firebase Authentication]
    C --> F[Cloud Firestore]
    C --> AI[AI Service Layer]
    C --> R[Local Reports and Exports]
    AC[Firebase App Check] --> AI
    AI --> FL[Firebase AI Logic]
    FL --> M[Google Gemini]
    F --> U[User-scoped Documents]

    classDef primary fill:#6D4AFF,stroke:#6D4AFF,color:#fff
    class UI,C primary
```

## Getting Started

### Prerequisites

- Node.js and npm (use a Node.js version compatible with the installed Vite version)
- A Firebase project for local development
- Firebase CLI and Java 21 for Firestore emulator tests

### 1. Clone the repository

```bash
git clone https://github.com/alishah18105/CareerQuest.git
cd CareerQuest
npm ci
```

### 2. Configure Firebase

Create your own Firebase development project and configure:

- Firebase Authentication with the required sign-in providers.
- Cloud Firestore using the included `firestore.rules`.
- Firebase AI Logic with a compatible Gemini model.
- Firebase App Check using reCAPTCHA Enterprise.
- Authorized domains for authentication and App Check.

Copy the environment template:

```bash
# macOS / Linux
cp .env.example .env.local
```

```powershell
# Windows PowerShell
Copy-Item .env.example .env.local
```

Populate `.env.local` using the variables documented in `.env.example`. If required for local App Check, register the SDK-generated debug token privately in Firebase. Never commit debug tokens or private credentials.

### 3. Run locally

```bash
npm run dev
```

Open the local URL displayed in your terminal.

### 4. Create a production build

```bash
npm run build
```

The optimized production output is generated in `dist/`.

## Automated Testing

CareerQuest includes portable tests for AI services, Career Coach, Resume Lab, analytics, gamification, application utilities, regression scenarios, and Firestore security rules.

| Command | Purpose |
| :--- | :--- |
| `npm run test` | Run unit and regression tests |
| `npm run test:rules` | Run Firestore emulator security tests |
| `npm run lint` | Check code quality |
| `npm run audit:deps` | Audit dependencies |
| `npm run build` | Validate the production build |

Run security tests against the emulator rather than live production data.

## Project Structure

```text
CareerQuest/
├── public/                  # Public assets
├── src/
│   ├── components/          # Reusable UI and feature components
│   ├── config/              # Centralized configuration
│   ├── context/             # Authentication and application state
│   ├── data/                # Static and demonstration data
│   ├── hooks/               # Custom React hooks
│   ├── layouts/             # Navigation and application layout
│   ├── pages/               # Feature pages
│   └── services/            # AI, persistence, analytics and exports
├── tests/                   # Unit, regression and security tests
├── firestore.rules          # Database access rules
├── firebase.json            # Firebase configuration
├── vite.config.js           # Build configuration
├── .env.example             # Environment template
└── README.md
```

## Security & Privacy

- **User-scoped access:** Firestore security rules restrict account data to its authenticated owner.
- **Application attestation:** Firebase App Check and reCAPTCHA Enterprise protect supported service requests.
- **Guest isolation:** Demo data remains separate from authenticated records, and guest AI examples do not trigger live Gemini requests.
- **Resume privacy:** Original PDFs and complete resume text are not automatically saved to Firestore. Submitted content is processed by Gemini, and users explicitly choose whether to save analysis reports.
- **AI validation:** Structured responses are validated and presented for user review. Compatibility scores are AI-generated estimates rather than employer ATS results.
- **Data portability:** PDF, CSV, JSON, and ICS files are generated locally in the browser.

## Project Origins & Acknowledgements

CareerQuest began as a prototype at **GDG DevFest Karachi 2026** on December 12, 2026. Following the event, the project evolved into CareerQuest 2.0 with expanded AI functionality, a redesigned user experience, and additional career management tools. Version 2.0 was deployed on December 14, 2026.

Special thanks to the original project collaborators, the GDG DevFest Karachi organizers, the Google Developer Groups community, and the open-source communities behind the technologies used in CareerQuest.

## Author

**Syed Ali Sultan**  
Software Engineering student · University of Karachi

[GitHub](https://github.com/alishah18105) · [CareerQuest Live](https://careerquest-1b3cb.web.app/)

---

<div align="center">

**CareerQuest — Track. Improve. Achieve.**

Your next career move starts here.

</div>

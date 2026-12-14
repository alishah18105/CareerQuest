# CareerQuest 2.0

**Track. Improve. Achieve.**

An AI-powered career management platform that helps job seekers organize applications, improve their resumes, prepare for interviews, and build consistent career momentum.

[**Explore the live application**](https://careerquest-1b3cb.web.app/) · **Interactive Guest Demo — no registration required**

![React](https://img.shields.io/badge/React-61DAFB?style=flat&logo=react&logoColor=black)
![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=flat&logo=firebase&logoColor=black)
![Google Gemini](https://img.shields.io/badge/Google%20Gemini-4285F4?style=flat&logo=googlegemini&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat&logo=vite&logoColor=white)
![Version](https://img.shields.io/badge/version-2.0.0-6D4AFF)

## About CareerQuest

Job searching often involves switching between job boards, spreadsheets, reminders, resumes, and AI tools. CareerQuest brings these activities into a single workspace so users can manage opportunities, understand their progress, and make informed decisions about their next career steps.

The original prototype was developed as part of **GDG DevFest Karachi 2026** on December 12, 2026. Following the event, the project was expanded into CareerQuest 2.0 with redesigned interfaces, additional AI workflows, secure persistence, automated tests, and performance optimizations. Version 2.0 was deployed on December 14, 2026.

## Key features

| Module | Capabilities |
| --- | --- |
| Overview | Application KPIs, activity trends, today's priorities, follow-up reminders, and career momentum |
| Application management | Six-stage Kanban board (Saved, Applied, Screening, Interview, Offer, Rejected), search, filters, status history, and follow-ups |
| Smart Job Import | Extract structured details from pasted job advertisements with Gemini; review and edit before saving |
| AI Career Coach | Streaming responses, persistent conversations, cover letter assistance, interview preparation, follow-up drafting, skill gap analysis, learning roadmaps, and career strategy |
| AI Resume Lab | PDF or text input, job-specific matching, general resume reviews, actionable suggestions, five AI improvement tools, saved analysis history, and downloadable PDF reports |
| Advanced Analytics | Application trends, conversion metrics, source effectiveness, activity heatmaps, response-time estimates, application aging, and CSV/PDF reports |
| Goals & Achievements | Eight career levels, XP, daily and weekly quests, streaks, achievement milestones, and progress history |
| Career Calendar | Month, week, and agenda views for interviews, deadlines, and follow-ups, with ICS export |
| Notification Center | In-app reminders, unread counts, read/dismiss controls, and notification preferences |
| Settings & Data | Profile, goals, light/dark/system themes, privacy information, and personal CSV/JSON exports |
| Guest Demo | Isolated fictional records, interactive workflows, and clearly labeled prerecorded AI examples without registration |

## Try CareerQuest

1. Visit [careerquest-1b3cb.web.app](https://careerquest-1b3cb.web.app/).
2. Select **Explore Interactive Demo** to explore sample data without signing in.
3. For live AI workflows and personal cloud persistence, sign in or create an account, subject to availability and usage limits.

Guest mode does not use live Gemini responses or write to Firestore. Sample outputs are explicitly labeled as demonstrations.

## Technology stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, JavaScript, Vite, Tailwind CSS |
| Authentication | Firebase Authentication |
| Database | Cloud Firestore |
| Application attestation | Firebase App Check, reCAPTCHA Enterprise |
| Artificial intelligence | Firebase AI Logic, Google Gemini |
| Data visualization | Recharts |
| Report generation | jsPDF, browser-generated CSV, JSON and ICS |
| Testing and quality | Node.js test scripts, Firestore Emulator, oxlint |
| Deployment | Firebase Hosting |

## System architecture

```mermaid
flowchart TD
    H[Firebase Hosting] --> UI[React SPA]
    UI --> C[Application context and services]
    C --> G[Guest demo adapter]
    G --> L[Isolated browser storage]
    G --> S[Prerecorded AI samples]
    C --> A[Firebase Authentication]
    C --> F[Cloud Firestore]
    C --> AI[AI service layer]
    C --> R[Local report and data exports]
    AC[Firebase App Check] --> AI
    AI --> FL[Firebase AI Logic]
    FL --> M[Google Gemini]
    F --> U[User-scoped documents]
```

Authenticated users access their own records through Firestore security rules. The AI service layer validates structured responses and manages request errors, cancellation, and stale responses. Guest data is handled separately from authenticated account data.

### Firestore data model

```text
users/{uid}
  applications/{applicationId}
  conversations/{conversationId}
    messages/{messageId}
  resumeAnalyses/{analysisId}
  gamificationEvents/{eventId}
```

Profile and preference information is stored in the user document. Calendar events and most analytics are derived from existing records rather than maintaining separate databases.

## Getting started

### Prerequisites

- A Node.js version compatible with the project's installed Vite version, and npm
- A Firebase project for development
- Firebase CLI and Java 21 for local Firestore emulator testing

### 1. Clone the repository

```bash
git clone https://github.com/alishah18105/CareerQuest.git
cd CareerQuest
npm ci
```

### 2. Configure Firebase

Use your own development Firebase project rather than the production project's database.

- Enable the required Firebase Authentication providers.
- Create a Cloud Firestore database and configure the included `firestore.rules`.
- Set up Firebase AI Logic with a supported Gemini model compatible with the application's configuration.
- Configure Firebase App Check with a score-based reCAPTCHA Enterprise key for web.
- Authorize your intended authentication and App Check domains.

Copy the repository's environment template to `.env.local` and fill in the required values.

PowerShell:

```powershell
Copy-Item .env.example .env.local
```

macOS / Linux:

```bash
cp .env.example .env.local
```

Refer to `.env.example` and the source configuration for the exact environment variables. Firebase web configuration is intended for client use; private credentials and App Check debug tokens must never be committed. Register a development debug token privately if local App Check requires it.

### 3. Start the development server

```bash
npm run dev
```

Open the local URL printed by Vite.

## Automated testing

The repository includes portable tests covering AI services, Career Coach, Resume Lab, analytics, gamification, additional features, regression scenarios, and Firestore security.

```bash
npm run lint
npm run test
npm run test:rules
npm run audit:deps
npm run build
```

The Firestore security tests require the Firebase Emulator and a compatible Java runtime. Use an emulator or dedicated development project for testing; do not perform destructive tests against production data.

## Project structure

Key directories and files:

```text
CareerQuest/
├── public/                  # Public assets
├── src/
│   ├── components/          # Reusable UI and feature components
│   ├── config/              # Centralized configuration
│   ├── context/             # Authentication and application state
│   ├── data/                # Static and demonstration data
│   ├── hooks/               # React hooks
│   ├── layouts/             # Application layout and navigation
│   ├── pages/               # Feature pages
│   └── services/            # AI, persistence, analytics and exports
├── tests/                   # Unit, regression and security tests
├── firestore.rules          # Firestore access rules
├── firebase.json            # Firebase configuration
├── vite.config.js           # Build configuration
├── .env.example             # Environment template
└── README.md
```

## Engineering highlights

The CareerQuest 2.0 release candidate reported the following results:

| Verification | Result |
| --- | --- |
| Unit tests | 42/42 passed |
| Firestore emulator security tests | 11/11 passed |
| Lint | 0 warnings and 0 errors across 101 files |
| Dependency audit | 0 vulnerabilities reported at release |
| Production guest smoke testing | 0 console errors reported |
| Guest isolation | No Firestore, authentication API or Gemini calls observed in the production guest walkthrough |

### Performance optimization

Route-level lazy loading reduced the initial JavaScript entry bundle:

| Metric | Before | After |
| --- | ---: | ---: |
| Entry JavaScript | 2,230.07 kB | 244.89 kB |
| Gzip entry JavaScript | 636.80 kB | 67.22 kB |

This represents approximately **89% reduction in entry bundle size**, not an equivalent measured improvement in page-load speed. Additional feature and vendor chunks are loaded as needed.

The release was also smoke-tested on mobile and desktop, with separate guest-mode responsive checks from 320 px to 1280 px. The automated and smoke-test results are not a claim of exhaustive authenticated end-to-end coverage.

## Security and privacy

- User-scoped Firestore rules restrict access to personal application records, conversations, reports, and progression data.
- Firebase App Check provides application attestation for supported services, including AI requests.
- Guest mode is isolated from authenticated data and uses prerecorded AI examples.
- Original resume PDFs and complete resume text are not automatically saved to Firestore. Resume content submitted for analysis is processed by Gemini.
- Analysis history is saved explicitly by the user.
- AI-generated outputs are validated and presented for user review.
- Reports and export files are generated locally in the browser.
- Production bundles were checked for debug-token assignments and common private credential patterns.

App Check and client-side validation are not substitutes for comprehensive authorization, abuse controls, or trusted server-side validation.

## Known limitations

- Resume compatibility scores are AI-generated estimates, not actual employer ATS scores.
- Historical analytics depend on recorded application events. Status-based response proxies and missing timestamps can limit accuracy.
- Gamification is personal and client-side; XP is not independently server-verified.
- Notifications are evaluated while the application is active, not delivered as background push or email reminders.
- Full account deletion, including recursive Firestore cleanup and Firebase Authentication deletion, remains deferred. Individual record deletion and data export are available.
- AI usage depends on configured service availability and quotas.

## Future roadmap

- Reliable complete account and associated data deletion
- Stronger AI usage controls and monitoring
- Additional authenticated end-to-end test coverage
- Optional external calendar synchronization
- Continued accessibility and performance improvements

## Project origins and acknowledgements

CareerQuest originated at GDG DevFest Karachi 2026 and evolved through subsequent post-event development into version 2.0.

Acknowledgements to the original project collaborators, event organizers, the Google Developer Groups community, and the open-source projects that make CareerQuest possible.

## Author

**Syed Ali Sultan**

Software Engineering student | University of Karachi

[GitHub](https://github.com/alishah18105) · [Live application](https://careerquest-1b3cb.web.app/)

---

**CareerQuest — Track. Improve. Achieve.**

# CHARUSAT SPOURAL — Esports Tournament & Operations Platform

Official competitive esports tournament portal and multi-tenant management system for **SPOURAL** at **Charotar University of Science and Technology (CHARUSAT)**, built with **Next.js 16 (App Router)**, **TypeScript**, **PostgreSQL / Supabase**, **Tailwind CSS**, and an **Autonomous Hybrid OCR Computer Vision Pipeline**.

---

## Table of Contents
1. [Introduction](#introduction)
2. [Feature Overview](#feature-overview)
3. [Architecture Overview](#architecture-overview)
4. [Technology Stack](#technology-stack)
5. [Project Structure](#project-structure)
6. [System Requirements](#system-requirements)
7. [Installation and Setup](#installation-and-setup)
8. [Environment Configuration](#environment-configuration)
9. [Database Setup & Migrations](#database-setup--migrations)
10. [Autonomous OCR Setup](#autonomous-ocr-setup)
11. [Testing and Development](#testing-and-development)
12. [Visual Showcase](#visual-showcase)
13. [Deployment](#deployment)
14. [Security & Access Control](#security--access-control)
15. [Documentation Index](#documentation-index)
16. [Roadmap](#roadmap)
17. [Contributing](#contributing)
18. [License & Acknowledgements](#license--acknowledgements)

---

## Introduction

### What is Skullbreaker?
Skullbreaker is an open-source, full-stack tournament orchestration engine engineered for competitive gaming organizers, esports leagues, and gaming communities. It handles the complete lifecycle of competitive tournaments—from team registration, roster submission, and bracket generation to match lobby coordination, scorekeeping verification via optical character recognition (OCR), and live broadcast overlays.

### What Problem Does It Solve?
Esports organizers frequently juggle disconnected spreadsheets, manual payment verification, chaotic WhatsApp/Discord lobby coordination, error-prone manual score tabulation, and static live streams. Skullbreaker consolidates these disjointed workflows into a single cohesive, role-based platform that automates bracket progression, match room assignment, score extraction, and broadcast visuals.

### Who Is It Designed For?
- **Players & Competitors**: Discover public tournaments, assemble squads, submit rosters, receive real-time match room credentials, and track lifetime stats.
- **Squad Captains**: Manage squad rosters, coordinate slot check-in, submit match proof, and track live standings.
- **Tournament Organizers & Admins**: Create tournaments, seed brackets, run qualifiers, assign rooms/slots, audit scores via OCR, and resolve disputes.
- **Organization Owners**: Operate multi-tenant white-label organizations under custom subdomains/slugs (`/o/[orgSlug]/`) with independent branding and member permissions.
- **Broadcasters & Streamers**: Display live OBS overlays (`/overlay`) connected directly to live match state and leaderboard tables.

---

## Feature Overview

### 1. Tournament Discovery & Management
- Public tournament feed with search, category filtering, and status tabs (Upcoming, Ongoing, Completed).
- Configurable tournament settings: registration fee, slot limits, game mode, map pool, scoring rules, and schedules.
- Comprehensive tournament landing pages with rules, prize distribution, participants, and live leaderboard displays.

### 2. Multi-Tenant Organizations & White-Labeling
- Organization-based workspace isolation with custom branding (logo, colors, domains).
- Organization administration cockpit (`/o/[orgSlug]/admin`) covering tournament management, member roles, and analytics.
- Centralized white-label engine (`config/branding.ts`) allowing rapid rebranding via environment variables without touching application code.

### 3. Squad & Player Registration
- Multi-step registration flow supporting solo, duo, and squad formats with captain and substitute assignments.
- Automated team logo uploading to Supabase Storage with MIME validation.
- Real-time slot reservation system preventing over-subscription.

### 4. Qualifier & Bracket Engine
- Multi-stage qualifier system (e.g., Round 1 -> Round 2 -> Quarterfinals -> Semifinals -> Grand Finals).
- Automated room assignments, slot matrix generation, and points-based team progression (`lib/qualifier-engine.ts`).
- Interactive Live Tournament Cockpit for organizers to track and control active lobbies.

### 5. Match Scheduling & Room Management
- Automated or manual room credential distribution (Room ID and Password) to qualified squad captains.
- Captain check-in workflows and match readiness toggles.

### 6. Autonomous Scorekeeping & Computer Vision OCR
- Standalone Python computer vision pipeline in `ocr_system/` utilizing **PaddleOCR**, **OpenCV**, **Tesseract**, and **HuggingFace TrOCR**.
- Automatic scorecard screenshot table detection, row cropping, and player kill/placement extraction.
- Cloud multimodal fallback (`ocr_system/vision_provider.py`) supporting Google Gemini Vision and Groq Cloud for handling compressed, blurry, or low-resolution match screenshots.
- Local Streamlit Web Studio for interactive OCR tuning, batch processing, and rule validation.

### 7. Broadcast Overlays & Live Presentation
- Dedicated live OBS browser source overlays (`/overlay`) rendering real-time match standings, top fraggers, and bracket updates.
- Transparent alpha-channel support designed for OBS Studio and vMix integration.

### 8. Payments & Billing
- Built-in Razorpay integration for entry fee processing with server-side HMAC-SHA256 signature verification.
- Idempotent webhook handler (`/api/webhook`) handling network retries and duplicate event deliveries safely.
- *(Note: Payment processing is optional; free tournaments can be run without payment gateway configuration.)*

### 9. Authentication & Role-Based Access Control (RBAC)
- Supabase Auth supporting email/password sessions, magic links, and password resets.
- Multi-tier RBAC: Public Visitor, Authenticated Player, Team Captain, Organization Staff, Organization Admin, and Platform Super-Admin.
- Complete Row Level Security (RLS) enforcement across all 28 database tables.

---

## Architecture Overview

```mermaid
flowchart TD
    subgraph ClientLayer ["Client Presentation Layer"]
        WebUI["Next.js App Router (React 19)"]
        OBS["OBS Stream Overlays (/overlay)"]
        PWA["Mobile PWA Viewport"]
    end

    subgraph AppLayer ["Next.js Application Layer"]
        ServerActions["Server Actions (app/actions/*)"]
        API["Route Handlers (app/api/*)"]
        BrandingEngine["Branding Engine (config/branding.ts)"]
        QualifierEngine["Qualifier State Engine (lib/qualifier-engine.ts)"]
        ErrorHandler["Safe Error Handler (lib/errors.ts)"]
    end

    subgraph DataLayer ["Supabase / PostgreSQL Tier"]
        AuthService["Supabase Authentication"]
        PostgresDB[("PostgreSQL 14+ (28 Tables, 100% RLS)")]
        ObjectStorage[("Supabase Storage (team-logos, media)")]
    end

    subgraph OCRLayer ["Computer Vision & OCR Subsystem"]
        OCRStudio["OCR Web Studio (ocr_system/web_studio.py)"]
        PaddleEngine["PaddleOCR + OpenCV Preprocessing"]
        TesseractEngine["Tesseract Engine (Fallback)"]
        TrOCREngine["TrOCR HuggingFace Transformer"]
        CloudVision["Cloud Multimodal Vision (Gemini / Groq LLM)"]
    end

    WebUI --> ServerActions
    WebUI --> API
    OBS --> API
    PWA --> WebUI

    ServerActions --> AuthService
    ServerActions --> PostgresDB
    ServerActions --> ObjectStorage
    ServerActions --> QualifierEngine
    ServerActions --> ErrorHandler

    OCRStudio --> PaddleEngine
    PaddleEngine -. Fallback .-> TesseractEngine
    PaddleEngine -. Fallback .-> TrOCREngine
    PaddleEngine -. Cloud Vision .-> CloudVision
    OCRStudio --> PostgresDB
```

---

## Technology Stack

### Core Dependencies
- **Next.js 16.2.7**: React framework using App Router, Server Components, and Server Actions.
- **React 19.0.0**: UI component runtime.
- **TypeScript 5.x**: End-to-end static typing.
- **Tailwind CSS 3.4.1**: Utility-first CSS with Tailwind Animate and typography plugins.
- **Lucide React**: Vector iconography.
- **Zod 3.24.2**: Runtime type validation and environment schema checking.
- **PostgreSQL 14+ / Supabase**: Authoritative relational database with 28 tables and strict Row Level Security.
- **@supabase/supabase-js 2.49.1 & @supabase/ssr 0.6.1**: Client and server SSR database connectors.

### Computer Vision & OCR Subsystem (`ocr_system/`)
- **Python 3.10+**: Runtime environment for computer vision.
- **PaddleOCR 2.7+ & PaddlePaddle**: Fast directional text and table extraction.
- **OpenCV (opencv-python-headless 4.8+)**: Adaptive thresholding, perspective warping, and noise removal.
- **Pytesseract (Tesseract OCR 5.x)**: Secondary offline OCR fallback.
- **Transformers & PyTorch (TrOCR)**: Deep learning handwriting and distorted text recognition.
- **Streamlit**: Interactive testing dashboard for tournament operators.

### Optional External Services
- **Razorpay**: Entry fee payments and webhook signatures (`razorpay 2.9.5`).
- **Google Gemini API (`google-generativeai`)**: Cloud-based multimodal scorecard parsing.
- **Groq Cloud API (`groq`)**: Fast inference vision fallback.

### Development & Tooling
- **Vitest 5.0.2**: High-performance unit and integration testing.
- **ESLint 9.x**: Code style and AST linting.
- **PostCSS & Autoprefixer**: CSS build pipeline.

---

## Project Structure

```
skullbreaker_tournament/
├── app/                           # Next.js App Router routes & pages
│   ├── actions/                   # Server Actions (tournaments, orgs, qualifiers)
│   ├── api/                       # API routes (webhooks, orders, export)
│   ├── o/[orgSlug]/               # Multi-tenant organization public & admin routes
│   ├── overlay/                   # OBS broadcast overlay pages
│   ├── tournaments/               # Tournament feed, details, and registration
│   ├── layout.tsx                 # Root layout with offline system font fallbacks
│   └── page.tsx                   # Main homepage
├── components/                    # Reusable React components
│   ├── brand/                     # AppLogo, branding components
│   ├── layout/                    # SiteHeader, SiteFooter, SiteLayoutWrapper
│   ├── onboarding/                # WelcomeModal, first-time user tour
│   ├── tournaments/               # TournamentCard, TournamentFeed, Cockpit
│   └── ui/                        # Button, Dialog, Card, EmptyState, Input
├── config/                        # Universal platform configuration
│   └── branding.ts                # Authoritative white-label branding configuration
├── docs/                          # In-depth architectural & operational guides
│   ├── DATABASE.md                # ERD, 28 tables, RLS policies, migrations
│   ├── ENVIRONMENT.md             # Environment variables matrix
│   ├── INSTALLATION.md            # Detailed setup instructions
│   ├── OCR_SETUP.md               # Computer vision engine guide
│   ├── REBRANDING.md              # White-label re-theming walkthrough
│   └── USER_GUIDE.md              # Player, captain, and admin user guides
├── lib/                           # Core utilities & domain engines
│   ├── env.ts                     # Zod environment variable validator
│   ├── errors.ts                  # Sanitized error handler & safe logger
│   ├── qualifier-engine.ts        # Tournament round advancement engine
│   └── supabase/                  # Supabase browser and server SSR clients
├── ocr_system/                    # Autonomous Python OCR subsystem
│   ├── core_engine.py             # PaddleOCR / Tesseract pipeline
│   ├── vision_provider.py         # Gemini & Groq multimodal LLM fallbacks
│   ├── web_studio.py              # Streamlit operator GUI
│   └── requirements.txt           # Python CV dependencies
├── public/                        # Static assets, PWA manifest, team logos
├── scripts/                       # Database verification and seed scripts
│   ├── generate-schema.js         # Reproducible schema.sql generator
│   ├── seed-db.ts                 # Idempotent database seeder
│   └── verify-db.js               # Static SQL schema AST validator
├── supabase/                      # Database migrations and authoritative schema
│   ├── migrations/                # 16 sequential, versioned SQL migrations
│   └── schema.sql                 # Consolidated PostgreSQL schema (1,170 lines)
├── __tests__/                     # Vitest test suites (34 tests)
├── .env.example                   # Safe template of environment variables
└── vitest.config.ts               # Test runner configuration
```

---

## System Requirements

### Host Environment
- **Node.js**: `v20.12.0` or higher (LTS recommended)
- **npm**: `v10.0.0` or higher
- **PostgreSQL / Supabase**: PostgreSQL 14+ instance
- **Operating System**: Linux (Ubuntu 22.04+), macOS 13+, or Windows 10/11 (PowerShell/WSL2)

### Optional OCR Subsystem Requirements
- **Python**: `3.10` - `3.12`
- **Tesseract OCR**: Version 5.x binary installed in system PATH
- **Hardware Acceleration**: CPU (x86_64 / Apple Silicon) is fully supported. NVIDIA GPU with CUDA 11.8+ optional for high-volume TrOCR batch inference.

---

## Installation and Setup

### 1. Clone the Repository
```bash
git clone https://github.com/organization/skullbreaker-platform.git
cd skullbreaker-platform
```

### 2. Install Node Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create your local environment file from the template:
```bash
cp .env.example .env.local
```
Update the required Supabase connection parameters in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### 4. Initialize Database
Execute the consolidated schema or run the migrations sequentially against your Supabase instance:
```bash
# Seed initial sample data idempotently:
npm run db:seed
```
*(For complete database migration commands and policy verification, refer to [DATABASE.md](docs/DATABASE.md).)*

### 5. Launch the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Environment Configuration

The application validates all required environment variables using Zod in `lib/env.ts` during runtime and build steps.

### Essential Variables
| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_SUPABASE_URL` | Public / Client | Supabase Project API URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Public / Client | Supabase anonymous public API key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-only | Supabase privileged service role key |
| `NEXT_PUBLIC_APP_URL` | Public / Client | Public application URL (`http://localhost:3000`) |

### Optional Integrations & Rebranding
| Variable | Scope | Description |
| :--- | :--- | :--- |
| `NEXT_PUBLIC_APP_NAME` | Public | Override platform name (default: "Skullbreaker") |
| `NEXT_PUBLIC_COMPANY_NAME` | Public | Parent legal entity for footer & copyright |
| `RAZORPAY_KEY_ID` | Server-only | Razorpay payment gateway key |
| `RAZORPAY_KEY_SECRET` | Server-only | Razorpay secret for HMAC verification |
| `GEMINI_API_KEY` | Server-only | Google Gemini Vision API key for OCR fallback |
| `GROQ_API_KEY` | Server-only | Groq Cloud API key for fast vision OCR fallback |

For the complete environment variable reference, consult [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md).

---

## Database Setup & Migrations

The database layer consists of **28 tables** fully protected by Row Level Security (RLS) policies.

- **Authoritative Source**: 16 sequential SQL migrations located in `supabase/migrations/`.
- **Consolidated Snapshot**: `supabase/schema.sql` (1,170 lines).
- **Schema Validation**: Run `node scripts/verify-db.js` to perform an AST validation of all tables, indexes, constraints, and RLS policies.
- **Idempotent Seeder**: Run `npm run db:seed` to populate test organizations, tournaments, and scoring rules without creating duplicates.

For Entity-Relationship Diagrams (ERD) and table inventories, refer to [docs/DATABASE.md](docs/DATABASE.md).

---

## Autonomous OCR Setup

The tournament scorecard recognition pipeline is located in `ocr_system/`.

### Setting Up Python OCR Environment
```bash
cd ocr_system
python -m venv venv
# On Linux/macOS:
source venv/bin/activate
# On Windows:
.\venv\Scripts\Activate.ps1

pip install -r requirements.txt
```

### Launching the Operator Web Studio
```bash
streamlit run web_studio.py
```
The studio allows tournament operators to upload match end-screen screenshots, test bounding-box crops, verify kill/placement confidence scores, and preview cloud vision fallbacks before synchronizing scores with the tournament database.

For complete setup details and GPU configuration, consult [docs/OCR_SETUP.md](docs/OCR_SETUP.md).

---

## Testing and Development

### Running Automated Tests
The repository includes comprehensive unit and integration tests powered by Vitest:
```bash
# Execute full test suite:
npm run test
```
**Current Status**: 7 test suites, 34 tests passing cleanly across:
- `qualifier-engine.test.ts`: Round progression, slot matrix, and points calculation.
- `branding.test.ts`: Rebranding engine and environment variable overrides.
- `errors.test.ts`: Error redaction and safe error extraction.
- `env.test.ts`: Environment validation schemas.
- `cockpit-state-resolver.test.ts`: Live match room state resolution.
- `empty-state.test.ts`: Accessible empty state component rendering.

### Production Build
```bash
npx next build --webpack
```
Compiles the application with Webpack, generating offline-safe static assets and server route bundles.

---

## Visual Showcase

The platform features a responsive, dark-mode-first esports aesthetic with mobile PWA viewport support:

| Viewport | Preview Asset | Description |
| :--- | :--- | :--- |
| **Desktop / Wide** | `public/screenshot-wide.png` | Desktop tournament feed, bracket overview, and management cockpit. |
| **Mobile PWA** | `public/screenshot-mobile.png` | Responsive player registration, mobile roster management, and notifications. |
| **Stream Overlay** | `/overlay` Route | Real-time OBS stream overlay with dynamic team standings and transparent alpha layer. |

*(Note: Live screenshots preserve player privacy; test fixtures use synthetic team identities and dummy scores.)*

---

## Deployment

The application is designed for standard containerized or serverless hosting environments:

- **Hosting Platform**: Vercel, Railway, AWS ECS, or Docker on VPS.
- **Database**: Managed Supabase PostgreSQL or self-hosted PostgreSQL 14+.
- **Build Command**: `next build --webpack`
- **Start Command**: `next start`
- **SSL / HTTPS**: Required for camera capture and PWA service workers (`sw.js`).

---

## Security & Access Control

1. **Row Level Security (RLS)**: Enforced on 100% of database tables. Public users can only read published tournaments; squad mutations require team ownership; administrative routes require verified organization membership.
2. **Credential Sanitization**: Server-side error handling (`lib/errors.ts`) automatically strips database connection strings, JWTs, and private keys before logging or returning client responses.
3. **Webhook Verification**: Payment webhooks authenticate the `X-Razorpay-Signature` header using HMAC-SHA256 before modifying any database state.
4. **Vulnerability Reporting**: Report any suspected vulnerabilities directly to security maintainers via the process documented in [SECURITY.md](docs/SECURITY.md).

---

## Documentation Index

| Guide | Description |
| :--- | :--- |
| [INSTALLATION.md](docs/INSTALLATION.md) | Comprehensive step-by-step developer installation guide. |
| [DATABASE.md](docs/DATABASE.md) | PostgreSQL schema, Mermaid ERD, migration guide, and RLS documentation. |
| [ENVIRONMENT.md](docs/ENVIRONMENT.md) | Complete environment variable specification and defaults. |
| [DEPENDENCIES.md](docs/DEPENDENCIES.md) | Full audit of npm packages, Python libraries, and system requirements. |
| [OCR_SETUP.md](docs/OCR_SETUP.md) | Computer vision architecture, PaddleOCR, Tesseract, and LLM fallbacks. |
| [REBRANDING.md](docs/REBRANDING.md) | How to customize branding, logos, titles, and legal metadata. |
| [USER_GUIDE.md](docs/USER_GUIDE.md) | Complete guide for players, captains, and tournament participants. |
| [TOURNAMENT_CREATION_GUIDE.md](docs/TOURNAMENT_CREATION_GUIDE.md) | Operator guide for creating tournaments, stages, and scoring rules. |
| [ORGANIZATION_GUIDE.md](docs/ORGANIZATION_GUIDE.md) | Guide to operating multi-tenant organizations and staff permissions. |
| [USER_EXPERIENCE_AUDIT.md](docs/USER_EXPERIENCE_AUDIT.md) | Analysis of onboarding, UX patterns, and accessibility standards. |

---

## Roadmap

### Implemented & Verified
- [x] Multi-tenant organization isolation (`/o/[orgSlug]/`).
- [x] Multi-stage tournament and qualifier bracket engine.
- [x] 28-table PostgreSQL database schema with 100% RLS policy coverage.
- [x] Hybrid OCR scorecard extraction (PaddleOCR, Tesseract, Gemini/Groq Vision).
- [x] Razorpay payment processing with signature verification and idempotent webhooks.
- [x] Universal zero-code white-label branding engine (`config/branding.ts`).
- [x] Live OBS browser source broadcast overlays (`/overlay`).
- [x] Offline-safe builds and progressive web app (PWA) manifest support.

### In Progress
- [ ] Automated Discord/WhatsApp bot notification hooks for room password distribution.
- [ ] Native double-elimination bracket visualizer component.

### Planned
- [ ] Player lifetime statistics and historical match replay viewer.
- [ ] Custom domain mapping via automated CNAME verification in org admin.

---

## Contributing

We welcome community contributions, bug reports, and feature proposals!
1. Fork the repository and create a feature branch (`git checkout -b feat/tournament-enhancement`).
2. Run the test suite to ensure no regressions: `npm run test`.
3. Commit your changes following conventional commits (`git commit -m "feat: add double elimination brackets"`).
4. Push your branch and open a Pull Request.

---

## License & Acknowledgements

- **License**: Distributed under the [MIT License](LICENSE).
- **PaddleOCR**: Developed by the PaddlePaddle team under Apache 2.0.
- **Tesseract OCR**: HP / Google open-source OCR engine.
- **Next.js & Supabase**: Open-source platforms powering the modern web and database ecosystem.

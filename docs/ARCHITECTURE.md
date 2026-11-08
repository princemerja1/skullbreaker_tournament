# Architecture & System Design

This document details the software architecture, design principles, component interactions, and data boundaries of the Skullbreaker Tournament platform.

---

## 1. Architectural Principles

1. **Defense-in-Depth Security**: All data access is mediated through PostgreSQL Row Level Security (RLS) policies. Even if application-tier validation fails, the database rejects unauthorized operations.
2. **Deterministic Multi-Tenancy**: Organization boundaries are modeled directly in the relational schema and enforced via slug/subdomain routing (`/o/[orgSlug]/`).
3. **Decoupled Autonomous Vision Pipeline**: The computer vision and OCR engine (`ocr_system/`) runs independently of the Next.js web application. Match extraction can operate locally or fall back to multimodal cloud vision models.
4. **Idempotent State Mutations**: All financial transactions, match score updates, and bracket promotions are idempotent to survive network retries and duplicate webhooks.
5. **Universal Configurable Branding**: The visual identity is abstracted into a single configuration module (`config/branding.ts`) driven by environment variables.

---

## 2. System Architecture Diagram

```mermaid
flowchart TD
    subgraph Client ["Client Devices & Integrations"]
        Browser["Desktop & Mobile Web Browser"]
        OBS["OBS Studio / vMix (Browser Source: /overlay)"]
        Streamlit["Tournament Operator (OCR Web Studio)"]
    end

    subgraph Edge ["Network & Edge Routing"]
        CDN["Edge CDN & Static Asset Cache"]
        Middleware["Next.js Middleware (Auth & Tenant Routing)"]
    end

    subgraph AppTier ["Next.js 16 Application Tier"]
        ServerActions["Server Actions (app/actions/*)"]
        APIRoutes["Route Handlers (app/api/*)"]
        BrandingEngine["Branding Engine (config/branding.ts)"]
        QualifierEngine["Qualifier State Engine (lib/qualifier-engine.ts)"]
        ErrorSanitizer["Error Redaction Pipeline (lib/errors.ts)"]
    end

    subgraph Subsystems ["Autonomous OCR & Vision Subsystem"]
        PaddleEngine["PaddleOCR (Text Detection & Recognition)"]
        TesseractFallback["Tesseract OCR Engine"]
        TrOCRFallback["HuggingFace TrOCR Vision Transformer"]
        CloudVision["Gemini / Groq Multimodal Vision Provider"]
    end

    subgraph DatabaseTier ["Supabase / PostgreSQL Tier"]
        AuthModule["Supabase Auth (JWT & Session Management)"]
        PostgresDB[("PostgreSQL 14+ (28 Tables, 100% RLS)")]
        ObjectStorage[("Supabase Object Storage (Team Logos & Media)")]
    end

    subgraph External ["External Third-Party Services"]
        RazorpayAPI["Razorpay Payment Gateway"]
        GoogleGemini["Google Gemini Vision API"]
        GroqAPI["Groq Cloud Vision API"]
    end

    Browser --> CDN
    CDN --> Middleware
    Middleware --> AppTier
    OBS --> APIRoutes

    ServerActions --> AuthModule
    ServerActions --> PostgresDB
    ServerActions --> ObjectStorage
    ServerActions --> QualifierEngine
    ServerActions --> ErrorSanitizer

    APIRoutes --> RazorpayAPI
    RazorpayAPI -. Webhook Event .-> APIRoutes

    Streamlit --> Subsystems
    PaddleEngine -. Fallback .-> TesseractFallback
    PaddleEngine -. Fallback .-> TrOCRFallback
    PaddleEngine -. Cloud Fallback .-> CloudVision
    CloudVision --> GoogleGemini
    CloudVision --> GroqAPI
    Streamlit --> PostgresDB
```

---

## 3. Data Tier & Relational Architecture

The database layer consists of **28 tables** managed via 16 chronological migrations in `supabase/migrations/`:

```mermaid
erDiagram
    organizations ||--o{ organization_members : has
    organizations ||--o{ tournaments : hosts
    tournaments ||--o{ tournament_stages : defines
    tournament_stages ||--o{ qualifier_rooms : partitions
    qualifier_rooms ||--o{ qualifier_room_slots : assigns
    tournaments ||--o{ teams : registers
    teams ||--o{ players : contains
    teams ||--o{ qualifier_room_slots : occupies
    qualifier_rooms ||--o{ match_scores : records
    match_scores ||--o{ player_match_stats : details
    tournaments ||--o{ payments : tracks
```

### Key Security Boundaries:
- **`organizations` & `organization_members`**: Organization owners have full control over tournaments, custom domains, and staff within their organization slug.
- **`tournaments`**: Publicly readable when status is active; write actions require organization staff or super-admin role.
- **`teams` & `players`**: Captains can register rosters; players can view match schedules; registration rows lock once tournament payment is captured or status advances.
- **`qualifier_rooms` & `match_scores`**: Only verified tournament operators or administrative server actions can commit room scores and trigger stage promotions.

---

## 4. Multi-Tenant Routing Engine

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as Web User
    participant Router as Next.js Router
    participant OrgContext as Organization Resolver
    participant DB as Supabase PostgreSQL

    Visitor->>Router: GET /o/apex-league/tournaments
    Router->>OrgContext: Extract orgSlug ('apex-league')
    OrgContext->>DB: SELECT * FROM organizations WHERE slug = 'apex-league'
    DB-->>OrgContext: Organization Record & Brand Theme
    OrgContext->>Router: Populate OrgLayout & Tenant Branding
    Router-->>Visitor: Rendered Tenant Tournament Feed
```

---

## 5. Tournament & Qualifier Workflow State Machine

The tournament engine (`lib/qualifier-engine.ts`) implements deterministic stage advancement:

```mermaid
stateDiagram-v2
    [*] --> DRAFT : Operator creates tournament
    DRAFT --> REGISTRATION_OPEN : Publish tournament
    REGISTRATION_OPEN --> REGISTRATION_CLOSED : Slot limit reached or deadline passed
    REGISTRATION_CLOSED --> STAGE_ACTIVE : Generate brackets & qualifier rooms
    
    state STAGE_ACTIVE {
        [*] --> ROOM_ASSIGNMENT
        ROOM_ASSIGNMENT --> MATCH_IN_PROGRESS : Credentials dispatched
        MATCH_IN_PROGRESS --> SCORE_AUDIT : Scores submitted / OCR processed
        SCORE_AUDIT --> ROUND_STANDINGS_COMPUTED : Scores verified
        ROUND_STANDINGS_COMPUTED --> [*]
    }

    STAGE_ACTIVE --> NEXT_STAGE_PROMOTION : Top N squads advance
    NEXT_STAGE_PROMOTION --> STAGE_ACTIVE : Subsequent round
    STAGE_ACTIVE --> COMPLETED : Final round concluded
    COMPLETED --> [*]
```

---

## 6. Hybrid Computer Vision Pipeline

```mermaid
flowchart LR
    Screenshot[Match Screenshot] --> Preprocessor[OpenCV Grayscale & Adaptive Filter]
    Preprocessor --> Paddle[PaddleOCR Engine]
    
    Paddle -->|Confidence >= 0.85| Parser[Regex Table & Score Parser]
    Paddle -->|Confidence < 0.85| Tesseract[Tesseract OCR Fallback]
    
    Tesseract -->|Confidence >= 0.80| Parser
    Tesseract -->|Confidence < 0.80| TrOCR[TrOCR Vision Transformer]
    
    TrOCR -->|Confidence >= 0.75| Parser
    TrOCR -->|Unresolved / Low Res| CloudVision[Gemini / Groq Multimodal Vision API]
    
    CloudVision --> Parser
    Parser --> MatchRecord[Validated Match Record]
    MatchRecord --> OperatorReview[Operator Review & DB Sync]
```

---

## 7. Error Handling & Privacy Architecture

All server errors pass through `lib/errors.ts`:
- **Database Connection Strings**: Automatically redacted (`postgres://...` stripped).
- **Authentication Tokens**: Bearer tokens and Supabase JWTs stripped from error traces.
- **Internal Stack Traces**: Sanitized before serialization to client components.
- **Auditable Logging**: Safe operational logs with correlation identifiers.


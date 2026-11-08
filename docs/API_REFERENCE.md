# API and Server Actions Reference

This document provides a technical reference for all HTTP Route Handlers (`app/api/*`) and Server Actions (`app/actions/*`) implemented in the Skullbreaker Tournament platform.

---

## 1. REST API Route Handlers

### Registration & Payment Endpoints

#### `POST /api/register`
- **Purpose**: Creates a pending tournament registration and initializes a Razorpay order.
- **Authentication**: Authenticated user session or anonymous player submission.
- **Request Body (JSON)**:
  ```json
  {
    "tournamentId": "UUID",
    "teamName": "string (required)",
    "captainName": "string (required)",
    "captainPhone": "string (required)",
    "captainEmail": "string (required)",
    "players": [
      { "name": "string", "inGameId": "string" }
    ],
    "logoUrl": "string (optional Supabase storage URL)"
  }
  ```
- **Response**:
  - `200 OK`: `{ "success": true, "orderId": "order_xxx", "amount": 3000, "currency": "INR", "teamId": "UUID" }`
  - `400 Bad Request`: `{ "error": "Tournament is full or registration closed" }`
- **Error Redaction**: Internal database errors are sanitized before returning.

#### `POST /api/register/verify-payment`
- **Purpose**: Validates Razorpay payment signature and confirms team registration.
- **Authentication**: Open / Server-verified HMAC.
- **Request Body (JSON)**:
  ```json
  {
    "razorpay_order_id": "string",
    "razorpay_payment_id": "string",
    "razorpay_signature": "string",
    "teamId": "UUID",
    "tournamentId": "UUID"
  }
  ```
- **Validation**: Verifies HMAC-SHA256 signature using `RAZORPAY_KEY_SECRET`. Idempotent against repeat submissions.
- **Response**:
  - `200 OK`: `{ "success": true, "registrationId": "CTX-BGMI-001" }`
  - `400 Bad Request`: `{ "error": "Invalid payment signature" }`

---

### Computer Vision OCR Integration Endpoints

#### `GET /api/ocr/active-matches`
- **Purpose**: Returns active tournament matches requiring scorecard OCR processing.
- **Authentication**: Authenticated tournament admin or operator session.
- **Query Parameters**:
  - `tournamentId` (optional UUID filter)
- **Response**:
  - `200 OK`:
    ```json
    [
      {
        "roomId": "UUID",
        "roomNumber": 1,
        "stageId": "UUID",
        "tournamentTitle": "Apex Championship",
        "status": "LIVE"
      }
    ]
    ```

#### `GET /api/ocr/match-details`
- **Purpose**: Returns expected squads, player IDs, and assigned slots for a match room to prime the OCR regex parser.
- **Query Parameters**:
  - `roomId` (required UUID)
- **Response**:
  - `200 OK`:
    ```json
    {
      "roomId": "UUID",
      "slots": [
        { "slotNumber": 1, "teamName": "Team Hydra", "teamId": "UUID" }
      ]
    }
    ```

#### `POST /api/match-update`
- **Purpose**: Updates live match score and frags from the OCR Web Studio or manual operator entry.
- **Authentication**: Tournament Admin or privileged service role.
- **Request Body (JSON)**:
  ```json
  {
    "roomId": "UUID",
    "matchNumber": 1,
    "scores": [
      { "teamId": "UUID", "placement": 1, "kills": 12, "pts": 27 }
    ]
  }
  ```
- **Response**: `200 OK` on successful ledger commit.

---

### Administrative & Utility Endpoints

#### `GET /api/admin/search-users`
- **Purpose**: Allows organization administrators to search registered users to invite them to organization staff.
- **Authentication**: Organization Admin / Staff.
- **Query Parameters**: `q` (search term).

#### `POST /api/admin/generate-message`
- **Purpose**: Formats tournament announcements, room IDs, and passwords into WhatsApp/Discord-ready broadcast templates.
- **Authentication**: Admin session.

#### `GET /api/admin/image-proxy`
- **Purpose**: Secure server-side image proxy to fetch external team logos without triggering CORS or mixed-content browser warnings.

---

## 2. Server Actions Reference (`app/actions/*`)

Server Actions run securely on the server and are called directly from React client components.

### `app/actions/v2-admin.ts`
- **`saveTournamentStage(stageData)`**:
  - Creates or updates a multi-stage tournament phase (e.g. Round 1, Semifinals).
  - Enforces organization admin permissions via Supabase session.
- **`generateQualifierRoomsAction(stageId, totalRooms, slotsPerRoom)`**:
  - Partitions qualified teams into balanced qualifier match rooms using `lib/qualifier-engine.ts`.
- **`publishRoomCredentials(roomId, credentials)`**:
  - Securely publishes Room ID and Password, emitting update events to squad captains.

### `app/actions/org-admin.ts`
- **`createOrganization(formData)`**:
  - Registers a new multi-tenant organization, assigning the current user as `owner`.
- **`updateOrganizationBranding(orgId, brandingConfig)`**:
  - Updates organization logo, theme colors, and custom domain mapping.
- **`manageOrgMember(orgId, userId, role)`**:
  - Promotes, demotes, or removes organization staff members.

### `app/actions/auth-actions.ts`
- **`signInWithPassword(formData)`**:
  - Authenticates email and password via Supabase Auth and establishes HTTP-only session cookies.
- **`signUp(formData)`**:
  - Registers new user account with profile defaults.
- **`signOut()`**:
  - Invalidates active Supabase session and clears browser cookies.

### `app/actions/stage-actions.ts`
- **`advanceTeamsToNextStage(currentStageId, nextStageId, ruleConfig)`**:
  - Evaluates tournament stage leaderboard points, selects top N teams, and seeds the next stage.


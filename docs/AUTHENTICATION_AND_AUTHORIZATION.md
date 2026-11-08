# Authentication and Authorization

This document provides a technical specification of authentication, session management, role-based access control (RBAC), and multi-tenant data isolation in the Skullbreaker Tournament platform.

---

## 1. Authentication Architecture

The platform utilizes **Supabase Auth** for identity management:
- **Session Mechanism**: Cryptographically signed JSON Web Tokens (JWT) stored in HTTP-only, secure, SameSite cookies.
- **Server-Side Integration**: Built on `@supabase/ssr` to ensure server components, API routes, and Server Actions reliably access and verify the authenticated session.
- **Identity Types**: Email & password authentication with email verification support.

```mermaid
sequenceDiagram
    autonumber
    actor User as Client Browser
    participant Action as Server Action (auth-actions.ts)
    participant Supabase as Supabase Auth Service
    participant DB as PostgreSQL Database

    User->>Action: Submit Email & Password
    Action->>Supabase: signInWithPassword({ email, password })
    Supabase-->>Action: Session JWT & Refresh Token
    Action-->>User: Set-Cookie (HTTP-only session)
    User->>Action: Subsequent request (e.g., Register Squad)
    Action->>DB: Query with authenticated user context
    DB-->>Action: RLS-checked query result
```

---

## 2. Role-Based Access Control (RBAC)

The platform defines distinct user roles with hierarchical capabilities:

| Role | Scope | Description |
| :--- | :--- | :--- |
| **Anonymous Visitor** | Global | Can browse public tournaments, view published leaderboards, and read tournament rules. |
| **Authenticated Player** | User | Can update their personal profile, view registered matches, and register for tournaments. |
| **Squad Captain** | Squad / Team | Designated leader of a registered team. Can edit squad roster, submit match check-in, and view room credentials. |
| **Organization Staff** | Organization | Can manage match rooms, input scores, and review OCR captures for their organization. |
| **Organization Owner** | Organization | Full administrative control over organization settings, billing, tournaments, branding, and member invitations. |
| **Platform Super-Admin** | System | Cross-organization access for platform management and global configuration. |

---

## 3. Row Level Security (RLS) & Multi-Tenant Isolation

Row Level Security is enabled on **all 28 database tables**.

### Security Invariants:
1. **Never Trust the Client**: Frontend conditional rendering (e.g. hiding an admin button) is purely for UX. The PostgreSQL database rejects unauthorized operations regardless of what the client requests.
2. **Organization Isolation**: Every tournament and stage belongs to an `organization_id`. Membership is verified via `organization_members`:
   ```sql
   -- Example RLS Policy on tournaments
   CREATE POLICY "Org admins can manage tournaments"
     ON tournaments
     FOR ALL
     USING (
       auth.uid() IN (
         SELECT user_id FROM organization_members
         WHERE organization_id = tournaments.organization_id
         AND role IN ('owner', 'admin')
       )
     );
   ```
3. **Room Credentials Security**: Room IDs and passwords stored in `qualifier_rooms` are only readable by organization admins and squad captains assigned to that specific room slot.

---

## 4. Common Authorization Errors

- **`403 Forbidden / RLS Violation`**: Occurs when an authenticated user attempts to modify tournament settings or roster details without appropriate captain or organization privileges.
- **`Session Expired`**: When a session JWT expires and refresh fails, Server Actions redirect the client to `/login` with a `returnUrl` parameter.


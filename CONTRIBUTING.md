# Contributing to Skullbreaker

Thank you for your interest in contributing to the Skullbreaker Tournament platform! This project is open-source and maintained under the MIT License.

---

## 1. Code of Conduct

We are committed to providing a friendly, safe, and welcoming environment for all contributors regardless of experience level, background, or identity. Please maintain professional, respectful discourse in issues, pull requests, and discussions.

---

## 2. Getting Started

### Prerequisites
- Node.js 20.x or higher
- npm 10.x or higher
- Git

### Setting Up Your Fork
1. Fork the repository on GitHub.
2. Clone your fork locally:
   ```bash
   git clone https://github.com/your-username/skullbreaker_tournament.git
   cd skullbreaker_tournament
   ```
3. Create a local branch:
   ```bash
   git checkout -b feat/your-feature-name
   ```
4. Install dependencies:
   ```bash
   npm install
   ```
5. Copy environment template and configure local Supabase test instance:
   ```bash
   cp .env.example .env.local
   ```

---

## 3. Development & Testing Standards

Before submitting changes, ensure your code satisfies the following quality checks:

### Run the Test Suite
```bash
npm run test
```
All existing tests must pass. Add new unit tests in `__tests__/` for any new business logic or utility engines.

### Production Build Check
```bash
npx next build --webpack
```
Verify that the production build completes with exit code 0 and zero TypeScript or Next.js compilation errors.

### Code Guidelines
- **Type Safety**: Write strict TypeScript without using `any`.
- **Server Actions**: Place `"use server";` on line 1 before imports.
- **Error Handling**: Sanitize internal database errors and credentials using `lib/errors.ts`.
- **Database Migrations**: Add new migrations as timestamped files in `supabase/migrations/` and run `npm run db:schema`. Never rewrite historical migrations.

---

## 4. Submitting a Pull Request

1. Commit your changes with clear, descriptive commit messages following Conventional Commits (e.g., `feat: add double elimination bracket support`, `fix: sanitize webhook payload`).
2. Push your branch to GitHub:
   ```bash
   git push origin feat/your-feature-name
   ```
3. Open a Pull Request against the `master` (or `main`) branch.
4. Describe the changes, motivation, and verification steps in your PR description.


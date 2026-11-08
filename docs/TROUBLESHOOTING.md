# Troubleshooting & Common Issues

A reference for diagnosing and resolving common issues encountered during development, installation, database migrations, and production operations.

---

## 1. Build & Compilation Issues

### `Failed to fetch font from Google Fonts`
- **Cause**: In restricted or air-gapped CI/CD environments without external network access, Next.js font optimization may fail when calling Google Fonts.
- **Resolution**: The project uses offline system font variable fallbacks in `app/layout.tsx`. Ensure you do not reintroduce direct external font fetches from `next/font/google`.

### `Turbopack process exited unexpectedly on Windows`
- **Cause**: Turbopack process spawning on certain Windows PowerShell and sandbox configurations can fail with child-process connection errors.
- **Resolution**: Use the verified Webpack build flag:
  ```bash
  npx next build --webpack
  ```

### `The 'use server' directive must be at the top of the file`
- **Cause**: `"use server";` placed after imports in Server Action files causes Next.js compilation errors.
- **Resolution**: Always place `"use server";` on line 1 of any Server Action file (e.g., `app/actions/v2-admin.ts`) before any `import` statements.

---

## 2. Database & Migration Issues

### `relation "public.tableName" does not exist`
- **Cause**: Database migrations were not executed in chronological order or an unmigrated table was referenced.
- **Resolution**: Run the full migration sequence or execute the consolidated schema snapshot:
  ```bash
  # Check migration integrity:
  node scripts/verify-db.js
  ```

### `new row violates row-level security policy`
- **Cause**: Supabase Row Level Security (RLS) is rejecting the operation because the active session does not possess the required role, tenant ownership, or authentication context.
- **Resolution**:
  - For player/captain actions: Ensure the user is authenticated and is the assigned captain of the squad.
  - For tournament management: Ensure the user is a verified member of the parent organization.
  - For server-side administrative tasks: Use `SUPABASE_SERVICE_ROLE_KEY` via server SSR clients.

---

## 3. Computer Vision & OCR Subsystem Issues

### `TesseractNotFoundError`
- **Cause**: Tesseract executable is not installed on the system or is not present in the system `PATH`.
- **Resolution**:
  - On Ubuntu/Debian: `sudo apt-get install tesseract-ocr`
  - On macOS: `brew install tesseract`
  - On Windows: Install Tesseract via official installer and add `C:\Program Files\Tesseract-OCR` to `PATH`.

### `CUDA out of memory` during TrOCR execution
- **Cause**: High batch sizes on GPUs with limited VRAM.
- **Resolution**: TrOCR falls back to CPU automatically if GPU memory is exhausted, or falls back to PaddleOCR / cloud vision providers. You can force CPU execution by setting `device="cpu"` in `ocr_system/core_engine.py`.

---

## 4. Payment & Webhook Issues

### `Invalid webhook signature`
- **Cause**: The `RAZORPAY_WEBHOOK_SECRET` environment variable does not match the secret configured in the Razorpay merchant dashboard.
- **Resolution**: Verify that the exact secret string is configured in both `.env.local` and the Razorpay Webhooks settings page.


# Dependency Inventory & Management Policy

This document details all direct dependencies, runtimes, and licenses powering the tournament platform.

---

## 1. Production Node.js Dependencies

| Package | Version | Purpose | License |
| :--- | :--- | :--- | :--- |
| `next` | `16.2.7` | Full-stack React framework (App Router) | MIT |
| `react` / `react-dom` | `19.2.4` | UI component library | MIT |
| `@supabase/supabase-js` | `^2.107.0` | Official Supabase PostgreSQL client | MIT |
| `@supabase/ssr` | `^0.12.0` | Server-Side cookie authentication helper | MIT |
| `zod` | `^4.4.3` | Schema definition & input validation | MIT |
| `gsap` / `@gsap/react` | `^3.15.0` / `^2.1.2` | High-performance overlay animations | Standard GSAP License |
| `lucide-react` | `^1.17.0` | Production icon system | ISC |
| `sharp` | `^0.35.3` | Server-side image optimization & transforms | Apache-2.0 |
| `date-fns` | `^4.4.0` | Modern date & time formatting utilities | MIT |
| `bcryptjs` | `^3.0.3` | Password hashing for local admin sessions | MIT |
| `framer-motion` | `^12.43.0` | Declarative UI animations & page transitions | MIT |
| `html-to-image` | `^1.11.13` | Client-side DOM-to-canvas rendering | MIT |

---

## 2. Dev & Tooling Dependencies

| Package | Version | Purpose |
| :--- | :--- | :--- |
| `typescript` | `^5` | Static type checking |
| `tailwindcss` / `@tailwindcss/postcss` | `^4` | Utility-first styling framework |
| `eslint` / `eslint-config-next` | `^9` / `16.2.7` | Code quality and linting |
| `vitest` / `vite` | `^5.0.2` / `^8.3.1` | Fast unit & regression test runner |

---

## 3. Python OCR Dependencies (`ocr_system/requirements.txt`)

| Package | Purpose |
| :--- | :--- |
| `opencv-python` | Image preprocessing, binarization, and bounding box cropping |
| `numpy` | Matrix operations for frame processing |
| `mss` | Ultra-fast cross-platform screen and OBS monitor capturing |
| `paddleocr` | Deep learning OCR engine for Asian character and stylized text extraction |
| `transformers` / `Pillow` | TrOCR transformer fallback for low-confidence text regions |
| `requests` | HTTP client for syncing scores to `/api/match-update` |
| `python-dotenv` | Loads `.env` configuration securely |


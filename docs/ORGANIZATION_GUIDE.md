# Multi-Tenant Organization & Partner Hosting Guide

The platform features built-in white-label multi-tenancy allowing gaming clans, colleges, and esports organizations to run branded tournament hubs.

---

## 1. Applying for an Organization Hub

1. Visit the **Organizer Portal** at `/org`.
2. Select a prepaid pass plan (e.g., Starter Pass, Pro Series, or Elite League).
3. Complete the online organization registration:
   - **Organization Name**: Your brand name.
   - **Custom Subdomain / Slug**: URL prefix (e.g. `/o/myclan`).
   - **Primary Game Focus**: Mobile battle royale, tactical shooters, etc.
4. Once created, manage your organization at `/o/[orgSlug]/admin`.

---

## 2. White-Label Branding Customization

In `/o/[orgSlug]/admin/branding`:
- **Colors**: Set your primary brand color, accent color, and dark background.
- **Logos**: Upload custom organization logos and favicons.
- **Payment Details**: Configure your clan's direct UPI ID and QR code for direct registration fee collection.

---

## 3. Custom Legal & Anti-Cheat Policies

In `/o/[orgSlug]/admin/policies`:
- Override platform defaults with your own organization terms, refund guidelines, and tournament rulebooks.
- All tournament participants registering under your organization hub automatically view and agree to your customized policies.

---

## 4. Wallet & Credit Ledger

- View your active tournament credits in `/o/[orgSlug]/admin/billing`.
- Credits are deducted on tournament publication and automatically refunded if an event is canceled prior to match start.


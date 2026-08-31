# SkullBreaker Future Task & Feature Backlog

This document tracks upcoming features, enhancements, integrations, and compliance milestones identified for future development phases of the SkullBreaker Esports Platform.

---

## 1. Export, Media & Social Automation
- [ ] **1-Click Social Media Graphic Generator**: Automatically render and download branded scorecards optimized for Instagram (1:1 Post, 9:16 Story) and Twitter/X with top fraggers, match rankings, and sponsor logos.
- [ ] **Printable PDF Summary Reports**: Generate official match-day event summaries with full kill points, placement breakdowns, and referee signatures for college festival submissions.
- [ ] **Branded Participation & Winner Certificates**: 1-click generation of verifiable digital PDF certificates with QR codes for participants and winners.

---

## 2. Match Operations & Automation Engine
- [ ] **WhatsApp / SMS Automated Room Dispatch**: Send Room ID and Password directly to verified team captains via WhatsApp/SMS 15 minutes before match start.
- [ ] **Multi-Stage Tournament Pipelines**: Support complex group stages with progression pathways (e.g., Round 1: 4 Groups of 20 Teams $\rightarrow$ Semifinals $\rightarrow$ Grand Finals) with automated point resets or carry-overs.
- [ ] **Interactive Visual Tournament Brackets**: Dynamic single-elimination, double-elimination, and Swiss-system bracket visualizer for Valorant, PC, and 1v1 titles.
- [ ] **Check-In & Slot Confirmation Timer**: Mandatory 30-minute pre-match captain check-in window with automated slot reallocation to waitlisted teams if a roster fails to check in.

---

## 3. Broadcast Graphics & Casters Toolkit
- [ ] **Multiple OBS Overlay Graphic Themes**: Choose between Cyberpunk, Crimson Neon, Clean Minimal, and Varsity College festival streaming overlay aesthetics.
- [ ] **Caster Lower-Thirds & Ticker Overlays**: Live broadcast overlays with real-time match ticker, commentator name cards, and match-point alert popups.
- [ ] **Hotkey / Stream Deck Integration**: Stream Deck plugin or hotkey triggers for instant MVP fragger spotlights, kill leaderboards, and sponsor banner rotations.
- [ ] **Live Twitch / YouTube Multi-Stream Embed**: Embed multiple caster viewpoints and official live streams directly onto the organization's public subdomain.

---

## 4. Player Profile, Team Management & Community
- [ ] **Captain Self-Service Roster Portal**: Allow team captains to submit substitute players or update in-game IDs (IGNs) up until the roster lock deadline.
- [ ] **Player Career Profiles & Public Statistics**: Public player cards tracking historical K/D ratios, matches played, total chicken dinners/booyahs, and tournament prize earnings across all organizations.
- [ ] **Discord Bot Integration**: Auto-assign tournament participant roles in the organizer's Discord server, announce live room credentials, and post automated points table updates.
- [ ] **Clan Scrims Leaderboard & Monthly Standings**: Cumulative points engine for organizations running daily or weekly scrim series.

---

## 5. Financial, Prize Pool & Business Tools
- [ ] **Automated Prize Distribution Calculator**: Automated payout splits (e.g., 50% 1st, 30% 2nd, 20% 3rd + ₹500 Top Fragger) with digital payout receipts for winners.
- [ ] **Dynamic Tournament ROI & Profit Simulator**: Interactive tool for organizers to simulate ticket prices, entry fees, prize pools, and hosting costs.
- [ ] **Commercial Invoices & GST Receipts**: In-app generation of downloadable GST-compliant tax invoices for registered colleges, gaming cafes, and corporate brand campaigns.

---

## 6. Anti-Cheat, Fair Play & Platform Integrity
- [ ] **Cross-Organization Shared Blacklist**: Platform-wide database tracking confirmed hackers, toxic players, and payment fraudsters across all tenant organizations.
- [ ] **Community Dispute & Video Evidence Queue**: Formal ticket submission queue where captains can submit timestamped screen recordings of suspicious gameplay for admin review.
- [ ] **BGMI Character ID & Device Fingerprint Verification**: Validate player character IDs against known esports blacklists before confirming slot allotment.

---

## 7. Custom Domains & White-Label Enhancements
- [ ] **Custom Apex Domain Mapping**: Enable organizers to point their own custom domain (e.g., `events.godlikeesports.com` or `cup.campusgaming.in`) with automated Cloudflare SSL certificates.
- [ ] **Custom Transactional Email Sender**: Deliver player registration receipts and match reminders using the organization's own custom SMTP / domain email address.
- [ ] **Custom Registration Form Builder**: Allow organizers to add custom player fields (e.g., College Roll Number, Discord Tag, T-shirt Size) to the registration form.

---

## 8. Mobile App & PWA (Progressive Web App)
- [x] **Installable Mobile PWA**: Allow organizers and players to install the portal as a home-screen app with offline caching and native push notifications for room credentials. (Completed)

---

## 9. Legal, Policy & Compliance Pages
- [ ] **Terms of Service (`/terms`)**: Platform terms of use, organizer responsibilities, player conduct guidelines, and liability disclaimers.
- [ ] **Privacy Policy (`/privacy`)**: Data retention policies, user information handling, and Indian IT Act compliance.
- [ ] **Refund Policy (`/refunds`)**: Clear tournament cancellation rules and wallet credit refund guidelines.
- [ ] **Security & Data Isolation (`/security`)**: Technical architecture overview documenting PostgreSQL database isolation, encryption in transit, and staff access controls.

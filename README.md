<div align="center">

# ⚡ LifeHub — Personal Command Center

**An all-in-one personal operating system for finances (₹), investments, daily tasks, collectibles, and a public portfolio.**

[![Live Demo](https://img.shields.io/badge/Live_App-Open_LifeHub-4f46e5?style=for-the-badge&logo=githubpages&logoColor=white)](https://itsanji-dev.github.io/superbase/)
[![Supabase](https://img.shields.io/badge/Backend-Supabase_Postgres-10b981?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com)
[![Security](https://img.shields.io/badge/Security-Row_Level_Security-0ea5e9?style=for-the-badge&logo=postgresql&logoColor=white)](#security--architecture)
[![PWA Ready](https://img.shields.io/badge/Platform-PWA_Installable-f59e0b?style=for-the-badge&logo=pwa&logoColor=white)](#progressive-web-app-pwa)

👉 **[Launch Live Web Application](https://itsanji-dev.github.io/superbase/)**

</div>

---

## 📖 Overview

**LifeHub** is a responsive, multi-user personal management web application built with zero build-step overhead. Designed with an adaptive **desktop left-sidebar** and **mobile bottom navigation bar**, it works seamlessly offline in **Demo Mode (`localStorage`)** and syncs securely to the cloud via **Supabase** when signed in.

### ✨ Core Modules

| Module | Description |
| :--- | :--- |
| **📊 Dashboard** | Real-time KPI overview tracking Net Worth, Cash Balance, Investment Gains (₹), Open Tasks, and a running balance trend chart. |
| **✅ Tasks** | Daily task manager with due dates, completion states, and automatic dashboard sync. |
| **💰 Money** | Income and expense ledger formatted in **Indian Rupees (₹)** with category tagging and net balance calculation. |
| **📈 Investments** | Unified portfolio tracker consolidating holdings across multiple brokers/apps with invested capital, current value, and P&L (%). |
| **🏛️ Collections** | Interactive digital display shelf to organize and reorder real-world collectibles per user (architected for Three.js 3D room upgrade). |
| **🪪 Portfolio** | Customizable public profile card with a dedicated, read-only shareable URL (`?public=<user_id>`). |

---

## 🔒 Security & Architecture

LifeHub enforces strict database-level isolation so multiple users can safely share the same deployment:

- **PostgreSQL Row-Level Security (RLS):** Every private table (`tasks`, `transactions`, `holdings`, `collection_items`) enforces `auth.uid() = user_id` policies—users can only query, insert, update, or delete their own records.
- **Scoped Public Profiles:** The `profiles` table allows public `SELECT` access solely for rendering shared portfolio links while restricting `INSERT` and `UPDATE` operations to the authenticated owner.
- **Zero Exposed Secrets:** Only the public `SUPABASE_ANON_KEY` is used client-side; all authentication tokens and OAuth redirects are handled securely by Supabase Auth (Google OAuth & Email/Password).

---

## 📂 Repository Structure

```text
superbase/
├── index.html      # Complete single-page application (UI, state management, Supabase client, Chart.js)
├── manifest.json   # Web App Manifest for standalone mobile & desktop installation
├── sw.js           # Service Worker for offline resilience and PWA support
└── README.md       # Project documentation

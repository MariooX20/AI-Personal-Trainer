# FitCoach — Bilingual AI Fitness & Nutrition Platform

**FitCoach** is a full-stack, bilingual (**Arabic RTL / English LTR**) AI-powered fitness coaching and nutrition tracking platform built with **React**, **Express**, **Supabase (PostgreSQL + RLS)**, and **Google Gemini**.

Unlike generic wrapper apps that let LLMs invent calories and unsafe workouts, FitCoach separates **deterministic sports nutrition science** (Mifflin-St Jeor equations and safety bounds) from **AI personalization**, wrapped in strict Zod schema contracts and database Row Level Security.

---

## ✨ Key Features

### 🏋️ Smart Training & Hybrid Splits
- **Hybrid Dual-Split Onboarding:** Select 1 or combine up to **2 workout splits** (e.g., *Arnold Split + Push Pull Legs*) across `2–6` training days; the AI generates an integrated weekly program balancing muscle volume.
- **Interactive 7-Day Weekly Schedule:** Assign which workout day falls on each day of the week (`Saturday – Friday`) and designate rest days on the **Dashboard**, dynamically syncing **Today's Workout** and linking directly to that session.
- **Per-Set Weight Logging:** Enter weights individually for every prescribed set (`Set 1 .. Set N`) with automatic `localStorage` draft saving mid-workout so refreshes never wipe your sets.
- **Exercise Guidance:** Expandable instructions and exercise alternatives localized cleanly.

### 🥗 Deterministic Nutrition & Bilingual AI Food Assistant
- **Science-Backed Calorie & Macro Targets:** Calculates BMR, TDEE, and daily macro targets deterministically with safety floors (`1200 kcal` female / `1500 kcal` male, minimum `100g` carbs).
- **Conversational AI Food Assistant:** Understands Egyptian Arabic and English, maintains **multi-turn conversation history** (`chat_messages`), logs verified database foods, and **dynamically estimates macros** for unlisted local or everyday dishes (e.g., *French fries, shawarma, koshary*) with one-click logging confirmation.
- **Daily Food Tracker:** Log foods via database search, active plan meals, recent history, custom entries, or copying yesterday's meal, with real-time `MacroRing` and progress bars.

### 📈 Progress & Personal Records (PRs)
- Log body weight and body measurements (`waist`, `chest`, `arm`, `hips`).
- Interactive weight trend chart (`Recharts`).
- Automatic **Personal Records (PR)** extraction across multi-set workout logs showing peak lift weight, set progression, and date achieved.

### 🌐 Bilingual Experience & Performance
- Seamless **Arabic (RTL)** & **English (LTR)** switching persisted to user profiles and `localStorage`, plus one-click plan language regeneration when switching languages.
- Route-level code splitting via `React.lazy` + `Suspense`, protected by a global `ErrorBoundary`.

---

## 🧱 Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 18, Vite 5, Tailwind CSS 3, React Router v6, i18next / react-i18next, Recharts, Lucide React |
| **Backend** | Node.js (ESM), Express 4, Zod, Helmet, CORS, `express-rate-limit` |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Row Level Security, Triggers) |
| **AI Engine** | Google Gemini API (Multi-model cascade fallback, `AbortSignal.timeout`, auto-retry on 429/503) |

---

## 📁 Project Structure

```text
fitcoach/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # AppLayout, FoodAssistant, AuthShell, ErrorBoundary, ui/
│       ├── hooks/           # usePlans (plans, logs, food totals, weekly schedule)
│       ├── i18n/            # Bilingual locales (ar.json, en.json) & RTL direction handler
│       ├── lib/             # Supabase client & AuthContext
│       └── pages/           # Landing, Auth, Onboarding, Dashboard, Workout, Nutrition, Tracker, Progress
├── server/                  # Express REST API
│   └── src/
│       ├── middleware/      # JWT user verification via Supabase (requireUser)
│       ├── prompts/         # Workout, meal plan, and conversational food assistant prompts
│       ├── routes/          # /api/plans & /api/food-assistant endpoints
│       ├── schemas/         # Zod validation contracts
│       └── services/        # Nutrition formulas, LLM fallback client, DB admin
├── supabase/                # SQL schema, email sync trigger, and food database seeds
│   ├── schema.sql
│   ├── add_email_to_profiles.sql
│   ├── seed_foods.sql
│   ├── seed_foods_2.sql
│   └── seed_foods_expanded.sql
├── .env.example
└── .gitignore
```

---

## 🚀 Getting Started

### 1. Database Setup (Supabase)
1. Create a free project on [Supabase](https://supabase.com/).
2. Open the **SQL Editor** in your Supabase Dashboard and run:
   - [`supabase/schema.sql`](supabase/schema.sql) — creates all tables, triggers, and Row Level Security policies.
   - [`supabase/add_email_to_profiles.sql`](supabase/add_email_to_profiles.sql) — *(if upgrading an existing schema)* syncs user emails into `public.profiles` on signup.
   - [`supabase/seed_foods.sql`](supabase/seed_foods.sql) and [`supabase/seed_foods_2.sql`](supabase/seed_foods_2.sql) — core food table.
   - [`supabase/seed_foods_expanded.sql`](supabase/seed_foods_expanded.sql) — *(optional)* 60+ popular Middle Eastern & fitness foods.
3. In **Authentication → URL Configuration**, add `http://localhost:5173/update-password` as a redirect URL.

### 2. Environment Variables
Copy values from `.env.example` into two separate files:

**`client/.env`**
```env
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

**`server/.env`**
```env
PORT=4000
CLIENT_ORIGIN=http://localhost:5173
SUPABASE_URL=your_supabase_project_url
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
LLM_API_KEY=your_google_gemini_api_key
LLM_MODEL=gemini-3.5-flash-lite
```

> ⚠️ Never commit `client/.env` or `server/.env`. Both are excluded in `.gitignore`.

### 3. Install & Run Locally

**Start the Backend API (`http://localhost:4000`)**
```bash
cd server
npm install
npm run dev
```

**Start the Frontend Client (`http://localhost:5173`)**
```bash
cd client
npm install
npm run dev
```

---

## 🔐 API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/health` | Public | Server health check |
| `GET` | `/api/models` | Bearer JWT | Inspect available Gemini models |
| `POST` | `/api/plans/generate` | Bearer JWT | Generate personalized workout & nutrition plans (rate-limited) |
| `POST` | `/api/food-assistant/parse` | Bearer JWT | Parse conversational food message & return macro card (rate-limited) |

---

## ⚠️ Disclaimer
Nutrition calculations, training splits, and AI-generated recommendations are for educational and fitness tracking purposes only and do not substitute for professional medical advice.

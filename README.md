<div align="center">
  <img src="assets/images/kinraidee-wordmark.png" alt="KinRaiDee Logo" width="280" />
  <h1>KinRaiDee (กินไรดี)</h1>
  <p><strong>Stop arguing over what to eat — swipe-vote with friends in real time, combine dietary restrictions, and track your meal nutrition &amp; eco impact.</strong></p>

  <p>
    <a href="#overview">Overview</a> •
    <a href="#screenshots">Screenshots</a> •
    <a href="#features">Features</a> •
    <a href="#tech-stack">Tech Stack</a> •
    <a href="#project-structure">Structure</a> •
    <a href="#getting-started">Getting Started</a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Expo-57-000020?style=for-the-badge&logo=expo&logoColor=white" alt="Expo 57" />
    <img src="https://img.shields.io/badge/React_Native-0.86-20232A?style=for-the-badge&logo=react&logoColor=61DAFB" alt="React Native 0.86" />
    <img src="https://img.shields.io/badge/TypeScript-5.9-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript 5.9" />
    <img src="https://img.shields.io/badge/Supabase-PostgreSQL_%26_Realtime-3FCF8E?style=for-the-badge&logo=supabase&logoColor=white" alt="Supabase" />
    <img src="https://img.shields.io/badge/License-MIT-F7931E?style=for-the-badge" alt="MIT License" />
  </p>
</div>

---

## Overview

**KinRaiDee** is a cross-platform mobile and web application built with Expo, React Native, and Supabase to solve the everyday dilemma of deciding what to eat in a group. Friends create or join a room with a short code, set their dietary vetoes (allergies, halal, vegetarian, low-carbon, or budget), and swipe through curated or custom Thai food decks together until a match is reached. After deciding, users can jump straight to Google Maps to find nearby restaurants and log meals to track daily calories, macros, and estimated sustainability metrics.

## Screenshots

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/screenshots/01-home-lobby.png" alt="KinRaiDee Home & Lobby" width="260" />
      <br /><sub><strong>Home &amp; Group Lobby</strong> — Room code setup, avatars &amp; dietary vetoes</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/02-food-decks.png" alt="KinRaiDee Food Decks" width="260" />
      <br /><sub><strong>Food Decks</strong> — Curated &amp; custom shareable dish decks</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/screenshots/03-nutrition-health.png" alt="KinRaiDee Nutrition & Eco Tracker" width="260" />
      <br /><sub><strong>Health &amp; Eco Tracker</strong> — Daily calories, macros, CO₂e &amp; Zero Waste</sub>
    </td>
  </tr>
</table>

## Features

- **Real-Time Group Rooms & Solo Mode:** Create or join a room via a `KIN` + 3-character room code, customize player nicknames and avatars, and sync lobby participants live via Supabase Realtime.
- **Combined Dietary Veto Filtering:** Automatically merges everyone's food restrictions (no spicy, no beef, no pork, seafood allergy, Halal, Vegetarian, Low CO₂, budget `< 70฿`) to filter out incompatible dishes before voting begins.
- **Swipe Voting & Match Resolution:** Vote Pass (`0`), Like (`1`), or Super Like (`2`) on dish cards (`Animated` / `PanResponder`), with early consensus matching via PostgreSQL triggers (`fn_check_room_match`), score-based round resolution (`resolve_room_round`), re-roll resets, and live reactions.
- **Curated & Custom Food Decks:** Explore built-in decks (e.g., `#DECK-CNX` Wongnai Users' Choice, `#DECK-ECO`, `#DECK-CLEAN`), search by deck code, or create custom group decks with dish photos uploaded to Supabase Storage.
- **Nutrition & Sustainability Tracking:** Log meals to an authenticated account to review daily calories, protein, carbs, and fat alongside estimated carbon footprint (kg CO₂e) and Zero Waste food-waste prevention metrics.
- **Google Maps Discovery, Bilingual UI & Admin Panel:** Open nearby restaurant searches directly in Google Maps from the match screen, toggle seamlessly between Thai (`TH`) and English (`EN`), and manage menus/decks via a role-gated Admin tab.

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Framework & Routing** | Expo SDK 57, React Native 0.86, React 19, React Native Web, Expo Router (`typedRoutes`) |
| **Language & UI** | TypeScript 5.9, IBM Plex Sans Thai custom typography, `Animated` & `PanResponder` |
| **Device APIs** | `expo-location`, `expo-image-picker`, `expo-haptics`, `@react-native-async-storage/async-storage` |
| **Backend & Realtime** | Supabase (PostgreSQL, Row Level Security, SQL Triggers/RPC, Auth, Realtime, Storage) |
| **Build & Distribution** | EAS Build (Android APK / AAB), Expo Metro Web bundler |

## Project Structure

```text
kinraidee/
├── app/
│   ├── (tabs)/               # Tab screens: index (Match/Lobby), decks, two (Health), admin
│   ├── _layout.tsx           # Root layout, font loading & providers
│   └── modal.tsx             # Modal route
├── components/               # SwipeCard, MatchCelebration, LiveInteractionOverlay, NutritionModal, AuthModal, LanguageSwitcher
├── constants/                # Theme Colors & AdminConfig feature flag
├── lib/                      # Supabase client, API layer, i18n (TH/EN), sustainability & meal-date helpers
├── supabase/
│   ├── migrations/           # PostgreSQL schema, RLS policies, match triggers & RPCs
│   └── seed.sql              # Curated Thai food decks and dish data
├── assets/                   # App icons, wordmark, splash screen & IBM Plex Sans Thai fonts
├── docs/                     # Project specifications, system design, test reports & screenshots/
├── app.json                  # Expo & platform configuration
├── eas.json                  # EAS Build profiles
└── package.json              # Dependencies and scripts
```

## Getting Started

### Prerequisites

- **Node.js** `>= 18` (tested on Node.js 24) and **npm**
- A **Supabase** project (with migrations in `supabase/migrations/` and optional `supabase/seed.sql` applied)
- Optional: Android Studio / Xcode / Expo Go for native mobile testing

### Installation

```bash
git clone https://github.com/thatthep123/KinRaiDee.git
cd KinRaiDee
npm install
```

### Environment Variables

Create a `.env` file in the project root based on `.env.example`:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `EXPO_PUBLIC_SUPABASE_URL` | Your Supabase project URL | `https://your-project-ref.supabase.co` |
| `EXPO_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase project public anon key | `your-anon-key-here` |

### Running Locally

```bash
# Start the Expo development server (press 'w' for web, 'a' for Android, 'i' for iOS)
npm start

# Or launch a specific platform directly
npm run web
npm run android
npm run ios
```

## Documentation

Additional project specifications, architecture diagrams, and QA reports are available in [`docs/`](docs/):
- [`docs/PROJECT_SPEC.md`](docs/PROJECT_SPEC.md) — Requirements, roles, and match rules
- [`docs/SYSTEM_DESIGN.md`](docs/SYSTEM_DESIGN.md) — System architecture and ERD
- [`docs/DEMO_GUIDE.md`](docs/DEMO_GUIDE.md) — Walkthrough and demo scenarios
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) — Verification and test results

## Author & License

Built by **[Thatthep](https://github.com/thatthep123)**.  
Licensed under the [MIT License](LICENSE).

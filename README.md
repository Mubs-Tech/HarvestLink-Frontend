# HarvestLink Board — Frontend

- **Course:** CS3139: Web Technologies — End of First Semester Examination (2026/2027)
- **Selected Question:** Question 2 — HarvestLink Board (Local Farmgate Price & Post-Harvest Spoilage Reducer)
- **Student Name:** Abdul Mabarik Mohammed
- **Student Roll No / ID:** 10012440230
- **Lecturer:** Kimkpe Arnold Sylvian
- **Institution:** Academic City University — Faculty of Computational Sciences and Informatics

---

## 1. Project Name & Overview

**Project Name:** HarvestLink Board (Frontend)

**Overview:**  
This repository contains the client-side single-page application (SPA) for **HarvestLink Board**, built with semantic HTML5, responsive CSS3, and vanilla JavaScript. It connects farmers, buyers, educators, and administrators to improve farmgate price visibility, highlight perishable produce early, and share post-harvest storage education across Ghana.

The frontend communicates with a Node.js + Express + PostgreSQL backend API using the Fetch API and JWT Bearer authentication stored in `localStorage`.

### Main Pages & Views (Hash Routing)
- `#home` — Landing page, featured produce, platform stats, community testimonials
- `#markets` — Live **Price Board** dynamically populated from farmer listings with search, region, and crop filters
- `#about` — Mission, vision, and how HarvestLink works
- `#listings` — **Marketplace** produce grid with search/filtering, listing creation (Farmers), inquiry form (Buyers), and edit/remove controls
- `#guides` — **Learning Hub** post-harvest guides with topic chips and keyword search
- `#login` / `#signup` / `#profile` — Authentication and role-based profile management
- `#inquiries` — Buyer reservation requests and Farmer Accept/Decline controls
- `#admin` — **Admin Dashboard** with summary counts, listing moderation, and guide management

---

## 2. Deployment Links (GitHub Pages & Render)

### Live Deployment Links
- **Frontend (GitHub Pages):** `https://YOUR-GITHUB-USERNAME.github.io/harvestlink-frontend/`
- **Backend API (Render Web Service):** `https://YOUR-BACKEND-NAME.onrender.com`
- **Backend Health Check:** `https://YOUR-BACKEND-NAME.onrender.com/api/health`

### GitHub Repositories
- **Frontend Repository:** `https://github.com/YOUR-GITHUB-USERNAME/harvestlink-frontend`
- **Backend Repository:** `https://github.com/YOUR-GITHUB-USERNAME/harvestlink-backend`

> **Note:** In `script.js`, `API_URL` automatically switches between `http://localhost:3000` (when running locally) and your live Render backend URL (when deployed on GitHub Pages).

---

## 3. Login Details (Seeded Test Accounts)

All seeded accounts use the password: `password123`

| Role | Email | Password | Frontend Access |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@harvestlink.com` | `password123` | Admin Dashboard (`#admin`), edit/remove any listing, add/edit guides, view metrics |
| **Farmer** | `farmer@harvestlink.com` | `password123` | Post/edit/remove produce listings (`#listings`), manage inquiries (`#inquiries`) |
| **Buyer** | `buyer@harvestlink.com` | `password123` | Search listings, send reservation inquiries, track status (`#inquiries`) |
| **Educator** | `educator@harvestlink.com` | `password123` | Browse Marketplace and Learning Hub guides (`#guides`) |

New accounts can be registered through the **Get Started / Sign Up** page (`#signup`).

---

## 4. Feature Checklist (Question 2 Requirements)

### 1. Farmer, Buyer & Educator Accounts (15 Marks)
- ✅ Registration form with role selection (`farmer`, `buyer`, `educator`) via `#signup`
- ✅ Login form with JWT token storage via `#login`
- ✅ Profile page (`#profile`) showing email, role badge, location/region, contact, and preferred market
- ✅ Profile update form saving changes via `PUT /api/me`
- ✅ Role-aware header links (Inquiries for Farmer/Buyer, Admin for Admin, Profile/Log out when signed in)

### 2. Produce & Price Listings (15 Marks)
- ✅ Farmers can post produce listings with produce name, variety, quantity, price (GHS), market/location, availability note, and freshness status (`Fresh Harvest`, `Sell Soon`, `Sold Out`)
- ✅ Responsive 3-column image card grid on `#listings` using local `assets/` images mapped automatically by produce type
- ✅ Search and filter listings by produce/variety, market/location, and freshness status
- ✅ Live **Price Board** (`#markets`) dynamically fetches user listings and displays produce, market, region, unit, price, and seller with interactive search, region filter, and crop filter
- ✅ Owners and Admins can edit or remove listings directly from the marketplace cards

### 3. Buyer Inquiries & Post-Harvest Learning Hub (15 Marks)
- ✅ Logged-in Buyers can send an inquiry/reservation message on active listings (`status !== 'Sold Out'`)
- ✅ Inquiries page (`#inquiries`) tracks status badges (`Pending`, `Accepted`, `Declined`)
- ✅ Farmers can Accept or Decline pending inquiries from `#inquiries`
- ✅ Post-Harvest **Learning Hub** (`#guides`) displays storage, drying, and handling guides
- ✅ Topic filter chips (`All guides`, `Storage`, `Post-harvest`, `Farming tips`, `Market skills`) and keyword search input

### 4. Admin Oversight & Market Summary (15 Marks)
- ✅ Admin-only dashboard (`#admin`) restricted by role check in frontend and backend
- ✅ Admins can review, edit, or remove inaccurate/misleading listings
- ✅ Admins can add new guides and update existing guides from `#admin` (and `#guides`)
- ✅ Summary counts displayed at the top of `#admin`: Active listings, Inquiries placed, and Users by role (`admin`, `farmer`, `buyer`, `educator`)

### UI / UX Extras
- ✅ Active navigation link highlighting based on current route hash
- ✅ Normal-colour produce photography (no grayscale/sepia filters)
- ✅ Mobile-responsive header menu and responsive CSS Grid layouts
- ✅ XSS-safe rendering of user-entered text using the `safe()` HTML-escaping helper

---

## 5. Frontend File Structure

```text
harvestlink-frontend/
├── index.html          # Main SPA document (Home, About, Price Board, App container)
├── style.css           # Full responsive styling, theme variables, grid & table layouts
├── script.js           # Hash routing, Fetch API client, Price Board, Marketplace, Admin
├── assets/             # Local images (hero.png, tomatoes.jpg, maize.jpg, cassava.jpg, etc.)
├── .gitignore
└── README.md
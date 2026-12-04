# DataGalactic — B2B Data & Business Support Services

> **Tagline**: Precision Beyond Limits  
> **Business Type**: B2B Data & Business Support Services  
> **Founder & CEO**: Risona R  
> **Location**: Tamil Nadu, India  
> **Business Email**: hello@datagalactic.in | datagalactic2@gmail.com  
> **Phone**: +91 9363164608  
> **Domain**: datagalactic.in  

---

## Overview

DataGalactic is a full-stack B2B Data Entry & Business Support web application built with **React + Vite**, **Node.js + Express**, **Prisma ORM**, and **MySQL** (with automatic hybrid in-memory fallback when offline).

The platform includes:
- A multi-page **User Website** (`Frontend/`) for showcasing services, industries, interactive quote calculation, client testimonials, feedback submission, and verified project enquiry intake.
- An **Admin Portal** (`/admin` route in `Frontend/`) protected by 2-step authentication (Password + Email OTP + JWT) for managing enquiries, leads, and client testimonials in real time via Server-Sent Events (SSE).
- A REST & SSE **API Server** (`Backend/`) powered by Express and **Prisma ORM** connected via a single `MYSQL_URL` variable.

---

## Tech Stack

- **Frontend (`Frontend/`)**: React 19, Vite, React Router DOM, Tailwind CSS v4, Axios, Framer Motion, Lucide React, Canvas 3D Visualizers
- **Backend (`Backend/`)**: Node.js, Express 5, Prisma ORM (`@prisma/client`), Multer, Nodemailer, Helmet, CORS, Express-Rate-Limit, Validator
- **Database**: MySQL via **Prisma ORM** (configured with a single `MYSQL_URL` variable)

---

## Project Structure

```text
DataGalactic/
├── package.json                    # Root script orchestrator
├── vercel.json                     # Root Vercel build config (Frontend)
├── .env.example                    # Root environment variable template
├── Frontend/                       # User Website + Admin Portal UI (React + Vite)
│   ├── public/                     # Static logos, icons, hero images, robots.txt, sitemap.xml
│   ├── src/
│   │   ├── assets/                 # Bundled image & SVG assets
│   │   ├── components/             # All pages, sections, 3D visualizers, modals & AdminPortal
│   │   ├── data/siteData.js        # Structured services, industries & portfolio catalog data
│   │   ├── App.jsx                 # Client router & layout shell
│   │   ├── main.jsx                # React mount point
│   │   └── index.css               # Tailwind CSS v4 styles
│   ├── index.html                  # HTML entry + SEO & Schema.org metadata
│   ├── vite.config.js              # Vite config + /api proxy to http://127.0.0.1:5000
│   └── package.json
└── Backend/                        # All Backend Files & Folders (Express + Prisma)
    ├── api/index.js                # Vercel serverless entrypoint
    ├── prisma/
    │   ├── schema.prisma           # Prisma MySQL schema (Enquiry & Feedback models)
    │   └── seed.js                 # Prisma database seeder (testimonials + demo leads)
    ├── src/
    │   ├── config/db.js            # PrismaClient connection & lifecycle manager
    │   ├── controllers/            # adminController, enquiryController, feedbackController
    │   ├── middleware/             # auth.js (JWT), upload.js (Multer 10MB file upload)
    │   ├── models/                 # Enquiry.js & Feedback.js (Prisma + memory fallback)
    │   ├── routes/                 # adminRoutes, enquiryRoutes, feedbackRoutes
    │   ├── utils/                  # eventBus.js (SSE), mailService.js, security.js
    │   └── server.js               # Express app, CORS, Helmet, rate limiting & startup
    ├── uploads/                    # Uploaded client project attachments
    ├── .env                        # Backend environment variables (MYSQL_URL, SMTP, Admin)
    ├── .env.example                # Backend environment variable template
    └── package.json
```

---

## Database Setup (Prisma + `MYSQL_URL`)

1. Set a single `MYSQL_URL` inside `Backend/.env`:
   ```env
   MYSQL_URL=mysql://username:password@host:port/database?ssl-mode=REQUIRED
   ```
2. Generate the Prisma Client, push the schema to MySQL, and seed initial data:
   ```bash
   cd Backend
   npm run prisma:generate
   npm run prisma:push
   npm run prisma:seed
   ```
3. Optional — open Prisma Studio to inspect and edit records visually:
   ```bash
   cd Backend
   npm run prisma:studio
   ```

---

## How to Run Locally

### 1. Start the Backend Server
```bash
cd Backend
npm start
# Runs on http://0.0.0.0:5000 (Health Check: http://127.0.0.1:5000/api/health)
```

### 2. Start the Frontend Application
```bash
cd Frontend
npm run dev
# Runs on http://localhost:5173 (proxies /api/* to http://127.0.0.1:5000)
```

You can also run root convenience scripts from `DataGalactic/`:
- `npm run frontend` — Start Frontend dev server
- `npm run backend` — Start Backend Express server
- `npm run build` — Build Frontend production bundle
- `npm run prisma:generate` / `npm run prisma:push` / `npm run prisma:seed` — Manage Prisma ORM

---

## API Endpoints

- `GET /` — API metadata & status
- `GET /api/health` — Server & Prisma MySQL connection health
- `POST /api/contact/send-otp` — Dispatch 6-digit email verification OTP
- `POST /api/contact/verify-otp` — Verify client email OTP
- `POST /api/contact` — Submit lead / project quote with optional file upload (`multipart/form-data` or `json`)
- `GET /api/contact/health` — Contact API health & enquiry count
- `POST /api/feedback` — Submit client review / testimonial
- `GET /api/feedback/published` — Fetch published testimonials for the website
- `GET /api/feedback/events` — Public SSE stream for live testimonial updates
- `POST /api/admin/login` — Step 1 Admin login (verifies email + password, sends 6-digit 2FA OTP)
- `POST /api/admin/verify-otp` — Step 2 Admin OTP verification (returns 24h JWT)
- `POST /api/admin/resend-otp` — Resend Admin login OTP
- `GET /api/admin/verify` — Verify Admin JWT session
- `GET /api/admin/stats` — Dashboard KPI counts & DB engine status
- `GET /api/admin/enquiries` — List/filter/search project enquiries
- `PATCH /api/admin/enquiries/:id/status` — Update enquiry status & admin notes
- `DELETE /api/admin/enquiries/:id` — Delete an enquiry
- `GET /api/admin/feedbacks` — List/filter feedback submissions
- `PATCH /api/admin/feedbacks/:id/publish` — Publish/unpublish feedback
- `DELETE /api/admin/feedbacks/:id` — Delete feedback
- `GET /api/admin/download/:filename` — Download uploaded client attachment (protected)
- `GET /api/admin/events` — Admin SSE real-time stream

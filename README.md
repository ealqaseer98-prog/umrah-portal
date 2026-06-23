# بوابة تسجيل العمرة — Umrah Registration Portal (Phase 1)

A React + Supabase demo built by **Codify**. Arabic, right‑to‑left, red/white government theme.

Phase 1 covers: campaign self‑registration with admin approval (linked to a campaign by license number), admin‑managed campaign profiles with auto‑fill, the Umrah / Madinah‑visit application (road/air × Makkah/Madinah/both dynamic form with document uploads), the approve / reject / send‑back‑with‑comment workflow, per‑application history, dashboards with statistics, an SLA timer (orange after 1h, red after 2h), an average‑completion KPI, application‑number tracking, and pending/completed lists.

---

## 1. Prerequisites
- **Node.js** (LTS) — check with `node -v`
- A **Supabase** account (free) — https://supabase.com

## 2. Create the Supabase project
1. In Supabase, **New project**. Note the project URL and the **anon public** key (Project Settings → API).
2. Go to **Authentication → Providers → Email** and **turn OFF "Confirm email"** (so demo sign‑ups work without email verification).
3. Go to **SQL Editor → New query**, paste the contents of `supabase/schema.sql`, and **Run**. This creates all tables, security rules, the storage bucket, and the new‑user trigger.

## 3. Create the admin user (seed)
1. **Authentication → Users → Add user** → e.g. `admin@demo.com` with a password. (Tick "Auto confirm" if shown.)
2. Back in **SQL Editor**, run:
   ```sql
   update profiles set role='admin', status='active' where email='admin@demo.com';
   ```
   (The admin manages everything; in Phase 1 the admin is seeded this way. Creating more admins from inside the app is a later phase.)

## 4. Configure the app
```bash
cp .env.example .env
```
Edit `.env` and paste your values:
```
VITE_SUPABASE_URL=https://YOUR-ref.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR-anon-key
```

## 5. Run
```bash
npm install
npm run dev
```
Open the URL it prints (usually http://localhost:5173).

---

## 6. Try the full flow
1. **Admin**: log in as `admin@demo.com` → **الحملات** → create a campaign profile. Use a license number, e.g. `LIC-12345`.
2. **Campaign**: open `/register`, create an account. Enter the **same license number** (`LIC-12345`) you used for the campaign profile.
3. **Admin**: **طلبات الحسابات** → the request appears, matched to the campaign by license number → **قبول** (links the user to that campaign).
4. **Campaign**: log in → **طلب جديد** → choose بر/جو and the destination → fill the form, upload files → submit.
5. **Admin**: **الرئيسية** → open the request → **موافقة**, **رفض**, or **إعادة للتعديل** (comment required for send‑back). Watch the SLA timer colour and the KPI.
6. **Campaign**: if returned, read the note, edit & resubmit, and reply in the history.

---

## Deployment (to show the client)
- Push to a **private GitHub repo**.
- Import it in **Vercel**, add the two `VITE_SUPABASE_*` environment variables, and deploy → you get a live link to share.

## Notes / next phases
- **Login** is email + password for Phase 1 (email OTP can be added next).
- **Storage**: uploads go to the private `umrah-docs` bucket; admins/campaigns open files via short‑lived signed URLs.
- **On‑premise option**: this demo uses hosted Supabase. If the client requires their own servers, the React frontend and the database schema carry over; the auth/OTP and file‑storage layer would be rebuilt on self‑hosted PostgreSQL (a backend swap, not a restart).

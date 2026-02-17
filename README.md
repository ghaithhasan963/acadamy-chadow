# Water Tanker Platform (Lebanon)

منصة Full Stack لربط المستهلكين بموردي صهاريج المياه.

## Stack
- Backend: Node.js + Express
- Frontend: HTML/CSS/Vanilla JavaScript
- DB: MySQL
- Auth: JWT

## Structure
- `backend/` API server on `http://localhost:5000`
- `frontend/` static pages (يمكن فتحها عبر Live Server على `http://127.0.0.1:5500`)
- `database.sql` DB schema

## Backend Setup
1. ```bash
   cd backend
   npm install
   cp .env.example .env
   ```
2. عدّل متغيرات MySQL و `JWT_SECRET` في `.env`.
3. أنشئ الجداول:
   ```bash
   mysql -u root -p < ../database.sql
   ```
4. شغّل السيرفر:
   ```bash
   npm run dev
   ```

## Frontend Setup
- افتح مجلد `frontend` باستخدام Live Server أو أي static server.
- مثال:
  ```bash
  cd frontend
  python3 -m http.server 5500
  ```

## Main Endpoints
- Auth: `/api/auth/login`, `/api/auth/register/consumer`, `/api/auth/register/supplier`
- Users: `/api/users/me`, `/api/users/suppliers`, profile + quantity + availability endpoints
- Orders: create/list/accept/reject/complete/cancel
- Notifications, Reports, Admin endpoints موجودة ضمن `/api/*`

## Features Implemented
- JWT authentication + role checks
- Multer image upload for supplier truck
- Polling ready pages (30s) للوحة المستهلك والمورد
- Cron job كل دقيقة لتحويل الطلبات المنتهية إلى `expired`
- تصميم responsive بسيط بألوان زرقاء
- Privacy page includes required disclaimers


## Running in VS Code (Quick Guide)
1. Open the project folder in VS Code.
2. Start backend:
   ```bash
   cd backend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. Open frontend in another terminal:
   ```bash
   cd frontend
   python3 -m http.server 5500
   ```
4. Visit:
   - Frontend: `http://127.0.0.1:5500/index.html`
   - Backend health: `http://localhost:5000/health`

> If you see `Cannot GET /` on port 5000, this is expected because backend serves API routes under `/api/*`, not a homepage.

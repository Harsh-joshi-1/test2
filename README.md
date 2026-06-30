# Grey Volk Internal HRMS

A modern, production-ready Internal Human Resource Management System (HRMS) designed for Grey Volk. It automates common HR workflows—such as tracking attendance, managing leave applications, distributing payroll payslips, assigning tasks, and posting corporate announcements—using Role-Based Access Control (RBAC).

---

## 🛠️ Technology Stack

### Backend
- **Core**: Node.js & TypeScript with Express
- **Database**: PostgreSQL (Neon connection wrapper with an in-memory mock fallback)
- **Security**: JWT sessions (Access + Refresh tokens) and Bcrypt password hashing

### Frontend
- **Framework**: React (Vite + TypeScript)
- **Styling**: Tailwind CSS (Premium glassmorphic theme with custom scrollbars)
- **State Management & Queries**: TanStack Query (React Query)
- **Forms**: React Hook Form + Zod validation
- **PDF Generation**: Client-side document assembly using `html2canvas` and `jsPDF`

---

## 📁 Repository Layout

```text
/
├── backend/                  # Express REST API Server
│   ├── src/
│   │   ├── config/           # DB pool setup and mock fallbacks
│   │   ├── database/         # DDL tables schema and seeds
│   │   ├── repositories/     # Data mutations & queries
│   │   ├── services/         # Business logic transactions
│   │   ├── controllers/      # Request handlers & JSON envelopes
│   │   ├── middlewares/      # RBAC authorization filters
│   │   └── app.ts            # Entrypoint
│   └── tsconfig.json
│
└── frontend/                 # React SPA Client
    ├── src/
    │   ├── context/          # Auth Context & global Toast system
    │   ├── components/       # Navigation sidebar
    │   ├── pages/            # View managers (Dashboard, Leaves, Payroll...)
    │   ├── services/         # Axios API clients
    │   ├── App.tsx           # Route switches
    │   └── index.css         # Styling directives
    └── tailwind.config.cjs
```

---

## 🔒 Test Accounts

The local database and mockup layers are pre-seeded with the following credentials (default password is `password123`):

| Role | Email | Password | Name |
| :--- | :--- | :--- | :--- |
| **Employee (Test)** | `test@greyvolk.com` | `password123` | Test User |
| **Employee** | `employee@greyvolk.com` | `password123` | Rohan Mehta |
| **Manager** | `manager@greyvolk.com` | `password123` | Vikram Singh |
| **Finance** | `finance@greyvolk.com` | `password123` | Neha Gupta |
| **HR/Admin** | `admin@greyvolk.com` | `password123` | Aditi Sharma |

---

## 🚀 Running the Application

### 1. Start the Backend Server
Configure your database connection in `backend/.env` (if `DATABASE_URL` is omitted, it will automatically fall back to the in-memory Mock DB layer).
```bash
cd backend
npm install
npm run dev
```

### 2. Start the Frontend Client
```bash
cd frontend
npm install
npm run dev
```
Navigate to [http://localhost:5173](http://localhost:5173) in your browser.

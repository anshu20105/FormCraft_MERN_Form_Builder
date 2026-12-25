# FormCraft

FormCraft is a small, readable MERN form builder designed for **collecting and analysing structured feedback without spreadsheets or manual follow-up.**

Create forms, publish a shareable link, validate submissions on the server, browse or export responses as CSV, and inspect live per-form analytics powered by MongoDB data.

---

## Features

- **Authentication:** Register, login, logout, and session restore using JWT Bearer tokens and `bcrypt` password hashing.
- **Dashboard:** View all forms owned by the signed-in user with draft/published status, question count, response count, quick publish toggle, copy link, and delete.
- **Form Builder:** Edit form title, description, theme color, submit button text, and confirmation message. Add, edit, remove, and reorder questions (Move Up / Move Down buttons) with stable UUIDs so edits don't break historical responses.
  - Supported question types: `short_text`, `long_text`, `multiple_choice`, `checkbox`, `dropdown`, and `rating` (1–5).
- **Publish & Public Link:** Toggle between `draft` and `published`. Only published forms are accessible at `/f/:publicId`.
- **Submissions:** Public respondent view with client- and server-side validation, plus a custom confirmation screen.
- **Response List & CSV Export:** Paginated response table, individual response detail modal, response deletion, and UTF-8 CSV download (RFC 4180 escaped and protected against spreadsheet formula injection).
- **Per-Form Analytics (real data):**
  - Total responses, question count, and active submission days
  - Submissions over time (daily `YYYY-MM-DD` line chart)
  - Option distributions (counts & percentages) for `multiple_choice`, `checkbox`, and `dropdown` questions
  - Average score and 1–5 distribution for `rating` questions
  - Recent text answers (up to 10) for `short_text` and `long_text` questions
- **API Test Suite:** Automated tests using Node's built-in test runner (`node:test`) and `mongodb-memory-server` covering auth, ownership/authorization, submission validation, analytics accuracy, and CSV export.

### Out of Scope
- File uploads
- Drag-and-drop reordering (Move Up / Move Down buttons are used instead)
- User profile / account settings page

---

## Technologies

| Layer | Technologies |
| --- | --- |
| Frontend | React 18, Vite 6, Tailwind CSS v3, React Router v6, Axios, Lucide (`lucide-react`), Recharts |
| Backend | Node.js (ES Modules), Express 4, MongoDB, Mongoose 8, `jsonwebtoken`, `bcrypt`, `dotenv`, `cors` |
| Testing | `node:test`, `node:assert/strict`, `mongodb-memory-server` |

---

## Architecture

```text
Frigga/
├── PLAN.md                        # Initial architecture & API plan
├── README.md
├── .gitignore
├── client/                        # React + Vite frontend
│   ├── .env.example
│   ├── package.json
│   └── src/
│       ├── api/axios.js           # Shared Axios client + Bearer JWT interceptor
│       ├── context/AuthContext.jsx
│       ├── components/            # Navbar, ProtectedRoute, QuestionEditor, QuestionInput
│       └── pages/                 # Login, Register, Dashboard, Builder, PublicForm, Responses, Analytics
└── server/                        # Express + Mongoose backend
    ├── .env.example
    ├── package.json
    ├── app.js                     # Express app factory (imported by server.js & tests)
    ├── server.js                  # Loads env, connects MongoDB, starts HTTP server
    ├── config/db.js               # Mongoose connection helper
    ├── models/                    # User, Form, Response
    ├── routes/                    # authRoutes, formRoutes, publicRoutes, responseRoutes
    ├── controllers/               # authController, formController, publicController, responseController
    ├── middleware/                # authMiddleware (JWT), errorMiddleware (404 + error mapping)
    ├── utils/                     # generateToken, validateAnswers, csvExport
    └── tests/api.test.js          # Integration tests (auth, ownership, validation, analytics, CSV)
```

- **Data flow:** The React client sends requests via Axios (`Authorization: Bearer <token>` on protected routes) to the Express REST API. Controllers enforce ownership (`form.owner.equals(req.user._id)`) and delegate reusable logic to `server/utils/`.
- **Stable question IDs:** Each question has a UUID `id` that links `Response.answers[].questionId` back to its question even after labels change or questions are reordered.
- **Full route and schema details:** See [`PLAN.md`](PLAN.md).

---

## Setup & Installation

### Prerequisites
- Node.js (v20+ recommended; tested with v26)
- npm
- A running MongoDB instance (local MongoDB or MongoDB Atlas URI) — *not required for running API tests, which use `mongodb-memory-server`*

### Install Dependencies

```bash
# Backend
cd server
cp .env.example .env
npm install

# Frontend
cd ../client
cp .env.example .env
npm install
```

### Environment Variables

**`server/.env`** (see `server/.env.example`):
```env
PORT=5000
MONGO_URI=mongodb://127.0.0.1:27017/formcraft
JWT_SECRET=replace_with_a_strong_random_secret
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:5173
```

**`client/.env`** (see `client/.env.example`):
```env
VITE_API_URL=http://localhost:5000/api
```

---

## How to Run

Start the backend and frontend in separate terminals:

```bash
# Terminal 1 — Backend API (http://localhost:5000)
cd server
npm run dev
```

```bash
# Terminal 2 — Frontend App (http://localhost:5173)
cd client
npm run dev
```

### Production Build (Frontend)

```bash
cd client
npm run build
npm run preview
```

### Run API Tests

```bash
cd server
npm test
```

The test suite uses an in-memory MongoDB instance (`mongodb-memory-server`), so it runs independently without modifying your development database.

---

## Known Limitations

- **Client-side JWT storage:** The JWT is stored in `localStorage` for simplicity. For higher-security deployments, consider `httpOnly` `Secure` cookies and CSRF protection.
- **No rate limiting or CAPTCHA:** Public submission endpoints (`/api/public/:publicId/responses`) do not yet include spam protection or rate limiting.
- **In-memory analytics & CSV export:** Analytics and CSV generation load a form's responses in Node.js memory. For very large forms (tens of thousands of responses), migrate analytics to MongoDB aggregation pipelines and stream CSV rows.
- **No pagination on text answers in analytics:** Analytics displays only the 10 most recent responses for `short_text` and `long_text` questions (use the Responses page or CSV export to view all of them).
- **No account/password management UI:** Profile editing, password reset, and email verification are intentionally out of scope.
- **UTC day buckets:** Timeline analytics group submissions by UTC date (`YYYY-MM-DD`).

---

## Screenshots

<!-- Add screenshots here once you capture them -->

| View | Screenshot |
| --- | --- |
| Login / Register | `<!-- TODO: add screenshot path or image -->` |
| Dashboard | `<!-- TODO: add screenshot path or image -->` |
| Form Builder | `<!-- TODO: add screenshot path or image -->` |
| Public Form | `<!-- TODO: add screenshot path or image -->` |
| Responses & CSV Export | `<!-- TODO: add screenshot path or image -->` |
| Analytics | `<!-- TODO: add screenshot path or image -->` |

---

## AI Development Experience with Code0

<!-- TODO: Replace this section with your own honest experience using Code0 on this project. -->

- **What I used Code0 for:** `[TODO: fill in]`
- **What worked well:** `[TODO: fill in]`
- **Where I had to intervene / review / fix:** `[TODO: fill in]`
- **Lessons learned:** `[TODO: fill in]`

---

## Code0 Tasks

<!-- TODO: Fill in 3–5 real tasks you completed with Code0. -->

1. **Task 1:** `[TODO: task title and brief description]`
2. **Task 2:** `[TODO: task title and brief description]`
3. **Task 3:** `[TODO: task title and brief description]`
4. **Task 4 (optional):** `[TODO: task title and brief description]`
5. **Task 5 (optional):** `[TODO: task title and brief description]`

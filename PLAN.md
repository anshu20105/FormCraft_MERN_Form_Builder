# FormCraft — Architecture Plan

FormCraft is a small, readable MERN form builder that solves one clear problem: **collecting and analysing structured feedback without spreadsheets or manual follow-up.**

---

## 1. Tech Stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Frontend | React 18 + Vite | Fast SPA development and build |
| Styling | Tailwind CSS v3 | Utility-first styling, minimal custom CSS |
| Routing | React Router v6 | Client-side pages and protected routes |
| HTTP | Axios | API client with shared base URL and auth interceptor |
| Icons | Lucide (`lucide-react`) | Clean UI icons |
| Charts | Recharts | Line and bar charts for response analytics |
| Backend | Node.js + Express 4 | REST API server (ES Modules) |
| Database | MongoDB + Mongoose 8 | Document storage and schema validation |
| Auth | JWT (`jsonwebtoken`) + `bcrypt` | Stateless Bearer token authentication & salted password hashing |
| Config | `dotenv` | Environment variable loading |

---

## 2. Scope

### In Scope
- **Auth:** Register, login, logout, session restore (`GET /api/auth/me`)
- **Dashboard:** List the signed-in user's forms with status, response count, and quick actions (edit, publish/unpublish, copy link, responses, analytics, delete)
- **Form Builder:** Create/edit title, description, theme color, submit button text, confirmation message, and questions (add, edit, remove, move up/down with buttons). Question types: `short_text`, `long_text`, `multiple_choice`, `checkbox`, `dropdown`, `rating` (1–5)
- **Publish & Public Link:** Toggle between `draft` and `published`, shareable link `/f/:publicId`
- **Submissions:** Public form page with client- and server-side validation, plus custom confirmation screen
- **Response List:** Table of submissions per form, individual response inspection, and delete response
- **CSV Export:** Download all responses for a form as a UTF-8 CSV file (escaped properly and protected against spreadsheet formula injection)
- **Analytics:** Total responses, responses-over-time chart, and per-question charts/summaries (option counts & percentages, average rating, recent text responses)

### Out of Scope
- File uploads
- Drag-and-drop reordering (use simple Move Up / Move Down buttons instead)
- User profile / account settings page

---

## 3. Project Structure

```text
Frigga/
├── PLAN.md
├── README.md
├── .gitignore
├── docs/
│   └── screenshots/               # App screenshots used in README.md
├── client/
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   ├── vite.config.js
│   └── src/
│       ├── index.css
│       ├── main.jsx
│       ├── App.jsx
│       ├── api/
│       │   └── axios.js           # Shared Axios instance + JWT interceptor
│       ├── context/
│       │   └── AuthContext.jsx    # Logged-in user state (login, register, logout)
│       ├── components/
│       │   ├── Navbar.jsx
│       │   ├── ProtectedRoute.jsx
│       │   ├── QuestionEditor.jsx
│       │   └── QuestionInput.jsx
│       └── pages/
│           ├── LoginPage.jsx
│           ├── RegisterPage.jsx
│           ├── DashboardPage.jsx
│           ├── FormBuilderPage.jsx
│           ├── PublicFormPage.jsx
│           ├── ResponsesPage.jsx
│           └── AnalyticsPage.jsx
└── server/
    ├── .env.example
    ├── package.json
    ├── app.js                     # Express app setup, middleware, routes (imported by server.js & tests)
    ├── server.js                  # Loads env, connects MongoDB, starts HTTP server
    ├── config/
    │   └── db.js                  # Mongoose connection helper
    ├── models/
    │   ├── User.js
    │   ├── Form.js
    │   └── Response.js
    ├── routes/
    │   ├── authRoutes.js
    │   ├── formRoutes.js
    │   ├── publicRoutes.js
    │   └── responseRoutes.js
    ├── controllers/
    │   ├── authController.js
    │   ├── formController.js
    │   ├── publicController.js
    │   └── responseController.js
    ├── middleware/
    │   ├── authMiddleware.js      # Verifies JWT, attaches req.user
    │   └── errorMiddleware.js     # Central error handler & 404 handler
    ├── tests/
    │   └── api.test.js            # Integration tests (auth, ownership, validation, analytics, CSV)
    └── utils/
        ├── csvExport.js           # Builds safe CSV string from form + responses
        ├── generateToken.js       # Signs JWT for a user ID
        └── validateAnswers.js     # Validates submitted answers against form questions
```

---

## 4. High-Level Architecture

```mermaid
flowchart LR
    Browser["React + Vite Client\n(Tailwind, Router, Axios, Recharts)"]
    API["Express REST API\n(Routes -> Middleware -> Controllers -> Utils)"]
    DB[("MongoDB\n(Users, Forms, Responses)")]

    Browser -->|"Authorization: Bearer JWT\n(protected endpoints)"| API
    Browser -->|"No auth required\n(/api/public/:publicId)"| API
    API -->|"Mongoose ODM"| DB
```

**Design principle:** Keep controllers short and focused. Reusable logic (JWT signing, answer validation, CSV generation) lives in `server/utils/`. Every protected route checks both authentication (`authMiddleware`) and ownership (`form.owner === req.user._id`).

---

## 5. Database Schemas (Mongoose)

### 5.1 `User`
```js
{
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  createdAt: { type: Date, default: Date.now }
}
```
- Password is hashed with `bcrypt` (10 salt rounds) in a `pre('save')` hook when modified.
- `select: false` ensures password hashes are never returned by default queries.

### 5.2 `Form`
```js
const questionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true }, // Stable UUID generated on creation
    type: {
      type: String,
      required: true,
      enum: ['short_text', 'long_text', 'multiple_choice', 'checkbox', 'dropdown', 'rating']
    },
    label: { type: String, required: true, trim: true },
    required: { type: Boolean, default: false },
    options: { type: [String], default: [] } // Used by multiple_choice, checkbox, dropdown
  },
  { _id: false }
);

const formSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, default: 'Untitled Form' },
    description: { type: String, trim: true, default: '' },
    questions: { type: [questionSchema], default: [] },
    themeColor: { type: String, default: '#4f46e5' },
    submitText: { type: String, trim: true, default: 'Submit' },
    confirmationMessage: {
      type: String,
      trim: true,
      default: 'Thank you! Your response has been recorded.'
    },
    status: { type: String, enum: ['draft', 'published'], default: 'draft' },
    publicId: { type: String, required: true, unique: true, index: true }
  },
  { timestamps: true } // Adds createdAt and updatedAt
);
```
- **Why stable question `id`s?** Editing a question's label, reordering questions, or removing another question will never break the link between existing `Response.answers` and their original question.
- `publicId` is generated on creation (short URL-safe random string via `crypto.randomBytes(6).toString('base64url')`). It only becomes publicly accessible when `status === 'published'`.

### 5.3 `Response`
```js
const answerSchema = new mongoose.Schema(
  {
    questionId: { type: String, required: true }, // Matches Form.questions[].id
    value: { type: mongoose.Schema.Types.Mixed, default: null }
    // string for text/multiple_choice/dropdown, string[] for checkbox, number (1-5) for rating
  },
  { _id: false }
);

const responseSchema = new mongoose.Schema({
  form: { type: mongoose.Schema.Types.ObjectId, ref: 'Form', required: true, index: true },
  answers: { type: [answerSchema], default: [] },
  submittedAt: { type: Date, default: Date.now }
});
```
- Index on `{ form: 1, submittedAt: -1 }` makes response lists and timeline analytics fast.

---

## 6. API Routes

Base URL: `/api`

### 6.1 Health
| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Server liveness check (`{ status: 'ok', service: 'formcraft-server' }`) |

### 6.2 Auth (`/api/auth`)
| Method | Endpoint | Auth | Request Body | Response |
| --- | --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | `{ name, email, password }` | `201 { token, user: { id, name, email, createdAt } }` |
| POST | `/api/auth/login` | Public | `{ email, password }` | `200 { token, user: { id, name, email, createdAt } }` |
| GET | `/api/auth/me` | Bearer | — | `200 { user: { id, name, email, createdAt } }` |

*Note:* Logout is handled on the client by clearing the stored JWT and resetting `AuthContext` (stateless JWT auth).

### 6.3 Forms (`/api/forms`) — All protected + owner-checked
| Method | Endpoint | Request Body | Response |
| --- | --- | --- | --- |
| GET | `/api/forms` | — | `200 [{ ...form, responseCount }]` (sorted by `updatedAt` desc) |
| POST | `/api/forms` | `{ title?, description?, questions?, themeColor?, submitText?, confirmationMessage? }` | `201 form` |
| GET | `/api/forms/:id` | — | `200 form` |
| PUT | `/api/forms/:id` | Editable form fields (replaces/updates questions while preserving existing `id`s) | `200 form` |
| PATCH | `/api/forms/:id/publish` | `{ status: 'draft' \| 'published' }` | `200 form` |
| DELETE | `/api/forms/:id` | — | `200 { message: 'Form deleted' }` (also deletes its responses) |

### 6.4 Public Forms (`/api/public`) — No auth required
| Method | Endpoint | Request Body | Response |
| --- | --- | --- | --- |
| GET | `/api/public/:publicId` | — | `200 { publicId, title, description, questions, themeColor, submitText, confirmationMessage }` (404 if missing or still `draft`) |
| POST | `/api/public/:publicId/responses` | `{ answers: [{ questionId, value }] }` | `201 { message, confirmationMessage }` (validates required fields and types via `validateAnswers`) |

### 6.5 Responses, Export & Analytics (`/api/forms/:formId/...`) — All protected + owner-checked
| Method | Endpoint | Query / Body | Response |
| --- | --- | --- | --- |
| GET | `/api/forms/:formId/responses` | `?page=1&limit=25` | `200 { form, responses, total, page, totalPages }` |
| DELETE | `/api/forms/:formId/responses/:responseId` | — | `200 { message: 'Response deleted' }` |
| GET | `/api/forms/:formId/export` | — | `200 text/csv` (`Content-Disposition: attachment; filename="<slug>-responses.csv"`) |
| GET | `/api/forms/:formId/analytics` | — | `200 { form, totalResponses, timeline: [{ date, count }], questions: [...] }` |

#### Analytics payload shape per question
- `multiple_choice` / `checkbox` / `dropdown`: `{ questionId, label, type, answeredCount, breakdown: [{ option, count, percentage }] }`
- `rating`: `{ questionId, label, type, answeredCount, average, breakdown: [{ rating: 1..5, count }] }`
- `short_text` / `long_text`: `{ questionId, label, type, answeredCount, recentAnswers: string[] }`

---

## 7. Frontend Routes

| Path | Component | Access | Purpose |
| --- | --- | --- | --- |
| `/` | Redirect | Public | Sends authenticated users to `/dashboard`, others to `/login` |
| `/login` | `LoginPage` | Public | Email/password login form |
| `/register` | `RegisterPage` | Public | Account creation form |
| `/dashboard` | `DashboardPage` | Protected | List of user's forms, create button, publish toggle, copy link, quick links |
| `/forms/:id/edit` | `FormBuilderPage` | Protected | Edit form settings and manage questions (with Up/Down buttons) |
| `/forms/:id/responses` | `ResponsesPage` | Protected | View individual responses in a table, inspect, delete, export CSV |
| `/forms/:id/analytics` | `AnalyticsPage` | Protected | KPI cards, submissions-over-time chart, per-question visualizations |
| `/f/:publicId` | `PublicFormPage` | Public | Respondent view for published forms + thank-you confirmation screen |

---

## 8. Security & Edge Cases

- **Password hashing:** `bcrypt` with 10 salt rounds; never returned in API responses.
- **JWT auth:** Signed with `JWT_SECRET` and configurable `JWT_EXPIRES_IN` (default `7d`). Invalid/expired tokens return `401`.
- **Authorization:** Every form/response/export/analytics endpoint checks `form.owner.equals(req.user._id)` and returns `404` if the form doesn't exist or `403` if owned by another user.
- **Draft protection:** Public `GET` and `POST` endpoints only allow forms with `status === 'published'`.
- **Input validation:** Server validates required questions, rating bounds (1–5), allowed options for choice/checkbox/dropdown, and rejects unknown question IDs.
- **CSV safety:** Quote fields per RFC 4180 and prefix cells starting with `=`, `+`, `-`, `@`, `\t`, or `\r` with a single quote (`'`) to prevent spreadsheet formula injection.
- **Clean errors:** Central Express error middleware maps Mongoose `CastError` / `ValidationError` and duplicate-key (`11000`) errors to readable `400`/`409` JSON responses without leaking stack traces in production.

---

## 9. Build Status

- [x] **Auth:** `User` model, `generateToken`, `authMiddleware`, `authController`, `authRoutes`, plus client `AuthContext`, `ProtectedRoute`, `LoginPage`, `RegisterPage`.
- [x] **Forms & Dashboard:** `Form` model, `formController`, `formRoutes`, `DashboardPage`, `FormBuilderPage`, `QuestionEditor`.
- [x] **Publish & Submissions:** `Response` model, `validateAnswers`, `publicController`, `publicRoutes`, `PublicFormPage`, `QuestionInput`.
- [x] **Responses & CSV Export:** `responseController`, `responseRoutes`, `csvExport`, `ResponsesPage`.
- [x] **Analytics:** Real-data analytics endpoint and `AnalyticsPage` with Recharts line/bar visualizations.
- [x] **Tests & Documentation:** API integration test suite (`server/tests/api.test.js`), `README.md`, and screenshots (`docs/screenshots/`).

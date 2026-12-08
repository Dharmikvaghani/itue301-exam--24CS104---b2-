# MediSlot Clinic Appointment Booking System (ITUE301 — Set B)

A full-stack MERN (MongoDB, Express.js, React.js, Node.js) web application for **MediSlot**, a multi-speciality clinic appointment booking and visit-tracking system. Built for **ITUE301: Advanced Web Development Frameworks** Open-Book Practical Examination at CHARUSAT.

---

## Technologies Used

- **Frontend:** React 19 (Vite), React Router DOM, Axios, HTML5, CSS3
- **Backend:** Node.js, Express.js, Mongoose, JWT (`jsonwebtoken`), `bcrypt`, `node-cache`, Node.js `events`, `cors`, `dotenv`
- **Database:** MongoDB (local instance via `MONGO_URI`)

---

## Project Folder Structure

```text
├── .gitignore
├── README.md
├── backend/
│   ├── .env.example
│   ├── package.json
│   ├── server.js
│   ├── seed.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   └── utils/
│       └── cache.js
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── index.css
        ├── main.jsx
        ├── api/
        │   └── axiosClient.js
        ├── components/
        │   ├── AppointmentCard.jsx
        │   ├── NavBar.jsx
        │   └── ProtectedRoute.jsx
        ├── context/
        │   └── AuthContext.jsx
        └── pages/
            ├── BookAppointmentPage.jsx
            ├── DoctorPanel.jsx
            ├── LoginPage.jsx
            └── MyAppointmentsPage.jsx
```

---

## MongoDB Setup & Installation

1. Ensure MongoDB Community Server is running locally on `mongodb://127.0.0.1:27017`.
2. Configure environment variables:
   - Copy `backend/.env.example` to `backend/.env` and set `PORT`, `MONGO_URI`, and `JWT_SECRET`.
   - Copy `frontend/.env.example` to `frontend/.env` and set `VITE_API_URL=http://localhost:5000`.
3. Install dependencies and seed the database:

```bash
# Backend setup
cd backend
npm install
npm run seed

# Frontend setup
cd ../frontend
npm install
```

### Seeded Credentials
- **Doctor Login:** `doctor@medislot.com` / `Doctor@123` (role: `doctor`)
- **Doctors Seeded:** 4 doctors (3 available, 1 with `isAvailable: false`)

---

## Running the Application

### Start Backend
```bash
cd backend
npm start
# or: node server.js
```
Backend runs on `http://localhost:5000`.

### Start Frontend
```bash
cd frontend
npm run dev
```
Frontend runs on `http://localhost:5173`.

---

## Database Schemas

1. **User** (`timestamps: true`): `name` (required), `email` (required, unique, lowercase), `password` (required, `select: false`, bcrypt hashed), `phone` (10-digit regex `/^\d{10}$/`), `role` (`patient | doctor | admin`, default `'patient'`).
2. **Doctor** (`timestamps: true`): `name` (required), `specialization` (required), `consultationFee` (required, min 100, max 5000), `isAvailable` (Boolean, default `true`).
3. **Appointment** (`timestamps: true`): `appointmentNo` (required, unique), `patientId` (ref `User`, required), `doctorId` (ref `Doctor`, required), `date` (Date stored at UTC midnight, required), `timeSlot` (enum of 8 slots `09:00`–`12:30`, required), `visitType` (`in-person | video`, default `'in-person'`), `fee` (min 0), `status` (`booked | checked-in | in-consultation | completed | cancelled`, default `'booked'`).
   - Compound indexes: `{ doctorId: 1, date: 1, timeSlot: 1 }` and `{ patientId: 1, date: -1 }`.

---

## API Endpoints & Richardson Maturity Model

| Method | Endpoint | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/v1/auth/register` | Public | Register a patient (`role` always `'patient'`) |
| `POST` | `/api/v1/auth/login` | Public | Verify password and issue JWT (`1h` expiry) |
| `GET` | `/api/v1/doctors` | Public | List doctors with fees (cached 60s) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor | Toggle `isAvailable` and invalidate cache |
| `POST` | `/api/v1/appointments` | Patient | Book appointment (server fee, clash check, event) |
| `GET` | `/api/v1/appointments/my` | Patient | List logged-in patient's appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Owner | Cancel own `booked` appointment (`403` if not owner) |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor | Advance status forward only |

### Richardson Maturity Model Level
This API reaches **Level 2** of the Richardson Maturity Model. It models distinct resource URIs (`/doctors`, `/appointments`, `/auth`), uses standard HTTP verbs (`GET`, `POST`, `PATCH`) with proper semantics, and returns accurate HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`, `500`), without implementing Level 3 HATEOAS hypermedia links.

---

## How React, Express, Node.js, and MongoDB Communicate

1. **React (Frontend):** Captures user input via controlled components (`useState`), reads auth state from `AuthContext`, and sends HTTP requests with `Authorization: Bearer <token>` using Axios.
2. **Express / Node.js (Backend):** Receives requests through the middleware pipeline (`cors`, `express.json()`, `requestLogger`, `authGuard`, `authorize`, `validateAppointment`), executes route logic, and triggers non-blocking `EventEmitter` tasks.
3. **MongoDB / Mongoose (Database):** Express route handlers query and persist documents via Mongoose models with schema validation and compound indexes, returning JSON responses back to React.

---

## Task 2: Lazy Loading Bundle-Size Evidence

`DoctorPanel` is lazy-loaded via `React.lazy` and `Suspense` (`fallback="Loading doctor tools..."`) so patient users do not download doctor-only code on initial load.

| Build Stage | Main JS Bundle (`index-*.js`) | Lazy Chunk (`DoctorPanel-*.js`) |
| :--- | :--- | :--- |
| Before `React.lazy` | `338.71 kB` (gzip: `110.10 kB`) | — |
| After `React.lazy` + `Suspense` | `337.70 kB` (gzip: `110.13 kB`) | `2.45 kB` (gzip: `1.04 kB`) |

---

## Task 5(b): Cache Response-Time Evidence (`GET /api/v1/doctors`)

| Trial | Cache MISS (ms) | Cache HIT (ms) |
| :--- | :--- | :--- |
| 1 | `22.56` | `2.21` |
| 2 | `13.47` | `12.53` |
| 3 | `13.78` | `16.95` |
| **Average** | **16.60 ms** | **10.56 ms** |

**Interpretation:** Serving the doctors list from `node-cache` in memory avoids a MongoDB network/query round-trip, reducing average response time from `16.60 ms` (`MISS`) to `10.56 ms` (`HIT`).

---

## Task 5(d): Scaling Analysis (3 Instances Behind a Load Balancer)

Running 3 Node.js instances behind a load balancer breaks stateful in-memory assumptions: (1) `node-cache` becomes inconsistent across instances when one instance invalidates its local cache, (2) the in-process `EventEmitter` only fires on the instance that handled the request, and (3) a read-then-write slot-clash check can race when two patients book the same slot on different instances simultaneously. To maintain stateless service design, replace `node-cache` with a shared **Redis** cache, replace the in-process `EventEmitter` with a distributed message broker (**Redis Pub/Sub**, **RabbitMQ**, or **BullMQ**), and enforce slot uniqueness at the database layer using a **MongoDB partial unique index** on `{ doctorId: 1, date: 1, timeSlot: 1 }` where `status !== 'cancelled'` (or atomic `findOneAndUpdate`/transactions).

---

## Viva Quick-Explanation Guide

- **Task 1 (React Architecture & State):** `AuthContext` shares `{ user, token, role }` across pages, `ProtectedRoute` blocks unauthenticated access, `AppointmentCard` is a pure presentational component using a status color map, and `BookAppointmentPage` derives the payable fee during render (100% in-person, 80% video) without redundant state.
- **Task 2 (API & Lazy Loading):** `MyAppointmentsPage` fetches bookings in `useEffect`, handles `401` by logging out, combines status and visit-type filters client-side, updates cancelled cards in state without re-fetching, and splits `DoctorPanel` into a separate chunk via `React.lazy` + `Suspense`.
- **Task 3 (Express & JWT):** Requests pass through `requestLogger` (`res.on('finish')`), `authGuard` (JWT verification), `authorize(...roles)` (RBAC), and `validateAppointment` (pre-DB validation), with centralized 404 and error handlers at the end.
- **Task 4 (MongoDB & Business Rules):** Mongoose schemas enforce field constraints and compound indexes; dates are normalized to UTC midnight for accurate clash checks (`409`); fees and `appointmentNo` are generated server-side; status transitions are strictly forward-only (`booked → checked-in → in-consultation → completed`).
- **Task 5 (Caching & Events):** `node-cache` caches `GET /doctors` for 60s with `X-Cache: MISS/HIT` and invalidates on `PATCH /doctors/:id`; `AppointmentEvents` emits `appointment-booked` so `reminderListener.js` simulates a 2s SMS reminder asynchronously without delaying the `201` HTTP response.

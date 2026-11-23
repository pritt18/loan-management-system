# CrediFlow — Loan Origination & Management System (LMS)

[![CI Tests](https://img.shields.io/badge/tests-12%20passed-emerald)](https://github.com)
[![Node.js Version](https://img.shields.io/badge/node-%3E%3D20.0.0-blue)](https://nodejs.org)
[![React Version](https://img.shields.io/badge/react-18.3-blue)](https://react.dev)
[![License: MIT](https://img.shields.io/badge/License-MIT-slate.svg)](https://opensource.org/licenses/MIT)

CrediFlow is an enterprise-grade Loan Origination and Lifecycle Management System designed to digitize and automate retail credit workflows. The platform handles multi-step loan applications, automated document uploads, deterministic rule-based credit underwriting checks, staged multi-role approval workflows (Applicant &rarr; Loan Officer &rarr; Administrator), dynamic EMI amortization schedule generation, and full audit trail event logging.

---

## Table of Contents

- [Architectural Overview](#architectural-overview)
- [Core Workflows](#core-workflows)
- [Data Modeling & ER Explanation](#data-modeling--er-explanation)
- [Database Selection Justification](#database-selection-justification)
- [Deterministic Rule-Based Underwriting Engine](#deterministic-rule-based-underwriting-engine)
- [EMI Amortization Formula](#emi-amortization-formula)
- [API Specification](#api-specification)
- [Quick Start Guide](#quick-start-guide)
  - [Prerequisites](#prerequisites)
  - [Local Development Setup](#local-development-setup)
  - [Docker Compose Deployment](#docker-compose-deployment)
  - [Pre-configured Demo Accounts](#pre-configured-demo-accounts)
- [Testing & Quality Assurance](#testing--quality-assurance)
- [Security & Operational Features](#security--operational-features)
- [Known Limitations & Future Roadmap](#known-limitations--future-roadmap)

---

## Architectural Overview

The application is structured as a decoupled client-server architecture:

```
[ Client: React + Vite + Tailwind CSS ]
                  │
                  ▼ (JSON REST API via Axios Interceptors / Bearer JWT)
[ Backend: Express.js (Modular ESM Architecture) ]
      ├── Rate Limiting (express-rate-limit)
      ├── Authentication & RBAC Middleware (JWT Access + Refresh Flow)
      ├── Request Schema Validation (Zod)
      ├── Multipart Upload Streamer (Multer)
      └── Underwriting & Financial Calculation Services
                  │
                  ▼ (Mongoose ODM)
[ Data Tier: MongoDB (Atlas / Containerized / Auto In-Memory Dev Fallback) ]
```

---

## Core Workflows

1. **Applicant Flow**:
   - Register and sign in with JWT access + refresh token authentication.
   - Stepped application wizard (Personal Info &rarr; Loan Purpose & Amount &rarr; Income & Employment &rarr; Document Uploads &rarr; Confirmation).
   - Real-time client-side EMI calculator preview adjusting with amount, tenure, and loan product interest rate.
   - Save-as-draft capability: partial progress is persisted at any step and can be resumed at any time.
   - Dashboard with visual progress trackers, notification alerts, and response forms for "More Info Needed" officer requests.
   - Sanctioned loan view with downloadable EMI amortization schedules (CSV).

2. **Loan Officer Review Flow**:
   - Operational queue of submitted applications filterable by status, loan category, and date range.
   - Document preview modal (inline view for PDF and image proofs).
   - Execution of the deterministic rule-based credit eligibility check, yielding an objective scorecard and pass/fail verdict.
   - Action recommendations: `Recommended for Approval`, `Recommended for Rejection`, or `Request More Info` (dispatches formal note to the applicant).

3. **Administrator Flow**:
   - Oversees the global credit pipeline.
   - Reviews officer recommendations and issues final sanction decisions (`APPROVED` or `REJECTED`) with administrative remarks.
   - Auto-generates the full month-by-month repayment schedule upon approval.
   - Repayment schedule management: toggle individual EMI installments between `PAID` and `OVERDUE`.
   - User Management: administrative console to view, search, promote/demote roles (`APPLICANT`, `LOAN_OFFICER`, `ADMIN`), and activate/deactivate accounts.

4. **Audit Trail & Event Logging**:
   - Every single status transition logs an immutable audit event containing the previous state, new state, user ID, actor name, role, timestamp, and justification remarks.

---

## Data Modeling & ER Explanation

```
 ┌──────────────────────┐             1:N              ┌──────────────────────────┐
 │        User          │ ◄───────────────────────────┤     LoanApplication      │
 ├──────────────────────┤                              ├──────────────────────────┤
 │ _id: ObjectId        │                              │ _id: ObjectId            │
 │ name: String         │                              │ applicationNumber: String│
 │ email: String (UQ)   │                              │ applicant: Ref(User)     │
 │ password: Hash       │                              │ status: Enum             │
 │ role: Enum           │                              │ currentStep: Number      │
 │ phone: String        │                              │ personalDetails: SubDoc  │
 │ isActive: Boolean    │                              │ loanDetails: SubDoc      │
 │ refreshToken: String │                              │ incomeDetails: SubDoc    │
 └──────────┬───────────┘                              │ documents: [SubDoc]      │
            │                                          │ eligibilityCheck: SubDoc │
            │                                          │ officerReview: SubDoc    │
            │ 1:N                                      │ adminReview: SubDoc      │
            │                                          │ timeline: [SubDoc]       │
            ▼                                          └────────────┬─────────────┘
 ┌──────────────────────┐                                           │ 1:1
 │     Notification     │                                           ▼
 ├──────────────────────┤                              ┌──────────────────────────┐
 │ _id: ObjectId        │                              │    RepaymentSchedule     │
 │ recipient: Ref(User) │                              ├──────────────────────────┤
 │ title: String        │                              │ _id: ObjectId            │
 │ message: String      │                              │ applicationId: Ref(Loan) │
 │ isRead: Boolean      │                              │ loanAmount: Number       │
 │ channel: Enum        │                              │ annualInterestRate: Num  │
 └──────────────────────┘                              │ monthlyEmi: Number       │
                                                       │ totalInterest: Number    │
                                                       │ installments: [          │
                                                       │   installmentNumber,     │
                                                       │   dueDate, emiAmount,    │
                                                       │   principal, interest,   │
                                                       │   remainingBalance,      │
                                                       │   status, paidAt         │
                                                       │ ]                        │
                                                       └──────────────────────────┘
```

---

## Database Selection Justification

For CrediFlow, **MongoDB** was selected as the primary data store over PostgreSQL for the following architectural reasons:

1. **Document Modeling for Multi-Step Wizards**: Credit applications evolve progressively across multiple form steps. Embedded subdocuments allow storing draft iterations with incomplete schemas without requiring numerous sparse columns or foreign keys across fragmented tables.
2. **Atomic Read of Complete Loan Files**: Underwriters and automated engines evaluate applicant personal details, employment history, uploaded document metadata, and review timelines simultaneously. In MongoDB, reading a single document retrieves the entire application context in $O(1)$ query complexity without multiple relational joins.
3. **Immutable Audit Timelines**: Status transitions require an append-only event trail (`timeline` and `moreInfoRequests`). Storing this as an embedded subdocument array within the loan application guarantees transactional consistency and high-speed retrieval.
4. **Zero-Dependency In-Memory Fallback**: For rapid evaluation and local demonstration, the backend seamlessly initializes an in-memory MongoDB instance (`mongodb-memory-server`) if no external connection string is supplied, allowing the application to run out-of-the-box without requiring local database service installation.

---

## Deterministic Rule-Based Underwriting Engine

Rather than relying on non-deterministic black-box models, CrediFlow implements a clear, deterministic credit scoring and eligibility engine (`src/services/eligibilityService.js`).

### Rule Definitions & Scoring Rubric

| # | Rule Name | Criterion / Logic | Weight | Result |
|---|---|---|---|---|
| 1 | **Age Verification** | Applicant must be between 21 and 65 years old calculated from Date of Birth. | 20 pts | PASS if $21 \le \text{Age} \le 65$; else FAIL |
| 2 | **Minimum Income Threshold** | Monthly net income must meet minimum product requirements: Personal (&ge; ₹25,000), Vehicle (&ge; ₹20,000), Home (&ge; ₹35,000), Business (&ge; ₹40,000). | 20 pts | PASS if income &ge; threshold; else FAIL |
| 3 | **Debt-to-Income (DTI / FOIR)** | Total monthly debt obligations including proposed EMI: $\text{DTI} = \frac{\text{Existing Debts} + \text{Proposed EMI}}{\text{Monthly Income}} \times 100$. Maximum prudent limit is 50% (55% for Home loans). | 25 pts | PASS if $\text{DTI} \le \text{Limit}$; Partial (+10 pts) if borderline (&le; Limit + 10%) |
| 4 | **Loan-to-Income Multiplier** | Ratio of requested loan amount to gross annual income ($12 \times \text{Monthly Income}$). Maximum limits: Personal (2.5x), Vehicle (3.5x), Business (3.0x), Home (6.0x). | 15 pts | PASS if $\text{Multiplier} \le \text{Max}$; else FAIL |
| 5 | **Mandatory KYC Verification** | Verifies presence of at least one `ID_PROOF` document and one `INCOME_PROOF` document. | 10 pts | PASS if both present; Partial (+5 pts) if only one present |
| 6 | **PAN Integrity Format** | Validates Indian Permanent Account Number against standard alphanumeric syntax (`^[A-Z]{5}[0-9]{4}[A-Z]{1}$`). | 10 pts | PASS if regex matches; else FAIL |

### Composite Decision Matrix
- **`ELIGIBLE`**: Critical criteria (Age, Income, DTI) pass, documents are verified, and total weighted score $\ge 70/100$.
- **`MORE_INFO_NEEDED`**: Score is between 50 and 69, or non-critical documentation is pending clarification.
- **`HIGH_RISK_INELIGIBLE`**: Critical rules fail or overall weighted score $< 50/100$.

---

## EMI Amortization Formula

Monthly repayment amounts are computed using the standard reducing-balance loan amortization formula:

$$E = P \cdot r \cdot \frac{(1 + r)^n}{(1 + r)^n - 1}$$

Where:
- $P$ = Principal loan amount
- $r$ = Monthly interest rate ($\frac{\text{Annual Rate}}{12 \times 100}$)
- $n$ = Loan tenure in months

For each month $m \in [1, n]$:
- Monthly Interest Component: $I_m = \text{Remaining Balance} \times r$
- Monthly Principal Component: $P_m = E - I_m$
- Updated Remaining Balance: $\text{Balance}_{m} = \text{Balance}_{m-1} - P_m$

---

## API Specification

All endpoints are versioned under `/api/v1` with centralized error handling and standard HTTP status codes.

| Method | Endpoint | Access Role | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Create new account with specified role |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user; returns access and refresh JWT |
| `POST` | `/api/v1/auth/refresh` | Public | Issues new access token using valid refresh token |
| `GET` | `/api/v1/auth/me` | Authenticated | Fetch active user profile |
| `POST` | `/api/v1/auth/logout` | Authenticated | Revoke active refresh token session |
| `GET` | `/api/v1/users` | Admin | Paginated list of users with search and filters |
| `PATCH` | `/api/v1/users/:id/role` | Admin | Update user role (`APPLICANT`, `LOAN_OFFICER`, `ADMIN`) |
| `PATCH` | `/api/v1/users/:id/status`| Admin | Toggle user active/deactivated status |
| `POST` | `/api/v1/loans/draft` | Applicant | Create or update draft application |
| `POST` | `/api/v1/loans/submit/:id` | Applicant | Finalize and submit completed draft for review |
| `POST` | `/api/v1/loans/:id/documents`| Applicant | Upload KYC document (PDF, PNG, JPG) |
| `DELETE`| `/api/v1/loans/:id/documents/:docId`| Applicant | Remove attached draft document |
| `GET` | `/api/v1/loans/my` | Applicant | Retrieve applicant's own applications |
| `GET` | `/api/v1/loans/all` | Officer / Admin | Retrieve queue of applications with filters & pagination |
| `GET` | `/api/v1/loans/:id` | Owner / Staff | Retrieve full application, documents, and schedule |
| `POST` | `/api/v1/loans/:id/eligibility-check`| Officer / Admin | Run deterministic credit eligibility evaluation |
| `POST` | `/api/v1/loans/:id/officer-review`| Loan Officer | Submit officer underwriting recommendation |
| `POST` | `/api/v1/loans/:id/admin-decision`| Admin | Issue final approval/rejection & generate schedule |
| `POST` | `/api/v1/loans/:id/respond-more-info`| Applicant | Submit clarification response to officer note |
| `PATCH` | `/api/v1/loans/:id/installments/:num`| Admin | Mark individual installment as Paid or Overdue |
| `GET` | `/api/v1/loans/:id/export` | Owner / Staff | Export loan summary and amortization table (CSV) |
| `GET` | `/api/v1/notifications` | Authenticated | Fetch simulated user notifications |

---

## Quick Start Guide

### Prerequisites
- Node.js (version 20.x or higher)
- npm (version 10.x or higher)
- Optional: Docker and Docker Compose

### Local Development Setup

1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd loan-management-system
   ```

2. **Install dependencies**:
   ```bash
   # Install backend dependencies
   cd backend && npm install

   # Install frontend dependencies
   cd ../frontend && npm install
   ```

3. **Configure Environment Variables**:
   In `backend/.env` (pre-configured template provided):
   ```ini
   PORT=5000
   NODE_ENV=development
   # Leave blank to use zero-config automatic in-memory MongoDB, or specify your MongoDB connection string
   MONGODB_URI=
   JWT_ACCESS_SECRET=supersecret_access_jwt_key_2026_finance_secure
   JWT_REFRESH_SECRET=supersecret_refresh_jwt_key_2026_finance_secure
   JWT_ACCESS_EXPIRY=15m
   JWT_REFRESH_EXPIRY=7d
   CORS_ORIGIN=http://localhost:5173
   UPLOAD_DIR=uploads
   ```

4. **Start the Application**:
   - In terminal 1 (Backend):
     ```bash
     cd backend
     npm run dev
     ```
   - In terminal 2 (Frontend):
     ```bash
     cd frontend
     npm run dev
     ```
   - Open your browser at `http://localhost:5173`.

### Docker Compose Deployment

To build and run the entire stack (MongoDB container + Backend API + Nginx Frontend):
```bash
docker-compose up --build
```
- Frontend application: `http://localhost:3000`
- Backend API: `http://localhost:5000/api/v1/health`

### Pre-configured Demo Accounts

The database auto-seeds sample accounts and applications on first boot:

| Role | Email | Password | Pre-loaded Data |
|---|---|---|---|
| **Applicant** | `applicant@lms.local` | `Password@123` | Active submitted application under review |
| **Loan Officer** | `officer@lms.local` | `Password@123` | Ready to evaluate queue and run rules |
| **Administrator**| `admin@lms.local` | `Password@123` | Active approved loan with amortization schedule |

*(Clickable 1-click autofill buttons are also provided directly on the Login screen)*

---

## Testing & Quality Assurance

The test suite runs using **Vitest** and covers unit logic (mathematical EMI calculations, amortization scheduling, rule engine validation) as well as end-to-end API integration tests via **Supertest**.

Execute the test suite:
```bash
cd backend
npm test
```

### Test Coverage Summary:
- `tests/emi.test.js`: Verifies standard EMI formula, zero-interest edge cases, and that remaining balance in amortization schedules resolves precisely to zero.
- `tests/eligibility.test.js`: Verifies deterministic age checks, minimum income thresholds, DTI ratios, KYC completeness, and PAN format validity.
- `tests/api.test.js`: Verifies health check, user registration, JWT token generation, and role-based route access controls.

---

## Security & Operational Features

- **JWT Dual-Token Pattern**: Short-lived access tokens (15m) paired with rotatable refresh tokens (7d) for secure persistent sessions.
- **Password Protection**: Passwords salted and hashed with `bcryptjs` using automatic pre-save Mongoose hooks.
- **Rate Limiting**: Brute-force protection applied on authentication endpoints (`/auth/login`, `/auth/register`) via `express-rate-limit`.
- **Granular Role-Based Access Control (RBAC)**: Route-level authorization guards for Applicant, Loan Officer, and Administrator privileges.
- **Centralized Error Middleware**: Formatted error envelopes with sanitized stack traces in production environments.
- **Audit Logging**: Structured log trail capturing all status updates and administrative approvals.
- **Event Simulation**: Transactional notification alerts simulated via system event log and console email formatting.

---

## Known Limitations & Future Roadmap

- **External Credit Bureau Integration**: The eligibility engine utilizes deterministic rule logic based on declared data. In future versions, this would connect directly to credit rating APIs (e.g. CIBIL/Experian) via secured sandbox adapters.
- **Cloud Storage Adapter**: Document uploads are managed locally via Multer disk storage; adding an S3/Cloudinary multi-part storage adapter would enable scalable multi-region document hosting.
- **Real-time WebSockets**: Integrating Socket.IO for live dashboard notifications when an officer requests more information or an admin issues final approval.
- **Automated Bank Statement Parsing**: OCR/PDF statement parsing to extract monthly average balances and detect recurring salary credits automatically.

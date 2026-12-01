---
name: vetcare-fullstack-completion
description: Complete the VetCare veterinary clinic management system (UFBA Engenharia de Software 1) from its 30% baseline to 100% functional and architectural completion across backend and frontend. Use when working in the vetcare-engenharia-software repository to audit existing code, implement remaining requirements (REQ 01 to REQ 17), align frontend and backend APIs, enforce Modular Monolith and ADR tactics (JWT RBAC, API Gateway resilience, schedule caching), or generate final academic deliverables (README, requirements checklist, and deviation ADRs).
---

# vetcare-fullstack-completion

Complete the VetCare system from its partial (~30%) implementation to a fully working, tested, and documented 100% full-stack release aligned with the project's software architecture and UFBA Engenharia de Software 1 final deliverable rules.

## When to Use

- Resuming or completing the `vetcare-engenharia-software` codebase (backend or `frontend` branch).
- Implementing missing functional requirements from `REQ 01` through `REQ 17`.
- Connecting frontend screens (Login, Agendamento, Prontuario, CRUDs, Financeiro, Relatorios) to live backend endpoints.
- Validating architectural compliance (Modular Monolith, JWT RBAC, caching, error handling) or writing final documentation (`README.md`, requirements status, and deviation ADRs).

## Workflow

Read `references/architecture-and-requirements.md` before writing code so every module, endpoint, and ADR matches the approved specification.

### Step 1: Audit Existing Repository State (30% Baseline)

Do not overwrite existing working code blindly. Inspect the repository first to map what is already built:

1. Read root `README.md`, `backend/.env.example`, `backend/package.json`, and `frontend/package.json` (if present) to confirm runtime versions, Supabase/database clients, and existing scripts.
2. Scan `backend/src/` (controllers, services, repositories, routes, middlewares, migrations/schemas) and list which requirements among `REQ 01` to `REQ 17` are complete, partial, or missing.
3. Scan `frontend/src/` (pages, components, API service clients, auth context/guards) to identify existing UI screens, mocked data, and expected HTTP request/response shapes.
4. Output a concise gap matrix (`Implemented`, `Partial`, `Missing`) before implementing changes.

### Step 2: Enforce Architectural Boundaries and Tactics (ADR-01, ADR-02, ADR-03)

Maintain the approved Modular Monolith architecture across all new and refactored code:

1. **Modular Monolith Structure (ADR-02):** Organize backend code into isolated domain modules (`identidade-acesso`, `tutores-animais`, `profissionais`, `agendamento`, `atendimento-clinico`, `financeiro`, `notificacao`, `relatorios`). Modules communicate through well-defined service interfaces rather than reaching directly into another module's internal database queries.
2. **Centralized Security and RBAC (ADR-01 / ADR-03):** Enforce JWT authentication (`AuthorizationFilter` / auth middleware) and role-based access control for `Administrador`, `Recepcionista`, and `Veterinario`. Block non-veterinarian roles from reading or mutating clinical records (`prontuario`, `prescricao`) and record audit logs on clinical access.
3. **API Gateway Resilience (ADR-03):** Route all requests through a single entry layer with centralized error handling, input validation, rate limiting, and health check (`GET /health`). Isolate non-critical failures (such as notification dispatch) so they never crash scheduling or clinical care.
4. **Schedule Caching (ADR-03):** Cache high-frequency schedule reads (`GET /agenda`) in memory with short TTL and invalidate cache entries immediately whenever an appointment is created, updated, or canceled.

### Step 3: Implement 100% of Functional Requirements (REQ 01 to REQ 17)

Implement missing backend features in strict dependency order so foreign keys and workflows remain consistent:

1. **Foundation (`REQ 01` to `REQ 06`):** Complete `Identidade e Acesso` (login, password recovery, user/role CRUD), `Tutores e Animais` (tutor and pet CRUD with tutor-pet ownership links), and `Profissionais` (veterinarian CRUD and specialties/availability).
2. **Core Clinical Workflow (`REQ 07` to `REQ 13`):** Complete `Agendamento e Agenda` (book, cancel, query by day/week/veterinarian, strict conflict prevention for overlapping veterinarian time slots) and `Atendimento Clinico` (consultation registration, immutable/chronological medical record history, vaccination records, and prescriptions).
3. **Operations and Insights (`REQ 14` to `REQ 17`):** Complete `Financeiro` (payment registration linked to consultations/services and financial dashboard metrics), `Notificacao` (automated or triggered reminders for upcoming appointments and vaccines), and `Relatorios Gerenciais` (aggregated reports for consultations, animals, appointments, and revenue).

### Step 4: Integrate Frontend and Backend End-to-End

Ensure the `frontend` branch works seamlessly against the live backend with zero hardcoded mock data:

1. Configure a single API client pointing to the backend URL via environment variable (`VITE_API_URL` or framework equivalent) and attach the JWT token automatically on authenticated requests.
2. Connect and complete all user flows: Login and password recovery, role-aware navigation guards, Tutor and Animal management, Veterinarian management, Agenda calendar/booking with conflict feedback, Clinical Attendance/Prontuario/Vaccination/Prescription views, Financial payment and dashboard views, Notifications, and Management Reports.
3. Handle loading, empty, unauthorized (`401`/`403`), and conflict (`409`) states gracefully in the UI.

### Step 5: Document Deviations, Update README, and Verify

Satisfy all UFBA Engenharia de Software 1 final deliverables:

1. **Deviation ADRs (`docs/ADRS.md`):** Keep ADR-01, ADR-02, and ADR-03, and add `ADR-04+` for any technical adaptation made during implementation (for example, using Supabase Auth/PostgREST alongside or instead of custom JWT/SQL layers), stating Context, Decision, and Consequences.
2. **Requirements Traceability (`docs/REQUISITOS_IMPLEMENTADOS.md`):** Document all 17 requirements (`REQ 01` to `REQ 17`) with their implementing modules, endpoints, and frontend screens confirming 100% completion.
3. **Reproducible Setup (`README.md`):** Provide step-by-step instructions to configure `.env` from `.env.example`, initialize the database/migrations, start backend and frontend servers, and test each user profile (`Administrador`, `Recepcionista`, `Veterinario`).
4. **Verification:** Run backend tests/smoke checks covering auth, conflict detection in scheduling, RBAC denial on clinical records, and end-to-end build verification (`npm run build` / lint / test) with zero errors.

## Gotchas

- **Supabase vs Custom JWT Overlap:** The repository already includes `@supabase/*` packages in `backend/`. Check whether authentication and persistence use Supabase Auth/PostgREST directly or a custom Express/Fastify layer wrapping Supabase. Keep one consistent auth flow and document any adaptation in a new ADR rather than mixing two incompatible token formats.
- **Schedule Race Conditions:** `REQ 07` to `REQ 09` require strict time-slot conflict prevention per veterinarian. Validate overlapping intervals in `AgendaService` and reinforce with database constraints/transactions.
- **Role Leakage on Clinical Data:** A `Recepcionista` needs access to `Agendamento` and `Tutores e Animais`, but must receive `403 Forbidden` on `Atendimento Clinico` endpoints (`prontuario`, `prescricao`). Verify RBAC middleware on every route.
- **Never Commit Secrets or `node_modules`:** Keep `.env` out of version control while keeping `.env.example` completely up to date with every required variable.

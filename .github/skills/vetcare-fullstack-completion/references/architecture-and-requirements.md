# VetCare Architecture and Requirements Reference

## 1. Functional Requirements Traceability (REQ 01 to REQ 17)

All 17 requirements must reach 100% implementation across backend and frontend:

| ID | Domain Module | Functional Requirement | Core Endpoints / Operations |
| :--- | :--- | :--- | :--- |
| REQ 01 | Identidade e Acesso | User authentication (login) | `POST /auth/login` |
| REQ 02 | Identidade e Acesso | Password recovery flow | `POST /auth/recuperar-senha` |
| REQ 03 | Identidade e Acesso | User and profile management (`Administrador`, `Recepcionista`, `Veterinario`) | `GET/POST/PUT/DELETE /usuarios` |
| REQ 04 | Tutores e Animais | Tutor (pet owner) CRUD | `GET/POST/PUT/DELETE /tutores` |
| REQ 05 | Tutores e Animais | Animal CRUD and tutor-animal linkage | `GET/POST/PUT/DELETE /animais` |
| REQ 06 | Profissionais | Veterinarian CRUD and professional data | `GET/POST/PUT/DELETE /veterinarios` |
| REQ 07 | Agendamento e Agenda | Book appointment (validating tutor, animal, and vet) | `POST /consultas` |
| REQ 08 | Agendamento e Agenda | Cancel or reschedule appointment | `PATCH/DELETE /consultas/:id` |
| REQ 09 | Agendamento e Agenda | Query schedule by day, week, or veterinarian with conflict control | `GET /agenda?dia=&semana=&veterinario=` |
| REQ 10 | Atendimento Clinico | Register clinical consultation / attendance | `POST /atendimentos` |
| REQ 11 | Atendimento Clinico | Maintain and view full clinical medical record (`prontuario`) | `GET /animais/:id/prontuario` |
| REQ 12 | Atendimento Clinico | Register and track vaccinations | `POST /vacinacoes`, `GET /animais/:id/vacinacoes` |
| REQ 13 | Atendimento Clinico | Issue medical prescriptions | `POST /prescricoes`, `GET /atendimentos/:id/prescricoes` |
| REQ 14 | Financeiro | Register consultation/service payments | `POST /pagamentos`, `GET /pagamentos` |
| REQ 15 | Financeiro | Financial dashboard summary and metrics | `GET /financeiro/dashboard` |
| REQ 16 | Notificacao | Send/list appointment and vaccine reminders for tutors | `POST/GET /notificacoes` |
| REQ 17 | Relatorios Gerenciais | Generate management reports (attendances, animals, appointments, finances) | `GET /relatorios/:tipo` |

## 2. Critical Components Internal Specification

These three modules carry the highest business and architectural risk and must preserve clear internal separation:

1. **Identidade e Acesso:**
   - Internal units: `AuthController` (login, password recovery), `UserService` (user and profile CRUD), `TokenService` (JWT generation/verification), `AuthorizationFilter` (role guard).
   - Security rule: Enforce role permissions on every protected route and audit clinical record reads/writes.

2. **Agendamento e Agenda:**
   - Internal units: `AgendamentoController`, `AgendaService` (validates veterinarian/date/time conflicts and active tutor-animal relationship), `ConsultaRepository`.
   - Performance rule: Cache `GET /agenda` queries and invalidate on any booking, update, or cancellation.

3. **Atendimento Clinico:**
   - Internal units: `AtendimentoController`, `ProntuarioService` (assembles chronological clinical history), `VacinacaoService`, `PrescricaoService`.
   - Integrity rule: Wrap consultation creation and medical record updates in atomic transactions; restrict access to `Veterinario` (and `Administrador` if explicitly allowed).

## 3. Baseline Architectural Decision Records (ADRs)

- **ADR-01 (Quality Attribute Prioritization):** Prioritizes (1) Security, (2) Availability, (3) Performance, and (4) Maintainability over secondary usability refinements because the system handles sensitive tutor PII, clinical diagnoses (LGPD), payments, and urgent clinical operations.
- **ADR-02 (Architectural Style - Modular Monolith):** Adopts a Modular Monolith divided by domain modules behind a logical API Gateway rather than microservices. Ensures single deployment and ACID transactional consistency across `consulta -> atendimento -> prontuario -> pagamento` for a small development team, while keeping module boundaries clean for future extraction.
- **ADR-03 (Architectural Tactics):**
  - Security: Centralized authentication and authorization via JWT tokens.
  - Availability: Fault detection, input validation, and routing resilience at the API Gateway layer.
  - Performance: In-memory data caching for frequent schedule reads (`GET /agenda`).
  - Maintainability: Semantic module cohesion isolating domain logic (e.g., separating billing from scheduling).

## 4. Academic Final Deliverable Checklist (UFBA - Engenharia de Software 1)

- At least 80% of functional requirements implemented (target 100% of `REQ 01` to `REQ 17`).
- Every architectural deviation from Stage 1 documented as a numbered ADR (`ADR-04`, `ADR-05`, etc.) with Context, Decision, and Consequences.
- Working system integrated between backend and frontend.
- Public GitHub repository containing updated `README.md` with clear setup and execution instructions.

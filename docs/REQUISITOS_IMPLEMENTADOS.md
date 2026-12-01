# Rastreabilidade dos requisitos funcionais

## Resultado

**15 de 17 requisitos completos (88,2%)**, acima do mínimo de 80% solicitado.
Um requisito está parcial e um não está implementado. Protótipos sem persistência
ou envio real não são contabilizados como concluídos.

| REQ | Estado | Módulo / API | Tela / fluxo |
|---|---|---|---|
| 01 — Autenticação | Implementado | `POST /auth/login`, JWT de 8 horas e migração de senhas antigas para scrypt | Login; envio automático do token nas chamadas protegidas |
| 02 — Recuperação de senha | Não implementado | `POST /auth/recuperar-senha` responde `501` até configurar um provedor de e-mail seguro | Fluxo não é apresentado como concluído |
| 03 — Usuários e perfis | Implementado | `GET/POST /auth/usuarios`, `PATCH/DELETE /auth/usuarios/:id`; acesso ADMIN | Menu “Usuários” para administrador |
| 04 — CRUD de tutores | Implementado | `GET/POST/PATCH/DELETE /api/tutores` | Tela “Tutores” com listagem, criação, edição e exclusão |
| 05 — CRUD de animais e vínculo | Implementado | `GET/POST/PATCH/DELETE /api/animais` | Tela “Animais” com vínculo obrigatório ao tutor |
| 06 — Profissionais veterinários | Implementado | `GET/POST/PATCH/DELETE /auth/veterinarios`; endpoints de disponibilidades; especialidade e CRMV | Tela “Veterinários”, incluindo manutenção de horários |
| 07 — Agendamento | Implementado | `POST /api/consultas`; valida animal, tutor, veterinário e conflito de 30 minutos | Formulário de agendamento |
| 08 — Cancelar/reagendar | Implementado | `PATCH /api/consultas/:id`, `PATCH /api/consultas/:id/cancelar`, `DELETE /api/consultas/:id` | Ações “Reagendar” e “Cancelar consulta” na agenda |
| 09 — Consulta da agenda | Implementado | `GET /api/agenda?dia=`, `?semana=`, `?veterinario=`; cache de 15 segundos invalidado em alterações | Agenda diária/semanal, data e filtro de profissional |
| 10 — Registrar atendimento | Implementado | `POST /api/atendimentos`, `PATCH /api/atendimentos/:id/concluir` | Prontuário do veterinário; persistência de anamnese, exame, diagnóstico e conduta |
| 11 — Histórico clínico | Implementado | `GET /api/animais/:id/prontuario`; auditoria de acesso em `auditoria_prontuarios` | Prontuário e linha cronológica; acesso restrito a VET |
| 12 — Vacinações | Implementado | `POST /api/vacinacoes`, `GET /api/animais/:id/vacinacoes` | Registro e histórico de vacinas no prontuário |
| 13 — Prescrições | Implementado | `POST /api/prescricoes`, `GET /api/atendimentos/:id/prescricoes` | Emissão e consulta de prescrições do atendimento |
| 14 — Pagamentos | Implementado | `POST/GET /api/pagamentos` | Tela “Financeiro”, com registro e listagem |
| 15 — Dashboard financeiro | Implementado | `GET /api/financeiro/dashboard` | Indicadores de recebido, pendente e quantidade |
| 16 — Lembretes | Parcial | `POST/GET /api/notificacoes`; armazena na fila `PENDENTE` | Tela “Lembretes”; o envio externo depende de provedor de e-mail/SMS |
| 17 — Relatórios | Implementado | `GET /api/relatorios/:tipo` para atendimentos, animais, consultas e financeiro | Tela “Relatórios”, restrita a ADMIN |

## Limitações conhecidas

- O sistema não envia e-mails ou SMS. Lembretes persistem como registros pendentes;
  configurar um provedor é necessário para concluir o REQ 16.
- Recuperação de senha está deliberadamente desabilitada até haver um canal de
  recuperação validado, tokens de uso único e configuração de envio (REQ 02).
- A aplicação da migração `001_extended_domains.sql` é pré-requisito para as APIs
  clínicas, financeiras, de notificações e de disponibilidade profissional.
- A consistência contra agendamentos concorrentes usa uma constraint de exclusão
  PostgreSQL instalada pela migração. Aplicar a migração após corrigir quaisquer
  conflitos sobrepostos já existentes na tabela `consultas`.

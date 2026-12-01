# VetCare — Sistema de Gestão Veterinária

Projeto acadêmico de Engenharia de Software 1 — UFBA.

## Entrega funcional

O sistema implementa **15 dos 17 requisitos funcionais (88,2%)**:
autenticação e perfis, CRUD de tutores e animais, gestão de veterinários e
disponibilidades, agendamento/reagendamento/cancelamento, atendimento e prontuário,
vacinação, prescrição, pagamentos, dashboard financeiro e relatórios.

O REQ 02 (recuperação de senha) está pendente por falta de provedor de e-mail e o
REQ 16 (lembretes) está parcial: os registros são persistidos na fila, sem envio por
e-mail/SMS. Consulte a [matriz completa de requisitos](docs/REQUISITOS_IMPLEMENTADOS.md)
e os [ADRs](docs/ADRS.md).

## Arquitetura

Monólito modular Node.js/Express, organizado por domínio, com Supabase/PostgreSQL
para persistência e JWT para sessão da aplicação. O middleware Express centraliza
autenticação e autorização por perfil (`ADMIN`, `RECEP`, `VET`). O acesso ao
prontuário, vacinação e prescrição é restrito ao veterinário e auditado.

## Requisitos para executar

- Node.js 22 ou superior (requisito da versão instalada do cliente Supabase).
- Projeto Supabase/PostgreSQL.
- Tabelas base `usuarios`, `tutores`, `animais` e `consultas`, inicializadas pela
  migração abaixo quando o banco for novo.

### 1. Preparar o banco

No SQL Editor do Supabase, execute nesta ordem:

1. `backend/migrations/000_base_schema.sql`
2. `backend/migrations/001_extended_domains.sql`

Se as tabelas base já existirem, revise os tipos/colunas em relação à migração antes
de executá-la. A migração estendida instala a constraint contra consultas
sobrepostas; resolva eventuais sobreposições já existentes antes de aplicá-la.

### 2. Configurar e iniciar o backend

No terminal, a partir da raiz:

```powershell
cd backend
Copy-Item .env.example .env
```

Edite `backend/.env` com os valores do seu projeto:

```dotenv
PORT=3001
JWT_SECRET=gere-um-segredo-aleatorio-longo
SUPABASE_URL=https://seu-projeto.supabase.co
SUPABASE_KEY=sua-chave-de-servidor-do-supabase
```

Use uma chave de servidor somente no backend. Nunca publique `.env` nem coloque
essa chave em variáveis `VITE_*`.

```powershell
npm install
npm start
```

Verifique a API em `http://localhost:3001/health`.

### 3. Preparar e iniciar o frontend

Em outro terminal, a partir da raiz:

```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```

O Vite informa o endereço local da interface. `VITE_API_URL` aponta para a API
(padrão: `http://localhost:3001`).

### 4. Primeiro acesso e perfis

Crie o primeiro usuário com perfil `ADMIN` na tabela `usuarios` do Supabase. A senha
legada será convertida para scrypt no primeiro login bem-sucedido. Depois de entrar,
use as telas **Usuários** e **Veterinários** para cadastrar as demais contas, perfis,
CRMV, especialidade e horários de atendimento.

- `ADMIN`: usuários, profissionais, agenda, tutores, animais, financeiro e relatórios.
- `RECEP`: agenda, tutores, animais, financeiro e fila de lembretes; sem prontuário.
- `VET`: agenda, cadastro operacional e prontuário clínico autorizado.

Use contas de teste próprias do seu ambiente. Não há usuário ou senha padrão
versionados no repositório.

## Verificação

```powershell
cd backend
npm test
```

Os testes cobrem autorização por perfil, hashing/migração de senha e regras de
datas/intervalos da agenda.

```powershell
cd frontend
npm run build
```

## Limitações declaradas

- Recuperação de senha permanece indisponível até integrar um provedor de e-mail e
  tokens de recuperação de uso único.
- Lembretes ficam persistidos como `PENDENTE`; o envio real requer um worker e um
  provedor de e-mail/SMS.
- Para execução com múltiplas instâncias, substituir o cache local da agenda por
  cache distribuído ou desativá-lo.

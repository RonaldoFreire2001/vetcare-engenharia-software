# Registros de decisões arquiteturais

## ADR-01 — Priorização de atributos de qualidade

**Estado:** Aceito  
**Contexto:** O VetCare mantém dados pessoais, prontuários e pagamentos; indisponibilidade
ou acesso indevido tem impacto operacional e de privacidade.  
**Decisão:** Priorizar segurança, disponibilidade, desempenho e manutenibilidade.  
**Consequências:** Requer autenticação central, RBAC, auditoria clínica, consultas indexadas
e módulos com fronteiras explícitas.

## ADR-02 — Monólito modular

**Estado:** Aceito  
**Contexto:** Equipe pequena, domínio delimitado e necessidade de consistência entre
consulta, atendimento e pagamento.  
**Decisão:** Um backend Express organizado por módulos de domínio, com API lógica única,
em vez de microsserviços.  
**Consequências:** Deploy e transações operacionais mais simples; limites entre módulos
precisam ser mantidos por organização de rotas e serviços.

## ADR-03 — Táticas arquiteturais

**Estado:** Aceito  
**Contexto:** Implementar os atributos priorizados sem aumentar a operação além da
capacidade da equipe.  
**Decisão:** JWT e RBAC para segurança; tratamento central de erros e validação para
resiliência; cache curto e índices para a agenda; módulos por domínio para manutenção.  
**Consequências:** A aplicação usa uma camada Express como gateway lógico. O cache em
memória é local ao processo e expira após 15 segundos.

## ADR-04 — Persistência via Supabase PostgREST

**Estado:** Aceito  
**Contexto:** A base existente já usa Supabase JS/PostgREST para persistência relacional,
enquanto a API Express emite seus próprios JWTs de sessão.  
**Decisão:** Manter Express como único ponto HTTP do produto e Supabase como adaptador
de persistência; os JWTs da aplicação são validados pelo middleware Express, não tratados
como tokens do Supabase Auth.  
**Consequências:** Migrações SQL devem ser aplicadas no projeto Supabase. Transações que
cruzem vários recursos precisam de funções SQL/RPC explícitas; PostgREST em chamadas
separadas não fornece atomicidade entre elas.

## ADR-05 — Recuperação de senha adiada

**Estado:** Aceito  
**Contexto:** Não há provedor de e-mail, armazenamento de tokens de recuperação de uso
único nem processo configurado de validação de identidade.  
**Decisão:** O endpoint retorna `501` e não confirma falsamente o envio de uma recuperação.  
**Consequências:** REQ 02 permanece não implementado até haver um provedor e fluxo seguro.

## ADR-06 — Cache da agenda e concorrência

**Estado:** Aceito  
**Contexto:** A agenda é consultada frequentemente e duas requisições simultâneas não
podem reservar intervalos sobrepostos para o mesmo veterinário.  
**Decisão:** Cache em memória com TTL de 15 segundos, invalidação após mutações e
constraint PostgreSQL de exclusão para intervalos de 30 minutos, usando uma função
imutável que calcula o limite final por época UTC.
**Consequências:** O cache não é compartilhado entre instâncias; em execução multi-instância
deve ser substituído por cache distribuído ou removido. A constraint exige `btree_gist`.

## ADR-07 — Lembretes como fila persistida

**Estado:** Aceito  
**Contexto:** O requisito prevê envio de lembretes, mas o repositório não contém provedor
ou credenciais de e-mail/SMS.  
**Decisão:** Persistir solicitações na tabela `notificacoes` como `PENDENTE`, sem simular
entrega.  
**Consequências:** REQ 16 é parcial. Um worker e um provedor transacional devem ser
configurados antes da operação de envio.

## ADR-08 — Senhas novas com scrypt e migração gradual

**Estado:** Aceito  
**Contexto:** A autenticação inicial compara senhas armazenadas em texto simples.  
**Decisão:** Novos cadastros usam hash scrypt com salt aleatório; no login bem-sucedido de
uma conta legada, a senha é migrada para hash.  
**Consequências:** A migração amplia `usuarios.senha` para `TEXT`. Senhas legadas só
são comparadas para permitir transição; redefinir senhas continua dependendo da
entrega do REQ 02.

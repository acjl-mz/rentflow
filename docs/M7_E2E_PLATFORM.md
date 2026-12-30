# RentFlow — plataforma de integração e aceitação transversal (M7)

**Estado:** infraestrutura E2E e aceitação automatizada local aprovadas; aceitação global/administrativa ainda aberta.  
**HEAD main validado:** `e80294c22323530bce4c1184b3a54af25680a142`  
**Data da evidência:** 30-12-2026

## Evidência pós-merge

Os oito workflows associados ao HEAD da `main` terminaram com sucesso:

| Workflow | Run | Resultado |
|---|---:|---|
| M2 — Domain Validation | [52751947742](https://github.com/acjl-mz/rentflow/actions/runs/52751947742) | SUCCESS |
| M3 — Contract Domain Validation | [52751947860](https://github.com/acjl-mz/rentflow/actions/runs/52751947860) | SUCCESS |
| M4 — Payments and Distribution | [52751947717](https://github.com/acjl-mz/rentflow/actions/runs/52751947717) | SUCCESS |
| M5 — Accounting Ledger and Settlement | [52751947663](https://github.com/acjl-mz/rentflow/actions/runs/52751947663) | SUCCESS |
| M6 — Micro-management, BI and Commercial | [52751947787](https://github.com/acjl-mz/rentflow/actions/runs/52751947787) | SUCCESS |
| M7 — Integrated Acceptance | [52751947727](https://github.com/acjl-mz/rentflow/actions/runs/52751947727) | SUCCESS |
| E2E — Tenant Isolation and Navigation | [52751947769](https://github.com/acjl-mz/rentflow/actions/runs/52751947769) | SUCCESS |
| Engineering Checks | [52751947718](https://github.com/acjl-mz/rentflow/actions/runs/52751947718) | SUCCESS |

## Infraestrutura validada

- Playwright executado com configuração serializada para evitar concorrência sobre a mesma instância Supabase/servidor Next.js.
- Supabase local isolado e não ligado ao projecto remoto.
- Migrations do repositório aplicadas no ambiente local descartável pelos workflows M5, M6 e M7.
- Identidades efémeras de teste criadas apenas no Supabase local para cenários de aceitação.
- Workflow M7 executou a aceitação consolidada e carregou evidências Playwright.
- E2E Tenant & Navigation iniciou Supabase local, executou isolamento tenant e navegação responsiva e carregou evidências.
- M5 validou contrato SQL, suite unitária, E2E desktop/mobile, TypeScript, ESLint e build.
- M6 validou contrato SQL, permissões/navegação, suite unitária, TypeScript, ESLint e build.

## Matriz de aceitação transversal

| Área | Estado | Classificação |
|---|---|---|
| Stack Supabase local isolada | Aprovado | Integração automatizada local |
| Aplicação de migrations no ambiente local | Aprovado nos workflows que as executam | Integração de base de dados local |
| Aceitação integrada M7 | Aprovado | E2E/integração local |
| Isolamento entre tenants com identidades efémeras Supabase | Aprovado | E2E local; não equivale a contas humanas reais |
| Navegação responsiva por papel | Aprovado no cenário automatizado | E2E local |
| Fluxos M5 contabilísticos | Aprovado | Contrato SQL e E2E local |
| Fluxos M6 despesas/permissões | Aprovado no âmbito implementado | Contrato SQL e CI local |
| Sessões das contas humanas reais existentes | Pendente | Confirmação administrativa M7 |
| Confirmação de sessão humana Super Admin | Pendente | Confirmação administrativa M7 |
| Validação física em dispositivos | Pendente | Aceitação de dispositivos |
| Revisão visual humana em ambiente visível | Pendente | Depende de ambiente visível e autorização aplicável |
| Restantes verificações de acessibilidade, desempenho e recuperação | Não integralmente demonstradas | Evidência transversal específica necessária |

## Regras de segurança

- Os utilizadores de teste criados nos workflows são efémeros e existem apenas no Supabase local isolado.
- Não criar utilizadores fictícios em produção nem recolher credenciais humanas.
- A validação técnica de Storage usa fixtures sintéticas e não sensíveis no ambiente de teste; não exige documentos reais no Storage remoto.
- Não iniciar pagamentos reais nem gravar confirmações sintéticas em produção.
- Não executar migrations, DDL ou DML no Supabase remoto como parte dos workflows.
- Não executar deploy, preview ou promoção Vercel sem autorização individual explícita.

## Estado

A infraestrutura e os workflows automatizados estão aprovados no HEAD indicado. O M7 não está globalmente fechado: a aprovação de CI local não substitui a aceitação administrativa com contas humanas reais nem os restantes critérios transversais ainda não demonstrados.

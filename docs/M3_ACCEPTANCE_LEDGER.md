# RentFlow — ledger de aceitação M3

**Data de reconciliação:** 25-12-2026  
**Branch:** feat/m3-business-app-core-api  
**PR:** #5 — Draft, aberta, sem merge  
**Último commit com CI integralmente aprovado:** b33fcc7bb0d943365b08758e55e36cf4cbcb67d0  
**HEAD actual da branch:** 39d15b6e1a5e238d729514cf114dea0674e9313a — workflows de revalidação em execução (M2, M3 e Engineering).

## Percentual do milestone

**M3: 55%** (mantido). A intervenção actual consolidou a implementação e os testes de domínio, mas não aumenta o percentual do milestone: as três migrations ainda não aplicadas, a validação SQL remota, rate limiting QR e parecer jurídico continuam a impedir o avanço verificável dos critérios de integração e protecção.

## Matriz de aceitação M3

| Critério | Estado | Evidência / dependência | Impacto |
|---|---|---|---|
| Contratos, modelos, versões e emissão | Implementado e validado por CI | Core API, testes M3, PR #5; CI 51694321632 SUCCESS | Contribui para fecho |
| Core API SSR/Bearer, membership e permissões | Implementado e validado por CI | lib/auth/api-context.ts; testes M3/Engineering SUCCESS | Contribui para fecho |
| Business App operacional integrada | Implementado e validado por CI | clientes, frota, reservas, extensões, contratos e operações; export Android SUCCESS | Contribui para fecho |
| Customer App/portal e links temporários | Implementado e validado por CI | token-scoped, evidências e revisões; export Android SUCCESS | Contribui para fecho |
| Entrega/devolução e revisão de 48h | Implementado; validação DB parcial | migration core e SQL histórico; upload Customer adicional depende da migration 20261224100000 | Parcial |
| Protecção contratual e ocorrências | Implementado em código; DB incompleto | migration 20261224120000 ainda ausente do remoto; validação SQL pendente | Parcial |
| QR: emissão, revogação e verificação pública | Implementado em código; DB incompleto | migration 20261223120000 ausente do remoto; rate limiting ainda por implementar | Parcial |
| Verificação SQL M3 de schema, RLS, grants e RPCs | Preparada; não executada integralmente | supabase/tests/rentflow_m3_database_contract.sql; aguarda reconciliação/aplicação autorizada das migrations | Pendente |
| Reprodutibilidade de migrations local | Bloqueada por histórico divergente | oito migrations Core remote-only documentadas em docs/SUPABASE_HISTORICAL_RECONCILIATION.md | Pendente |
| Parecer jurídico formal (contratos, caução, QR e dados) | Pendente externo | docs/M3_LEGAL_REVIEW_MOZAMBIQUE.md; profissional habilitado em Moçambique | Pendente |
| Sessões reais, dispositivos e E2E transversal | Adiado para M7 | Directiva principal, secções 9 e 9.1 | Não bloqueia validação própria M3 |

## Reconciliação Supabase — leitura remota em 25-12-2026

Project ref dgkegqtthjvnlnfmkamu, estado ACTIVE_HEALTHY.

- Última migration M3 presente no histórico remoto: 20261222100000_m3_schedule_inspection_review_expiry.
- Ainda ausentes do remoto: 20261223120000_m3_contract_qr_verification; 20261224100000_m3_customer_evidence_upload; 20261224120000_m3_incident_resolution_workflow.
- Consulta de catálogo confirmou ausentes: tabela rental_contract_certificates, coluna customer_access_link_id, RPC update_rental_incident_status, RPC QR e RPC de registo de upload Customer.
- Não foram aplicadas migrations remotas.
- Não executar supabase db reset local: oito versões Core remotas não têm ficheiros-fonte verificáveis na branch. Não inventar migrations históricas nem alterar schema_migrations.

## Evidência CI

| Workflow | Run | Resultado |
|---|---:|---|
| Engineering Checks | 51694321642 | SUCCESS |
| M2 Domain Validation | 51694321627 | SUCCESS |
| M3 Contract Domain Validation | 51694321632 | SUCCESS |

O workflow M3 incluiu testes M3, TypeScript, ESLint, build Web, TypeScript móvel e exports Android Business e Customer. Estes resultados não provam a aplicação das migrations remotas nem aceitação funcional em dispositivos reais.

## Percentuais fixos do projecto

| Milestone | Fecho |
|---|---:|
| M1 | 100% |
| M2 | 100% |
| M3 | 55% |
| M4 | 0% |
| M5 | 0% |
| M6 | 0% |
| M7 | 15% |
| **Global (média simples)** | **38,6%** |

Cálculo global: (100 + 100 + 55 + 0 + 0 + 0 + 15) / 7 = 38,6%.

## Controlo de alterações

- PR #5 continua Draft e aberta.
- PR #6 GPS permanece independente.
- Sem merge, deploy, preview, build Vercel ou publicação.
- Sem alterações remotas Supabase.
- M7 mantém sessões reais, E2E transversal, segurança multi-tenant real, regressão global, testes físicos e aceitação final.
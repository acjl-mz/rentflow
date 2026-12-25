# RentFlow — ledger de aceitação M3

**Data de reconciliação:** 25-12-2026  
**Branch:** feat/m3-business-app-core-api  
**PR:** #5 — Draft, aberta, sem merge  
**HEAD verificado antes desta actualização:** 07aa032d919096d3be352017310b6c31e9ee9136

## Percentual do milestone

**M3: 60%**. As três migrations incrementais base M3 foram aplicadas ao Supabase remoto e o contrato SQL de schema, RLS, RPCs e grants executou sem excepções. O incremento de 5 pontos corresponde à integração efectiva das tabelas e RPCs no ambiente remoto. Rate limiting QR, validação funcional real das jornadas e parecer jurídico continuam pendentes.

## Matriz de aceitação M3

| Critério | Estado | Evidência / dependência | Impacto |
|---|---|---|---|
| Contratos, modelos, versões e emissão | Implementado e validado por CI | Core API, testes M3, PR #5; CI 51694321632 SUCCESS | Contribui para fecho |
| Core API SSR/Bearer, membership e permissões | Implementado e validado por CI | lib/auth/api-context.ts; testes M3/Engineering SUCCESS | Contribui para fecho |
| Business App operacional integrada | Implementado e validado por CI | clientes, frota, reservas, extensões, contratos e operações; export Android SUCCESS | Contribui para fecho |
| Customer App/portal e links temporários | Implementado e validado por CI | token-scoped, evidências e revisões; export Android SUCCESS | Contribui para fecho |
| Entrega/devolução e revisão de 48h | Implementado; validação DB parcial | migrations core e 20261224100000 aplicadas; contrato SQL passou | Parcial |
| Protecção contratual e ocorrências | Implementado em código; DB incompleto | migration 20261224120000 aplicada; RPC presente e grants validados pelo contrato SQL | Parcial |
| QR: emissão, revogação e verificação pública | Código base e DB implementados; rate limiting preparado em branch | migration 20261223120000 aplicada; nova migration 20261225070000 e rota protegida preparadas, aguarda CI do novo HEAD e aplicação remota autorizada | Parcial |
| Verificação SQL M3 de schema, RLS, grants e RPCs | Executada com sucesso | supabase/tests/rentflow_m3_database_contract.sql; verificou tabelas, RLS/FORCE RLS, RPCs, grants, bucket, cron e regra de 48h | Concluída |
| Reprodutibilidade de migrations local | Bloqueada por histórico divergente | oito migrations Core remote-only documentadas em docs/SUPABASE_HISTORICAL_RECONCILIATION.md | Pendente |
| Parecer jurídico formal (contratos, caução, QR e dados) | Pendente externo | docs/M3_LEGAL_REVIEW_MOZAMBIQUE.md; profissional habilitado em Moçambique | Pendente |
| Sessões reais, dispositivos e E2E transversal | Adiado para M7 | Directiva principal, secções 9 e 9.1 | Não bloqueia validação própria M3 |

## Reconciliação Supabase — estado remoto após aplicação em 25-12-2026

Project ref dgkegqtthjvnlnfmkamu, estado ACTIVE_HEALTHY.

- As três migrations adicionais foram aplicadas com sucesso via Supabase migration runner, em ordem: QR, upload Customer e ciclo de estado de ocorrências.
- Versões geradas no histórico remoto: 20261225060201 / 20261223120000_m3_contract_qr_verification; 20261225060220 / 20261224100000_m3_customer_evidence_upload; 20261225060241 / 20261224120000_m3_incident_resolution_workflow.
- Postflight read-only confirmou tabela QR, coluna customer_access_link_id, uploaded_by nullable e todas as RPCs públicas/privadas esperadas.
- Grants confirmados: apenas service_role executa os wrappers de upload Customer; anon executa apenas verificação QR; anon não executa RPC de ocorrências.
- O contrato SQL M3 completo executou sem excepções; bucket privado, RLS/FORCE RLS, privilégios e cron de expiração confirmados.
- As oito migrations históricas sem ficheiros-fonte continuam intactas; não houve reset nem alteração do histórico anterior.
- Não executar supabase db reset local: oito versões Core remotas não têm ficheiros-fonte verificáveis na branch. Não inventar migrations históricas nem alterar schema_migrations.

## Evidência CI

| Workflow | Run | Resultado |
|---|---:|---|
| Engineering Checks | 51744192376 (07aa032d) | SUCCESS |
| M2 Domain Validation | 51744192403 (07aa032d) | SUCCESS |
| M3 Contract Domain Validation | 51744192389 (07aa032d) | SUCCESS |

O workflow M3 incluiu testes M3, TypeScript, ESLint, build Web, TypeScript móvel e exports Android Business e Customer. Estes resultados não provam a aplicação das migrations remotas nem aceitação funcional em dispositivos reais.

## Percentuais fixos do projecto

| Milestone | Fecho |
|---|---:|
| M1 | 100% |
| M2 | 100% |
| M3 | 60% |
| M4 | 0% |
| M5 | 0% |
| M6 | 0% |
| M7 | 15% |
| **Global (média simples)** | **39,3%** |

Cálculo global: (100 + 100 + 60 + 0 + 0 + 0 + 15) / 7 = 39,3%.

## Controlo de alterações

- PR #5 continua Draft e aberta.
- PR #6 GPS permanece independente.
- Sem merge, deploy, preview, build Vercel ou publicação.
- Três migrations incrementais aplicadas ao Supabase, sem reset e sem alterar as oito migrations históricas.
- M7 mantém sessões reais, E2E transversal, segurança multi-tenant real, regressão global, testes físicos e aceitação final.
# RentFlow M5 — Acceptance ledger

**Estado:** em desenvolvimento; não aprovado para merge.
**Branch:** `feat/m5-accounting-ledger-settlement`
**PR:** #15 (Draft; base `feat/m7-super-admin-and-business-web`).
**Último commit observado:** `d70242ffdb1cc328151449104246960fa6fe2dd5`.

## Escopo
- Ledger contabilístico append-only, com lançamentos de débito/crédito balanceados e idempotentes.
- Beneficiários com verificação por owner/admin.
- Liquidações e tentativas apenas sandbox; nenhuma movimentação real de fundos.
- Falhas/retries, reconciliação e reversões compensatórias.
- APIs com autorização por papel e contexto de negócio.
- Workspace contabilístico e saldos.
- Contrato SQL de RLS, grants e RPC.

## Evidência existente
- Workflow M5 run 51852253260: testes específicos e suite completa (113 testes) passaram; TypeScript falhou.
- Falha TypeScript identificada: inputs nullable em reconcile RPC.
- Workflow M4 run 51852253239: E2E browser e TypeScript mobile passaram; job M4 payments falhou no mesmo erro TypeScript da rota M5.
- Correcções submetidas à rota de reconciliação e aos tipos RPC.
- Idempotência explícita acrescentada à reconciliação e reversões; repetição de reversão após reversão total retorna o registo existente.
- Nenhuma migration aplicada ao Supabase remoto; nenhum merge ou deploy.

## Pendências de aceitação
- Reexecutar M5, M4, M2, M3, Engineering Checks, ESLint e build no commit final.
- Executar migration e contrato M5 em Supabase local isolado, sem `supabase link`, sem paid branches e sem tocar no remoto.
- Revisão técnica de todas as funções SECURITY DEFINER, search_path, autorização tenant-scoped e grants.
- Corrigir e validar os tipos de retorno das RPCs em `database.types.ts`.
- Acrescentar testes de API para permissões, validação, idempotência e erros.
- Interface contabilística inicial adicionada em `app/app/accounting/page.tsx` e `components/workspace/accounting-manager.tsx`; requer TypeScript, lint, build e testes de browser.
- Testes integrados UI/API/DB em ambiente local; Auth real multi-tenant e aceitação global pertencem a M7.

## Riscos técnicos já identificados para resolução
- A RPC de reconciliação e a de reversão têm verificações explícitas de idempotência em repetição, inclusive após alterações posteriores de estado; falta executar o contrato SQL.
- O modelo de beneficiário da quota da plataforma precisa de revisão: actualmente a chave `(business_id, beneficiary_type)` cria um beneficiário platform por negócio. Confirmar que isto representa apenas uma obrigação contabilística e não uma carteira/custódia.
- As seis funções `SECURITY DEFINER` têm `search_path` vazio, validação de `auth.uid()` e autorização por `private.has_business_role`; concedido `USAGE` do schema `private` a `authenticated`. Falta validar grants/RLS no Postgres local.
- Workflow M5 actualizado para aceitar PR com base M7; execução do commit final ainda pendente.

## Estado de integração observado (2026-12-25 23:xx +0200)\n- PR #15 continua Draft e aberto; base M7; head `d70242ffdb1cc328151449104246960fa6fe2dd5`.\n- A branch M5 diverge da branch M7 (histórico anterior: 18 commits ahead / 40 behind; verificar novamente antes de integrar).\n- `mergeable=false` no último snapshot; não tentar merge até reconciliar a divergência e executar regressão sobre a base actualizada.\n- Run M5 anterior `51852253260`: 113 testes passaram; TypeScript falhou por inputs `string | null` na rota reconcile. Correcção submetida; run final no head actual ainda sem resultado disponível.\n- UI M5 inicial foi adicionada, mas ainda não validada por browser.\n\n## Limites de controlo
- Não executar pagamentos reais, M-Pesa B2C, transferências ou custódia.
- Não aplicar migration remota sem autorização explícita.
- Não usar Supabase paid development branches.
- Não fazer merge, deploy, preview ou promoção sem autorização explícita.

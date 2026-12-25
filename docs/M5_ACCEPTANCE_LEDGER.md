# RentFlow M5 — Acceptance ledger

**Estado:** em desenvolvimento; não aprovado para merge.
**Branch:** `feat/m5-accounting-ledger-settlement`
**PR:** #15 (Draft; base `feat/m7-super-admin-and-business-web`).
**Último commit observado:** `c5824cd7f4a54002cf9badc91b50e5fe79d43c0f` (actualizar após novos commits).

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
- Criar interface contabilística para beneficiários, ledger, liquidações, tentativas, reconciliações e reversões.
- Testes integrados UI/API/DB em ambiente local; Auth real multi-tenant e aceitação global pertencem a M7.

## Riscos técnicos já identificados para resolução
- A RPC de reconciliação e a de reversão devem garantir idempotência em repetição, inclusive após o estado final.
- O modelo de beneficiário da quota da plataforma precisa de revisão: actualmente a chave `(business_id, beneficiary_type)` cria um beneficiário platform por negócio. Confirmar que isto representa apenas uma obrigação contabilística e não uma carteira/custódia.
- A função de workspace usa `SECURITY DEFINER`; manter validação explícita de `auth.uid()` e `private.has_business_role`, `search_path` fixo e retorno estritamente limitado ao negócio autorizado.
- Confirmar que o workflow de M5 é accionado pela branch e pelo PR com base M7; o filtro actual de branches do evento pull_request não inclui a base M7.

## Limites de controlo
- Não executar pagamentos reais, M-Pesa B2C, transferências ou custódia.
- Não aplicar migration remota sem autorização explícita.
- Não usar Supabase paid development branches.
- Não fazer merge, deploy, preview ou promoção sem autorização explícita.

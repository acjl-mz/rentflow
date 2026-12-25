# RentFlow M5 — Acceptance ledger

**Estado:** implementação em validação; não aprovada para merge.
**Branch de integração:** `feat/m5-accounting-ledger-integrated`
**PR:** #16 (Draft; base `feat/m7-super-admin-and-business-web`). PR legado #15 não foi integrado.
**Último commit de código/testes:** `d8b976f7e06be9a32685b86ae32115f78b568fe8`.

## Entregue nesta branch
- Ledger append-only, lançamentos débito/crédito, beneficiários, liquidações, tentativas sandbox, reconciliação e reversões compensatórias.
- APIs de negócio com autorização por papel e contexto de negócio.
- Workspace Web em `/app/accounting`, agora com visão geral, indicadores, acções pendentes, beneficiários, actividade recente, separadores de liquidações e livro contabilístico, pesquisa e estados.
- Layout responsivo desktop/mobile para a página contabilística, com paleta RentFlow navy/champagne e componentes consistentes com a M7.
- Navegação M7 preservada; Contabilidade aparece apenas para papéis com `canManagePayments`.
- Acções de verificação owner/admin; simulações/reconciliações/reversões owner/admin/finance, conforme as permissões da API.
- Teste estático de UI/navegação/limites de papel adicionado à suite M5.
- Corrigido o campo temporal das tentativas para `started_at`, conforme o esquema SQL (`attempts` não tem `created_at`).

## Evidência CI
- M5 run `51856136287`: sucesso no commit anterior à reformulação visual; testes M5, suite geral (113 testes), TypeScript, ESLint e build concluídos.
- PR checks no mesmo commit: M4 `51856140894`, M3 `51856140881`, M2 `51856140886`, Engineering Checks `51856140855`: todos concluídos com sucesso.
- A interface visual, o alinhamento `started_at` e o teste estático adicional foram submetidos depois desse commit. **Ainda não existe resultado CI final para o head actual**.

## Pendências obrigatórias
- Executar novamente M5, M4, M3, M2, Engineering Checks, TypeScript, ESLint e build no head final.
- Executar migration e contrato M5 num Postgres/Supabase local isolado. Não usar `supabase link`, paid branches ou ambiente remoto.
- Rever grants/RLS e todas as funções SECURITY DEFINER em execução SQL, não apenas por inspecção textual.
- Adicionar/validar testes API e E2E de permissões, fluxos ledger, tentativas, reconciliação e reversões.
- Confirmar navegação autenticada por perfil e renderização desktop/mobile em browser real.
- Auth multi-tenant real e aceitação global continuam no escopo M7.

## Riscos e limites
- Beneficiário `platform` é uma obrigação contabilística por negócio; confirmar no teste SQL que não cria carteira nem custódia de fundos.
- Todas as liquidações são `sandbox`; sem M-Pesa B2C, transferências, wallet, custódia ou movimentação real.
- Nenhuma migration foi aplicada ao Supabase remoto.
- Sem merge, deploy, preview ou promoção para produção.

## Integração
- A branch integrada foi recriada sobre a M7 actual; comparação anterior indicava zero commits atrás.
- O PR #16 permanece Draft e não deve ser integrado até CI final, contrato SQL e E2E aprovados.

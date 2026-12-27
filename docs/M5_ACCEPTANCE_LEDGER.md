# RentFlow M5 — Acceptance ledger

**Estado:** implementação e validação automatizada próprias concluídas; pronta para integração controlada em M7.
**Branch:** `feat/m5-accounting-ledger-integrated`
**PR:** #16 (aberta, Ready for Review; base M7).
**HEAD verificado:** `ee9d68624df122766f81589d9b5818e6119342f4`.

## Implementação entregue
- Ledger append-only com lançamentos débito/crédito e histórico de compensações.
- Beneficiários com verificação owner/admin.
- Liquidações e tentativas exclusivamente sandbox, reconciliação e reversões.
- APIs com verificação de contexto empresarial e autorização por papel.
- Workspace Web /app/accounting com indicadores, recebimentos por lançar, beneficiários, actividade recente, tabs de liquidações e ledger, pesquisa e estados localizados.
- CSS responsivo desktop/mobile, identidade navy/champagne.
- Navegação M7 preservada; item Contabilidade condicionado por permissões.
- Fixture E2E protegida por NODE_ENV=development e RENTFLOW_E2E=1.

## Evidência de validação no HEAD actual
Workflow M5 #105, run `51876699073`, commit `ee9d68624df122766f81589d9b5818e6119342f4`: **SUCCESS**.
- Supabase local isolado iniciado; migrations do repositório aplicadas apenas na base local efémera.
- Contrato SQL M5 de RLS, privilégios e RPCs executado sem excepções.
- Testes de contrato contabilístico M5 e suite unitária completa concluídos.
- TypeScript e ESLint concluídos.
- Playwright M5 desktop/mobile concluído.
- Artefacto visual `m5-accounting-visual-review` carregado no run 105 (artifact `17883897919`).
- Build de produção concluído no workflow CI; nenhum deploy foi iniciado.

Workflows transversais no mesmo HEAD:
- M2 run `51876699071`: success.
- M3 run `51876699044`: success.
- M4 run `51876699035`: success.
- Engineering Checks run `51876699182`: success.

## Limites e aceitação ainda externa/transversal
- A validação automatizada própria da M5 está concluída; integração no branch M7 continua pendente de merge autorizado.
- Sessões Auth reais por papel, duas empresas reais e negativas cross-tenant em todas as APIs financeiras pertencem à aceitação integrada M7.
- Revisão visual humana da aplicação num ambiente visível continua pendente; o artefacto CI é evidência técnica, não aprovação do utilizador.
- O modelo permanece não custodial: não há wallet, custódia, pagamentos reais, M-Pesa B2C ou transferência de fundos.
- Beneficiário platform é obrigação contabilística, não carteira.
- Parecer jurídico/fiscal sobre comissões, facturação e operação financeira permanece externo; não declarar conformidade legal.
- A migration M5 foi aplicada apenas em Postgres local isolado. Não foi aplicada ao Supabase remoto.

## Controlo de alterações
- PR #16 permanece aberta para integração controlada em M7.
- PR #15 é uma proposta anterior/duplicada da M5 e não deve ser integrada em paralelo com a PR #16.
- Nenhum merge, deploy, preview, build de deploy Vercel ou promoção para produção foi executado.
- Nenhuma migration remota, reset ou reescrita de histórico foi executada.

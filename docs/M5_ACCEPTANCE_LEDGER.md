# RentFlow M5 — Acceptance ledger

**Estado:** **100% — fecho técnico do domínio concluído e integrado na linha principal.**  
**Branch de referência:** `main`  
**HEAD integrado e validado:** `e80294c22323530bce4c1184b3a54af25680a142`  
**Workflow M5 pós-merge:** [run 52751947663](https://github.com/acjl-mz/rentflow/actions/runs/52751947663) — SUCCESS  
**Aceitação transversal M7:** [run 52751947727](https://github.com/acjl-mz/rentflow/actions/runs/52751947727) — SUCCESS

## Implementação entregue

- Ledger append-only com lançamentos débito/crédito, invariantes de equilíbrio e histórico de compensações.
- Idempotência e protecção contra duplicação de lançamentos.
- Beneficiários com verificação e controlo por papel.
- Liquidações e tentativas em sandbox, incluindo estados, falhas/reprocessamento, reconciliação e reversões compensatórias.
- APIs tenant-scoped e verificações de autorização por papel.
- Workspace Web `/app/accounting` com indicadores, recebimentos por lançar, beneficiários, actividade recente, liquidações e ledger.
- Interface responsiva desktop/mobile e navegação condicionada por permissões.
- Testes de contrato contabilístico, SQL/RLS, suite unitária e E2E desktop/mobile.

## Matriz de validação no HEAD integrado

| Requisito | Estado | Evidência |
|---|---|---|
| Migration M5 aplicada em ambiente isolado | Aprovado | Job `m5-accounting`, run 52751947663 |
| Contrato SQL de segurança, privilégios e RPCs | Aprovado | Step “Execute M5 database security and accounting contract” |
| Contratos contabilísticos e invariantes | Aprovado | Step “M5 accounting contract tests” |
| Suite unitária completa | Aprovado | Step “Full unit suite” |
| TypeScript e ESLint | Aprovado | Steps correspondentes no run 52751947663 |
| E2E do workspace desktop/mobile | Aprovado | Step “M5 accounting workspace desktop and mobile E2E” |
| Evidência visual Playwright | Recolhida | Step “Upload M5 visual review screenshots” |
| Build de produção | Aprovado | Step “Production build” |
| Integração transversal | Aprovado em CI local | M7 run 52751947727 |
| Isolamento tenant e navegação responsiva | Aprovado em CI local | E2E run 52751947769 |

## Limites funcionais preservados

- Liquidações são exclusivamente simuladas em ambiente de teste; não existe movimentação real de fundos.
- Não há wallet, custódia, pagamentos reais, M-Pesa B2C ou transferência de fundos.
- Beneficiário da plataforma representa obrigação contabilística, não uma carteira.
- Não foram aplicadas migrations M5 ao Supabase remoto nesta intervenção.
- As sessões humanas reais e a aceitação transversal com contas reais permanecem no M7.
- Os resultados locais/CI não representam aprovação operacional ou comercial de prestadores externos.

## Controlo de alterações

O código M5 está presente na linha `main` e o workflow M5 pós-merge terminou com sucesso no commit de referência. A validação local aplicou migrations apenas numa instância Supabase isolada e descartável. Não houve alteração ao Supabase remoto, pagamento real, deploy Vercel ou promoção de produção.

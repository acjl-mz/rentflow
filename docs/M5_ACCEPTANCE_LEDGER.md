# RentFlow M5 — Acceptance ledger

**Estado:** implementação em validação; não aprovada para merge.
**Branch:** `feat/m5-accounting-ledger-integrated`
**PR:** #16 (Draft; base M7).
**Último commit com correcção de sintaxe E2E:** `23a91adfd60baab9cafdf07d75345caf18128bca`.

## Implementação entregue
- Ledger append-only com lançamentos débito/crédito e histórico de compensações.
- Beneficiários com verificação owner/admin.
- Liquidações e tentativas exclusivamente sandbox, reconciliação e reversões.
- APIs com verificação de contexto empresarial e autorização por papel.
- Workspace Web /app/accounting redesenhado, indicadores, recebimentos por lançar, beneficiários, actividade recente, tabs de liquidações e ledger, pesquisa e estados localizados.
- CSS responsivo desktop/mobile, identidade navy/champagne.
- Navegação M7 preservada; item Contabilidade condicionado por canManagePayments.
- Fixture E2E protegida por NODE_ENV=development e RENTFLOW_E2E=1.

## Evidência de testes
- Commit anterior: 114 testes gerais, testes M5, TypeScript e ESLint passaram.
- Build de produção passou em Engineering Checks no commit `137f1d32`.
- E2E M5 executou no commit `137f1d32`, mas falhou por selector: tabs eram role=tab, o teste procurava button. Corrigido no commit `3a7c438`.
- A execução seguinte detectou literal `\n` inválido em TypeScript; corrigido no commit `d2a77059`.
- Correcção de sintaxe submetida no commit `23a91ad`; a nova execução CI está em curso.
- M2 e Engineering Checks passaram no commit `137f1d32`; M3/M4 também tinham os testes de domínio e E2E em sucesso, com os builds a completar.
- Não declarar CI verde no head actual até obter resultado final.

## Pendências
- CI M5/M4/M3/M2/Engineering Checks no head actual.
- E2E M5 desktop/mobile verde e artefactos visuais inspeccionados.
- Execução da migration e contrato M5 num Postgres local isolado; nenhum Supabase branch pago, reset, remote link ou migration remota.
- Testes SQL efectivos de grants/RLS, isolamento tenant, ledger idempotente e operações sandbox.
- Cobertura API de papéis e reversões parciais/integrais.
- Revisão visual humana após o utilizador ter acesso a versão autorizada para revisão.

## Limites
- Sem wallet, custódia, pagamentos reais ou transferência de fundos.
- Beneficiário platform é obrigação contabilística, não carteira.
- Sem merge, deploy, preview ou promoção para produção.
- Auth multi-tenant real e aceitação final global permanecem no âmbito M7.

## Actualização de intervenção (2026-12-25, head 75a1eece)

- Corrigida a tipagem do fixture E2E: `attempts` deixa de ser inferido como `never[]`.
- Corrigido o mock E2E de beneficiários para registar o método HTTP e confirmar a chamada PATCH usada pela interface.
- Removidos caracteres literais `\\n` que estavam a invalidar a sintaxe TypeScript no teste.
- Fixada a versão da Supabase CLI em `2.67.1` para evitar a consulta dinâmica de release que falhou por rate limit.
- O commit `75a1eece5ca81d37a021b2b311fdceac2f1fe90e` está a ser validado pelos workflows M5, M4, M3, M2 e Engineering Checks. Todos ainda estavam em execução/queued no último registo; não há aprovação final a declarar.
- A migration e o contrato SQL ainda não têm execução comprovada em Postgres local. A tentativa anterior falhou antes do arranque do Supabase, primeiro por rate limit na resolução da versão CLI.
- Nenhuma migration remota, merge, preview ou deploy foi executado.


## Actualização de aceitação — 2026-12-26 (commit 146b9ae307f2c9e9d90642eb8a73c4270fa75a01)

### Execução final confirmada
Workflow M5 #103, run `51876217294`, terminou com sucesso no commit acima:
- Supabase local isolado iniciado com sucesso.
- Todas as migrations do repositório aplicadas com sucesso.
- Contrato SQL M5 de RLS, privilégios e RPCs executado com sucesso.
- Testes de contrato contabilístico M5 concluídos.
- Suite unitária completa concluída.
- TypeScript e ESLint concluídos.
- Playwright M5 desktop/mobile concluído.
- Capturas desktop/mobile carregadas como artefacto `m5-accounting-visual-review` (artifact `17883309338`).
- Build de produção concluído com sucesso.

Workflows transversais no mesmo commit:
- M2 run `51876217309`: success.
- M3 run `51876217301`: success.
- M4 run `51876217283`: success.
- Engineering Checks run `51876217297`: success.

### Revisão das capturas
As capturas do artefacto foram descarregadas e inspeccionadas:
- Desktop 1280x1030: hierarquia de página, quatro indicadores, resumo contabilístico, tabs, recebimentos confirmados, beneficiários, movimentos recentes e aviso explícito de sandbox; sem sobreposição técnica visível.
- Mobile 390x1362: cartões em duas colunas, secções empilhadas, acções acessíveis, tabs e tabelas contidas; sem overflow horizontal detectado pelo E2E.
- O workspace indica explicitamente que as liquidações são simulações e que não há movimentação, guarda ou transferência de dinheiro.

### Estado de aceitação
- Implementação e validação automatizada própria da M5: concluídas no commit indicado.
- Integração com a branch M7: PR #16 ainda aberto/Draft; não fazer merge sem autorização.
- Auth real multi-tenant, sessões reais por perfil e aceitação visual na aplicação publicada continuam no âmbito transversal M7.
- A revisão das capturas aqui registada é inspecção técnica; não representa aprovação visual do utilizador.
- Nenhuma migration remota, merge, deploy, preview ou promoção foi executada.

### Decisão
M5 cumpre os controlos de engenharia, migration local, contrato SQL, testes, E2E responsivo e build no commit `146b9ae307f2c9e9d90642eb8a73c4270fa75a01`. Mantém-se em PR para integração controlada na M7 e não se considera publicada.

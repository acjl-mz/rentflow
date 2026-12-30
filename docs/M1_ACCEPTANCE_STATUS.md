# RentFlow — Estado de aceitação e fecho dos milestones

**Revisão:** 30 de Dezembro de 2026  
**Branch de referência:** `main`  
**HEAD de referência:** `e80294c22323530bce4c1184b3a54af25680a142`

## Estado percentual reconciliado

| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | Fechado no âmbito técnico/estrutural revisto; entregas funcionais transferidas permanecem no M7 |
| M2 — Business Web e operações de aluguer | **100%** | Fecho técnico do domínio preservado; aceitação com contas humanas reais permanece no M7 |
| M3 — Contratos, aplicações e protecção | **100%** | Fecho técnico do domínio documentado; aceitação transversal permanece no M7 |
| M4 — Cobranças, pagamentos recebidos e distribuição | **100%** | Fecho técnico aceite; fluxos de cobrança e distribuição validados sem custódia ou movimentação de fundos |
| M5 — Carteira contabilística e liquidação | **100%** | Implementação, contrato SQL local, testes de domínio e E2E desktop/mobile aprovados; liquidação exclusivamente sandbox |
| M6 — Microgestão, BI e comercialização | **33%** | Despesas e relatório inicial de rentabilidade implementados; BI alargado, exportações e licenciamento ainda não entregues |
| M7 — Integração transversal, segurança e lançamento | **15%** | Infraestrutura e aceitação automatizada local aprovadas; aceitação administrativa com contas humanas reais e restantes critérios transversais continuam pendentes |
| **RentFlow global** | **78,3%** | Média simples dos sete milestones |

Cálculo: (100 + 100 + 100 + 100 + 100 + 33 + 15) / 7 = **78,3%**.

**Base da classificação M6:** dois dos seis grupos de entrega considerados nesta fotografia estão implementados e validados: (1) registo/consulta de despesas e (2) relatório inicial de rentabilidade por viatura. O percentual não representa conclusão de BI, exportações ou licenciamento.

**M7 mantém 15% nesta fotografia:** os workflows verdes comprovam a aceitação automatizada no ambiente local isolado, mas não substituem a validação com as contas humanas reais existentes nem os restantes critérios de aceitação transversal. Não se aumenta o percentual apenas por CI verde.

## Evidência CI — HEAD main

Commit: [e80294c22323530bce4c1184b3a54af25680a142](https://github.com/acjl-mz/rentflow/commit/e80294c22323530bce4c1184b3a54af25680a142)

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

Os oito workflows foram executados após o merge da PR #35. Os jobs M5 e M6 aplicaram as migrations do repositório apenas em Supabase local isolado e executaram os respectivos contratos SQL. O M7 iniciou stack local não ligada, sem alterar o projecto Supabase remoto.

## M1 — Fundação

- Fechado a 100% no âmbito técnico/estrutural revisto em 20-12-2026.
- As entregas funcionais transferidas — Auth/sessão/logout, recuperação, perfil/negócio activo e autoridade global — permanecem no M7, sem reabrir retroactivamente o âmbito técnico M1.

## M2 — Business Web

- Fecho técnico a 100% preservado.
- Os dois critérios administrativos transferidos permanecem no M7: sessões humanas reais e validação operacional real de Storage, conforme a directiva vigente. Fixtures sintéticas em Supabase local são a evidência técnica aceite para desenvolvimento e testes; não são documentos reais de produção.

## M3 — Contratos, aplicações e protecção

- Fecho técnico a 100% conforme `docs/M3_ACCEPTANCE_LEDGER.md`.
- Inclui contratos, Core API, Business App/Customer App, entregas/devoluções, evidências, revisão, ocorrências e QR no âmbito documentado.
- A integração transversal e a aceitação com contas reais permanecem no M7.

## M4 — Cobranças e distribuição

- Fecho técnico a 100% conforme `docs/M4_ACCEPTANCE_LEDGER.md`.
- Jornada de cobrança, submissão/rejeição/reenvio/confirmação manual e cálculo de distribuição validados em sandbox/testes.
- Não representa integração real M-Pesa, custódia ou transferência de fundos.

## M5 — Carteira contabilística e liquidação

- Fecho técnico a 100% conforme a actualização de `docs/M5_ACCEPTANCE_LEDGER.md`.
- Ledger append-only, beneficiários, liquidações sandbox, tentativas, reconciliação e reversões compensatórias cobertos por contrato SQL, testes de domínio e E2E desktop/mobile.
- Sem wallet, custódia, pagamento real, M-Pesa B2C ou transferência de fundos.

## M6 — Microgestão, BI e comercialização

- 33% nesta fotografia, com base nos dois grupos de entrega concluídos: despesas e relatório inicial de rentabilidade por viatura.
- Permanecem por implementar/validar: BI alargado, relatórios e exportações adicionais, licenciamento, planos, serviços premium e catálogo de funcionalidades/limites aprovados.
- Não foram inventados preços, planos, percentagens ou limites comerciais.

## M7 — Integração transversal, segurança e lançamento

- 15% nesta fotografia; o valor não foi aumentado por mera passagem dos workflows.
- A aceitação automatizada no Supabase local isolado passou, incluindo seed de identidades efémeras de teste, aceitação integrada, isolamento tenant e navegação responsiva.
- Permanecem pendentes: validação administrativa com as contas humanas reais existentes, sessões independentes reais e evidência por cenário; confirmação de autoridade Super Admin com sessão humana; restantes verificações transversais de compatibilidade, acessibilidade, desempenho, recuperação e prontidão operacional.
- Não confundir identidades efémeras de CI com contas humanas reais.
- A ausência de documentos reais no Storage remoto não bloqueia a validação técnica com fixtures sintéticas e não sensíveis no ambiente local isolado.

## Controlo de alterações e segurança

- Esta reconciliação documental não aplica migrations ao Supabase remoto.
- Não cria utilizadores no ambiente de produção.
- Não inicia pagamentos reais nem grava confirmações sintéticas em produção.
- Não executa deploy, preview ou promoção Vercel.
- Merge e deploy continuam sujeitos às autorizações individuais previstas em `docs/RENTFLOW_MASTER_DIRECTIVE.md`.

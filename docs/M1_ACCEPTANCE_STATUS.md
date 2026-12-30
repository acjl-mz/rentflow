# RentFlow — Estado de aceitação e fecho dos milestones
**Revisão:** 23 de Dezembro de 2026
**Branch de trabalho:** `feat/m7-super-admin-and-business-web`
**HEAD de referência:** `b9dda881d53210a490d7c41d42f007b254cdd792`

## Estado percentual
| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | Fechado no âmbito técnico/estrutural revisto |
| M2 — Business Web e gestão operacional | **100%** | Fechado conforme aceitação anterior do responsável; não reabrir por falhas de CI posteriores sem evidência de regressão funcional |
| M3 — Contratos, aplicações e protecção | **55%** | Núcleo contratual e documental implementado; apps móveis, QR e aprovação jurídica pendentes; sessões reais e notificações adiadas para M7 |
| M4 — Pagamentos e reconciliação | **0%** | Por iniciar |
| M5 — Carteira contabilística e liquidação | **0%** | Por iniciar |
| M6 — Microgestão, BI e comercialização | **0%** | Por iniciar |
| M7 — Consolidação e lançamento | **15%** | Autoridade global e infraestrutura E2E base implementadas; aceitação Auth real e multi-tenant pendentes |
| **RentFlow global** | **38,6%** | Em desenvolvimento |

Média simples: (100 + 100 + 55 + 0 + 0 + 0 + 15) / 7 = 38,6%.

## Reconciliação M2 — aceitação anterior preservada

O M2 mantém **100% e estado fechado**, conforme a aceitação anteriormente confirmada pelo responsável do projecto. A redução para 25% no registo de 23-12-2026 foi uma regressão documental de classificação e não uma decisão de reabertura do milestone. A branch histórica `feat/m2-business-web-operations` e os seus workflows são evidência técnica auxiliar, mas não anulam a aceitação formal anterior. Os runs M2 com falhas em testes estáticos/TypeScript devem ser tratados como histórico de CI e investigados apenas se afectarem o código actualmente integrado; não reabrem automaticamente um milestone aceite.

Os 40% transferidos do M1 continuam integralmente atribuídos ao M7 e não são contabilizados como trabalho incompleto do M2. Qualquer regressão funcional futura deve ser registada como incidente/correcção, sem alterar retroactivamente a aceitação do M2.

## M3 — evidência e decisões em 23-12-2026

- Sete migrations M3 registadas no Supabase remoto.
- Onze tabelas M3 com RLS e FORCE RLS; sem privilégios directos de escrita para `anon`/`authenticated`.
- Bucket de evidências privado, limite 10 MB, PDF/JPEG/PNG.
- Scheduler de expiração activo a cada cinco minutos, com execuções bem-sucedidas.
- Asserções SQL M3 executadas directamente no PostgreSQL remoto e aprovadas.
- Sessões reais (existem 3 utilizadores Auth, 2 memberships e 2 negócios) e fluxo operacional ficam adiados para M7.
- Notificações externas ficam adiadas para fase posterior/M7.
- Pesquisa jurídica preliminar, matriz de revisão e arquitectura QR registadas em documentos próprios; parecer jurídico formal e implementação QR continuam pendentes.
- Apps Business e Customer ainda não foram construídas; arquitectura React Native + Expo proposta.

## Restrições preservadas

- Sem merge para `main` e sem deploy.
- Sem aplicação de novas migrations remotas nesta intervenção.
- Sem branches pagas no Supabase.
- Sem criação de dados operacionais fictícios.
- Sem activação de assinatura electrónica, cauções automáticas ou QR com alegações de certificação oficial.

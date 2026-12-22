# RentFlow — Estado de aceitação e fecho dos milestones
**Revisão:** 23 de Dezembro de 2026
**Branch de trabalho:** `feat/m7-super-admin-and-business-web`
**HEAD de referência:** `b9dda881d53210a490d7c41d42f007b254cdd792`

## Estado percentual
| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | Fechado no âmbito técnico/estrutural revisto |
| M2 — Business Web e gestão operacional | **25%** | Estado consolidado da branch activa; funcionalidades implementadas não equivalem a aceitação integral |
| M3 — Contratos, aplicações e protecção | **55%** | Núcleo contratual e documental implementado; apps móveis, QR e aprovação jurídica pendentes; sessões reais e notificações adiadas para M7 |
| M4 — Pagamentos e reconciliação | **0%** | Por iniciar |
| M5 — Carteira contabilística e liquidação | **0%** | Por iniciar |
| M6 — Microgestão, BI e comercialização | **0%** | Por iniciar |
| M7 — Consolidação e lançamento | **15%** | Autoridade global e infraestrutura E2E base implementadas; aceitação Auth real e multi-tenant pendentes |
| **RentFlow global** | **27,9%** | Em desenvolvimento |

Média simples: (100 + 25 + 55 + 0 + 0 + 0 + 15) / 7 = 27,9%.

## Reconciliação M2 — não há evidência de 100%

A auditoria das referências consultadas não confirmou M2 a 100%. A documentação da branch histórica `feat/m2-business-web-operations` registava **35%** e descrevia a migration M2 como ainda não aplicada, Storage real e isolamento por sessões reais como pendentes. Os runs M2 dessa branch consultados terminaram com falhas: `50685567622` (21 testes: 20 passaram, 1 falhou em isolamento estático), `50685434272` e `50685172960`. Na branch activa, o workflow M2 `51186485235` passou no commit documental `b9dda88`, mas é validação de domínio/código e não prova aceitação de todas as operações em produção. Por isso, não é correcto marcar M2 como 100% nem recuperar esse valor sem evidência de fecho. O valor 25% fica mantido como registo consolidado da branch activa até reconciliação completa do ledger M2. Não se perdeu código por esta correcção documental.

Os 40% transferidos do M1 continuam integralmente no M7; não devem ser contabilizados como trabalho incompleto do M2.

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

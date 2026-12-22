# RentFlow — Estado de aceitação e fecho dos milestones
**Revisão:** 23 de Dezembro de 2026
**Branch de trabalho:** `feat/m7-super-admin-and-business-web`
**HEAD de referência:** `088e787af76842f4cf12e389045e9891e7ee9319`

## Estado percentual
| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | Fechado no âmbito técnico/estrutural revisto |
| M2 — Business Web e gestão operacional | **25%** | Frota/clientes, dashboard, reservas e calendário implementados; aceitação final centralizada em M7 |
| M3 — Contratos, aplicações e protecção | **55%** | Núcleo contratual, modelos, portal web, entregas/devoluções, evidências, garantias e ocorrências implementados; falta aceitação ponta a ponta real, canal externo, apps móveis, QR e validação jurídica |
| M4 — Pagamentos e reconciliação | **0%** | Por iniciar |
| M5 — Carteira contabilística e liquidação | **0%** | Por iniciar |
| M6 — Microgestão, BI e comercialização | **0%** | Por iniciar |
| M7 — Consolidação e lançamento | **15%** | Autoridade global e infraestrutura E2E base implementadas; campanha integrada, Auth real e multi-tenant pendentes |
| **RentFlow global** | **27,9%** | Em desenvolvimento |

Média simples: (100 + 25 + 55 + 0 + 0 + 0 + 15) / 7 = 27,9%. O percentual M3 reflecte implementação técnica e validação estrutural comprovada; não conta como concluídos os testes com sessões/dados reais, as notificações externas, as aplicações móveis, o QR ou a validação jurídica.

## M3 — evidência acrescentada em 23-12-2026
- M3.1–M3.7 implementados na branch de trabalho.
- CI M3 run `51183657461` e CI de engenharia run `51183657643`: SUCCESS no commit `088e787`.
- Sete migrations M3 registadas no projecto Supabase remoto `rentflow`.
- Onze tabelas M3 com RLS e FORCE RLS; sem privilégios directos de escrita para `anon`/ `authenticated`.
- Bucket de evidências privado, limite 10 MB e tipos PDF/JPEG/PNG.
- Job de expiração de revisões activo a cada cinco minutos, com duas execuções bem-sucedidas.
- Teste SQL de contrato M3 executado no PostgreSQL remoto: PASS.
- Não foram feitos merge para `main` nem deploy.

## Infraestrutura e pendências M7
- CI de engenharia separado do workflow E2E final.
- Workflow M7 manual, com opção de stack Supabase local não ligada a remoto.
- Guardas de ambiente contra hosts Supabase remotos.
- Fixtures isoladas por teste/worker, UUID determinístico, reset e simuladores de email/Storage/pagamentos.
- Readiness endpoint protegido por ambiente.
- Playwright com traces/screenshots/vídeo em falhas e artefactos do workflow.
- Executar workflow integrado M7.
- Reconciliação do histórico de migrations: oito definições históricas continuam ausentes; não inventar nem reconstruir.
- Validar Auth real, workspace e papel de super administrador por sessão.
- Validar isolamento multi-tenant com duas sessões reais independentes.
- Validar persistência PostgREST, RLS e Storage local quando o schema local puder ser reproduzido com segurança.

## Evidência histórica
- CI runs `50789684324` e `50788927102`: SUCCESS em commits anteriores.
- As suites anteriores eram simuladas e não comprovavam Auth real, persistência PostgREST ou isolamento multi-tenant por sessões reais.
- Nenhum merge ou deploy foi executado.

# RentFlow — Estado de aceitação e fecho do M1
**Revisão:** 21 de Dezembro de 2026
**Branch:** `feat/m7-super-admin-and-business-web`
**HEAD anterior à plataforma E2E:** `b171ea34d4f27ab767895f7b55e346e24cfb5e1a`

## Estado percentual
| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | Fechado no âmbito técnico/estrutural revisto |
| M2 — Business Web e gestão operacional | **25%** | Frota/clientes, dashboard, reservas e calendário implementados; aceitação final centralizada em M7 |
| M3 — Contratos, aplicações e protecção | **0%** | Por iniciar |
| M4 — Pagamentos e reconciliação | **0%** | Por iniciar |
| M5 — Carteira contabilística e liquidação | **0%** | Por iniciar |
| M6 — Microgestão, BI e comercialização | **0%** | Por iniciar |
| M7 — Consolidação e lançamento | **15%** | Autoridade global e infraestrutura E2E base implementadas; campanha integrada, Auth real e multi-tenant pendentes |
| **RentFlow global** | **20,0%** | Em desenvolvimento |

Média simples: (100 + 25 + 0 + 0 + 0 + 0 + 15) / 7 = 20,0%. A infraestrutura não aumenta o percentual antes da execução M7 com evidência.

## Infraestrutura adicionada (ainda não estabilizada)
- CI de engenharia separado do workflow E2E final.
- Workflow M7 manual, com opção de stack Supabase local não ligada a remoto.
- Guardas de ambiente contra hosts Supabase remotos.
- Fixtures isoladas por teste/worker, UUID determinístico, reset e simuladores de email/Storage/pagamentos.
- Readiness endpoint protegido por ambiente.
- Playwright com traces/screenshots/vídeo em falhas e artefactos do workflow.

## Pendências M7
- Executar CI do novo HEAD e workflow integrado M7.
- Reconciliação do histórico de migrations: oito definições históricas continuam ausentes; não inventar nem reconstruir.
- Validar Auth real, workspace e papel de super administrador por sessão.
- Validar isolamento multi-tenant com duas sessões reais independentes.
- Validar persistência PostgREST, RLS e Storage local quando o schema local puder ser reproduzido com segurança.

## Evidência histórica
- CI run `50789684324`, commit `b171ea34d4f27ab767895f7b55e346e24cfb5e1a`: SUCCESS.
- CI run `50788927102`, commit `acb42f773b09ba82695bd2978a27aba57023f704`: SUCCESS.
- As suites anteriores eram simuladas e não comprovavam Auth real, persistência PostgREST ou isolamento multi-tenant por sessões reais.
- Nenhum merge ou deploy foi executado.

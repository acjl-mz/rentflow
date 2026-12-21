# RentFlow — plataforma E2E centralizada (M7)
**Estado:** infraestrutura base em construção; ainda não estabilizada por evidência verde.

## Organização
M7 é o único milestone que executa campanhas de aceitação funcional, integração, regressão, segurança, acessibilidade, desempenho e E2E dos M1–M6. M1–M6 concentram-se na construção. Verificações locais indispensáveis à engenharia não constituem gates de aceitação.

## Infraestrutura existente
- Playwright arranca apenas com `RENTFLOW_E2E=1` e valida o destino Supabase antes de iniciar o servidor.
- Guardas aceitam apenas localhost ou o domínio placeholder `example.supabase.co`; recusam qualquer outro host e protocolos diferentes de HTTP(S).
- Supabase local configurado em `supabase/config.toml`, com projecto isolado `rentflow-e2e`, PostgreSQL 17, Auth e portas dedicadas.
- Fixture por teste com estado separado, UUID determinístico por teste/worker, reset no teardown e simuladores de email, Storage e pagamentos.
- Readiness endpoint protegido por modo development + flag E2E e validação do destino.
- Evidências Playwright: trace, screenshot, vídeo em falha e relatório HTML.
- Workflow manual M7 separado do CI normal; pode iniciar Supabase local sem link remoto.
- CI normal executa apenas npm ci, unit checks, TypeScript, ESLint e build.

## Comandos
- Engenharia: `npm ci`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
- Suite isolada: `npm run test:e2e`.
- Aceitação integrada: GitHub Actions → RentFlow M7 — Integrated Acceptance → Run workflow.
- Para iniciar Supabase local, activar `start_local_supabase=true`. Não executar `supabase link`.

## Limitações
- O workflow inicia Supabase local, mas não aplica migrations. Existem oito definições históricas remotas ausentes no repositório; não inventar ou reconstruir migrations.
- A suite operacional usa API simulada: não prova persistência PostgREST, Auth, Storage ou RLS reais.
- Auth real e isolamento multi-tenant com duas sessões independentes continuam critérios M7 pendentes.
- O CI do commit `f71da2e` falhou exclusivamente no ESLint por nome de callback de fixture Playwright; unit checks e TypeScript passaram, build foi ignorado após a falha. A correcção do callback está incluída nesta intervenção.
- Não declarar a infraestrutura estabilizada antes de CI verde e execução M7 verde.

## Matriz de cobertura
| Domínio | Cenário | Camada | Estado |
|---|---|---|---|
| Auth | login, registo, recuperação e rotas privadas | Auth simulado | E2E simulado |
| Frota/clientes | CRUD e integridade referencial | UI + API simulada | Suite M7 |
| Reservas | criação, sobreposição, confirmação e transições | UI + API simulada | Suite M7 |
| Calendário | consulta de dia ocupado | UI + API simulada | Suite M7 |
| Email/Storage/Pagamentos | adaptadores sem efeitos externos/fundos | simuladores | Contrato E2E |
| Auth real | sessão, logout, recuperação | Supabase Auth | Pendente |
| Multi-tenant | duas sessões, acesso próprio/cruzado e revogação | Auth + PostgREST + RLS | Pendente |
| Schema/RLS | migrations, grants, RPCs e isolamento | Supabase local descartável | Pendente de reconciliação |

Não criar utilizadores fictícios em produção, não recolher credenciais humanas e não chamar serviços financeiros reais nos testes.

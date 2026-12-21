# RentFlow — plataforma E2E centralizada (M7)
**Estado:** infraestrutura base implementada na branch de trabalho; ainda aguarda execução integrada e estabilização comprovada.

## Regra de organização
M7 é o único milestone que executa campanhas de aceitação funcional, integração, regressão, segurança, acessibilidade, desempenho e E2E dos M1–M6. Os M1–M6 concentram-se na construção. Verificações locais indispensáveis à engenharia não constituem gates de aceitação.

## Camadas implementadas
1. Ambiente protegido: Playwright arranca apenas em modo E2E; o script de pré-arranque recusa hosts Supabase remotos que não sejam localhost ou placeholder.
2. Supabase local: `supabase/config.toml` define projecto local `rentflow-e2e`, PostgreSQL 17, Auth e portas dedicadas. O workflow M7 pode iniciar a stack local sem link para qualquer projecto remoto e pára-a no fim.
3. Estado isolado: fixture por teste/página, UUID determinístico por teste e worker, arrays separados, limpeza em teardown e execução paralela limitada a dois workers em CI.
4. Factories e simuladores: viaturas, clientes e reservas; sobreposição temporal, dependências de remoção e transições permitidas; adaptadores simulados de email, Storage e pagamentos sem serviços reais.
5. Readiness: `/api/e2e/health` só responde em desenvolvimento com `RENTFLOW_E2E=1` e recusa hostname remoto.
6. Evidências: traces, screenshots, vídeos em falha e relatório HTML; workflow M7 guarda artefactos por 14 dias.
7. Separação: CI de engenharia faz npm ci, unit checks, TypeScript, ESLint e build. A suite E2E completa fica centralizada no workflow manual M7.

## Comandos
- Engenharia: `npm ci`, `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`.
- E2E isolado: `npm run test:e2e`.
- Aceitação M7: GitHub Actions → RentFlow M7 — Integrated Acceptance → Run workflow.
- Para iniciar serviços Supabase locais, activar `start_local_supabase=true`. Não executar `supabase link`; o workflow não usa credenciais nem destino remoto.

## Limitações explícitas
- O workflow pode iniciar Supabase local, mas ainda não executa migrations. O repositório não contém oito definições históricas presentes no remoto; não inventar/reconstruir essas migrations nem declarar que o schema local está reconciliado.
- A suite E2E operacional usa API simulada e prova comportamento de UI/fluxos, não persistência real PostgREST, Auth, Storage ou RLS.
- O isolamento multi-tenant com duas sessões reais e operações reais de Auth permanecem critérios M7 pendentes.
- O primeiro workflow M7 e o CI do commit desta infraestrutura ainda têm de ser executados; não considerar infraestrutura estabilizada até obter evidência verde.

## Matriz inicial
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

Nenhum utilizador fictício será criado em produção, nenhuma credencial humana será recolhida e nenhum serviço financeiro real será chamado.

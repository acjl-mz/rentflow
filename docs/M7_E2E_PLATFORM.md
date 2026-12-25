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


## Fecho de transferência M4 → M7 (2026-12-25)

A aceitação técnica do domínio M4 permanece concluída a 100%. Os itens abaixo foram separados para evitar que o mesmo trabalho fique simultaneamente pendente em M4 e M7.

### Itens encerrados no âmbito de M4
- [x] Jornada financeira de browser com componentes reais de cobrança e portal do cliente; submissão/rejeição/reenvio/confirmação e distribuição. APIs e Storage simulados; não representa sessão Auth real.
- [x] Matriz de navegação por perfil (owner, manager, finance, operations, viewer e global admin), com cenários desktop e mobile, incluindo abertura/fecho do menu móvel. Evidência do workflow M4 run 51832170543, commit 5dc168fc12039c63bb81010304562b66d0d2c841.
- [x] Testes de regressão e verificações de engenharia M4 no commit aceite, sem merge ou deploy.

### Itens que deixam de bloquear M4, mas continuam abertos em M7
- [ ] Integração do código M4 na linha M7: PR #14 continua aberto e Draft; os testes e menu descritos acima estão na branch `feat/m4-payments-distribution`, não na branch M7. Não considerar a integração concluída antes da integração autorizada e da regressão sobre a linha resultante.
- [ ] Sessões Supabase Auth reais para cada perfil. Os testes M4/M7 existentes simulam Auth ou JWT; não provam login real.
- [ ] Isolamento multi-tenant com duas sessões reais independentes, incluindo tentativas de leitura/escrita cruzadas em endpoints financeiros e revogação.
- [ ] Validação em dispositivos físicos Business App e Customer App.
- [ ] Revisão visual humana pelo responsável. Capturas Playwright comprovam renderização automatizada em viewports definidos, não aprovação visual do utilizador.
- [ ] Reconciliação de schema/RLS no Supabase local. A plataforma M7 ainda documenta migrations históricas ausentes; não reconstruir migrations nem aplicar alterações remotas para forçar o teste.

### Decisão de controlo
Os pontos marcados como encerrados deixam de constar como pendências de M4. Os pontos em aberto são propriedade exclusiva da aceitação transversal M7 e não podem ser declarados concluídos com base em simulação. A M4 continua fechada tecnicamente a 100%; M7 não fica fechado por esta transferência. Não houve merge, deploy, preview, promoção ou migration remota nesta intervenção.

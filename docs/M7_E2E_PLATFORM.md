# RentFlow — plataforma E2E centralizada (M7)
**Estado:** aceitação integrada Web M7 validada em ambiente local efémero; integração na linha de produção, validação operacional em produção e gates humanos continuam pendentes.

**Estado actualizado em 27-12-2026:** suite integrada M7 executada com sucesso no commit `a12d34d0a756a28583607ccaa113bd0b2e0cf3c8`; ver registo de evidências abaixo. Esta actualização prevalece sobre as limitações históricas datadas de 25-12-2026 mais abaixo. Não representa fecho global de M7 nem autorização de produção.

## Evidência integrada actual — 27-12-2026

### Resultado da execução M7
- PR #25: [test(m7): validate SECURITY DEFINER RPC boundaries](https://github.com/acjl-mz/rentflow/pull/25), branch `test/m7-security-definer-rpc-acceptance`, base `feat/m7-super-admin-and-business-web`.
- Commit testado: `a12d34d0a756a28583607ccaa113bd0b2e0cf3c8`.
- Workflow M7 Integrated Acceptance: [run 52172166979](https://github.com/acjl-mz/rentflow/actions/runs/52172166979) — SUCCESS.
- Playwright: **22 testes aprovados, 0 falhas**.
- Testes Node: **125 aprovados, 0 falhas**.
- Migrações M1–M7 aplicadas no Supabase local efémero do CI; não foi usado `supabase link` e não houve alteração do projecto Supabase remoto.
- Build Web concluído; geração das 8 páginas estáticas concluída. ESLint/Next reportou avisos de variáveis não utilizadas, sem erros bloqueantes.
- Artefacto `rentflow-m7-evidence`: ID `18001470410`, SHA-256 `12a2bbc54a61480b3a524120a7c0264cc2c063a456c679a977a30390364e9fc3`.

### Workflows transversais do mesmo commit
Todos os oito workflows terminaram com SUCCESS:
| Área | Run |
|---|---:|
| M7 — Integrated Acceptance | 52172166979 |
| M6 — Micro-management, BI and Commercial | 52172167011 |
| E2E — Tenant Isolation and Navigation | 52172167000 |
| M5 — Accounting Ledger and Settlement | 52172167062 |
| M2 — Domain Validation | 52172167002 |
| Engineering Checks | 52172166992 |
| M3 — Contract Domain Validation | 52172167077 |
| M4 — Payments and Distribution | 52172167064 |

### Cobertura de segurança RPC acrescentada
No cenário de aceitação M7 foram exercitados:
- Criação de despesa pelo proprietário autenticado, com persistência e evento de auditoria.
- Rejeição de criação de despesa num negócio alheio.
- Emissão e revogação de certificado no contrato do próprio negócio.
- Rejeição de emissão e revogação de certificado de outro negócio.
- Rejeição de chamadas anónimas às operações de escrita.
- Verificação independente do registo persistido e do hash do token, sem guardar o token em claro.

As funções SECURITY DEFINER não tiveram permissões removidas indiscriminadamente. Os wrappers públicos do portal que dependem de token, expiração e validação interna mantêm o comportamento necessário; alertas do advisor não foram tratados isoladamente como prova de vulnerabilidade.

### Cobertura real do portal Web
O E2E integrado exercitou a página pública do locatário e a interface autenticada do locador, com Supabase local real:
- Link temporário válido e verificação do seu hash/expiração.
- Leitura do contrato e da inspecção no browser.
- Submissão de comprovativo pela interface Web e confirmação independente de metadados e bytes no Storage.
- Upload de fotografia pela interface Web e confirmação independente no Storage.
- Pedido de revisão pelo locatário e resolução pelo locador autenticado.
- Preservação do registo original e leitura independente do histórico/revisão.
- Testes negativos de acesso e isolamento entre negócios.

### Limites que permanecem
- PR #25 está pronta para revisão, mas continua aberta e sem merge.
- Nenhum deploy, preview ou promoção Vercel foi executado.
- Nenhuma migration, DDL ou escrita foi executada no Supabase remoto; a aceitação foi feita no stack local efémero.
- Smoke test autenticado e revisão visual humana na versão Web de produção continuam pendentes.
- Validação em dispositivos físicos permanece fora desta campanha; a frente mobile continua suspensa por directiva.
- Revisão jurídica/fiscal externa permanece dependência separada.
- M7 global não pode ser declarado fechado apenas por CI verde. A integração autorizada, aceitação final Web e verificações operacionais/produção continuam a ser gates próprios.


## Organização
M7 é o único milestone que executa campanhas de aceitação funcional, integração, regressão, segurança, acessibilidade, desempenho e E2E dos M1–M6. M1–M6 concentram-se na construção. Verificações locais indispensáveis à engenharia não constituem gates de aceitação.

## Nota de leitura do histórico
As secções históricas abaixo preservam decisões e limitações registadas em datas anteriores. Quando contradizem a evidência integrada datada de 27-12-2026 acima, prevalece o registo actualizado: a campanha actual aplicou migrations M1–M7 no Supabase local efémero, executou Auth/PostgREST/Storage reais nesse ambiente e validou isolamento multi-tenant com sessões independentes. Isto não equivale a validação no Supabase de produção, nem autoriza merge, migration remota ou deploy.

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

## Bloqueios de activação da governação financeira — 27-12-2026

- A migração `20261226190000_m7_platform_governance_rules.sql` altera o cálculo de distribuição para exigir uma política global válida para a moeda e o instante de confirmação do pagamento. A migração não cria uma política inicial para MZN.
- Sem uma política MZN válida, o cálculo devolve erro explícito (`No active RentFlow platform distribution policy is configured for this currency`). Antes de activar esta migração em produção, é necessário aprovar comercial e juridicamente a percentagem e o período de vigência, e preparar a configuração inicial. Não inserir valores presumidos nem permitir que o negócio escolha a comissão.
- A auditoria read-only de produção confirma que as RPCs legadas `public.create_rental_distribution_rule` e `public.issue_rental_contract` ainda têm EXECUTE para `authenticated`. As funções públicas de criação/publicação de modelos também estão acessíveis a `authenticated`; as implementações privadas fazem verificação de Super Admin, mas a fronteira antiga só será removida após uma migração aprovada e validada.
- A branch do PR #20 está 81 commits à frente e 1 atrás da linha de produção e contém alterações não relacionadas, incluindo um ficheiro mobile. Não é seguro integrar o PR inteiro nem copiar ficheiros completos sem reconstrução selectiva dos diffs sobre o commit de produção.
- Decisão de segurança: manter a migração remota, merge e deploy bloqueados até haver taxa MZN aprovada, integração Web selectiva baseada na produção, regressão completa e autorização explícita. Não foram feitas escritas no Supabase remoto.

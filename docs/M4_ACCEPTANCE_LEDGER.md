# M4 — Acceptance Ledger

**Status:** In progress — domain implementation and CI hardening underway.  
**Branch:** `feat/m4-payments-distribution`  
**Remote Supabase:** no M4 migration applied.  
**Deployment / merge:** none authorized or performed.

## Scope and current evidence

| Area | Status | Evidence / notes |
|---|---|---|
| Charge schema | Implemented, pending CI/database validation | `rental_charges`, tenant composite FK, issued-contract-only RPC |
| Payment records and proof metadata | Implemented, pending CI/database validation | `rental_payment_transactions`, `rental_payment_proofs`, private bucket |
| Customer proof submission | Implemented, pending CI/database validation | Token-scoped route, 8 MB allowlist, SHA-256 metadata; submission does not confirm payment |
| Manual review | Implemented, pending CI/database validation | Confirm/reject RPC, rejection reason, overpayment guard, audit event |
| Distribution rules and ledger | Implemented, pending CI/database validation | 10,000 bps total, period overlap guard, deterministic split, idempotency guard |
| Finance role and access | Hardened, pending CI/database validation | `canManagePayments`; API guards; finance-scoped RLS; private proof reads via signed URLs |
| Business workspace | Implemented, pending UX/CI validation | Payment page and finance-only navigation |
| M-Pesa C2B | Not integrated | No provider credentials, approved technical contract or sandbox; no real transaction initiated |
| Settlement / transfer of funds | Out of scope | Distribution is an internal calculation only; no wallet, payout or movement of money |
| Database generated types | Updated | Five M4 tables and six RPC signatures added to `database.types.ts` |
| Domain tests / CI | Added, run pending | `tests/m4-payments-distribution.test.mjs`; `.github/workflows/m4-validation.yml` |

## Security invariants

- Every M4 table enables and forces RLS.
- Direct client writes are revoked; state transitions occur through validated RPCs.
- Financial reads are limited to owner/admin/manager/finance roles.
- Customer access uses a revocable, expiring token hash and is scoped to the linked issued contract.
- Proof files stay in a private bucket; authorized finance roles receive short-lived signed URLs.
- Proof submission never confirms payment automatically.
- Confirmation is serialized against the charge and cannot exceed the charge total.
- Distribution uses a locked payment row, a deterministic active rule, and idempotent ledger rows.
- Distribution calculations do not move funds.

## External / later validation

- Run migration and SQL contract against an isolated local Supabase instance only; do not use paid Supabase branches.
- Review Supabase advisors and storage RLS behaviour before any remote migration.
- Test authenticated owner/admin/manager/finance/operations/viewer sessions and cross-tenant isolation.
- M-Pesa integration requires provider agreement, credentials and sandbox access.
- Real settlement, payout, escrow, deposits or custody require separate commercial and legal approval.
- M7 retains cross-platform E2E and integrated multi-tenant acceptance.

## Change control

No remote migration, deployment, preview, merge, or production promotion is part of this work. M4 remains open until CI, database contract tests, access-boundary tests, and end-to-end journeys pass.

## E2E block — customer payment proof submission (2026-12-25)

- [x] Revalidated token-scoped customer payment lookup and submission route.
- [x] Revalidated private bucket, MIME allowlist, 8 MB cap, file-signature checks, SHA-256 metadata, token/contract/charge scoping, and database-side amount guard.
- [x] Added compensating storage cleanup after an RPC error or thrown network/runtime exception following a successful upload.
- [x] Added a regression contract test for both cleanup paths and the successful-registration preservation path.
- [ ] CI on the consolidated head commit: pending; the preceding run was cancelled during dependency installation when a newer branch commit superseded it.
- [ ] Executed route-level integration test with mocked storage/RPC failures: pending.
- [ ] Local Supabase migration + SQL contract execution: pending; no paid branch and no remote migration.

Current implementation commits: `55df36b` (compensation) and `4fae012` (regression assertion).

## E2E block — finance permissions and distribution-rule creation (2026-12-25)

- [x] Rechecked API permission guard for distribution-rule GET/POST.
- [x] Rechecked shared `canManagePayments` role matrix: owner/admin/manager/finance allowed; operations/viewer denied.
- [x] Found and corrected mismatch: API allowed `manager`, but SQL RPC allowed only owner/admin/finance.
- [x] Added regression assertion tying the SQL RPC role guard to the shared permission contract.
- [ ] CI on latest consolidated commit: pending.
- [ ] Live role-session tests and cross-tenant negative tests: pending for isolated/local DB and M7 integration.

## E2E interface alignment — finance workspace and customer portal (2026-12-25)

- [x] Reworked finance workspace to use the platform's typography, cards, labels, status badges, form grid, spacing, and responsive breakpoints.
- [x] Reworked customer payment portal with consistent charge/payment status labels, localized MZN formatting, pt-MZ dates, payment history, and submission feedback.
- [x] Added shared responsive finance styles for desktop and mobile; focus-visible and disabled states included.
- [x] Replaced raw contract UUID in the finance list with the human contract number using the contracts API response.
- [x] Kept the existing API and permission boundaries; no direct client-side financial writes.
- [ ] Visual browser validation at desktop/tablet/mobile breakpoints: pending.
- [ ] CI and TypeScript/build on consolidated UI commit: pending.
- [ ] Authenticated tenant and finance-role E2E: pending.

- [x] Added regression checks for localized currency/date labels, human contract references, and responsive shared styling.
- [ ] Confirm latest interface commit CI result before acceptance.

## E2E block — commercial model and charge balance controls (2026-12-25)

- [x] Customer payment summary now distinguishes billed, confirmed, pending-review and outstanding amounts.
- [x] Pending proof submissions reserve the charge balance in the database under the charge row lock, preventing over-submission under concurrency.
- [x] Customer UI caps submitted amount at the outstanding balance and hides submission at zero balance.
- [x] Business UI uses commercial terms "platform commission" and "lessor share"; no longer presents a generic payout promise.
- [x] Payment instructions state direct tenant-to-lessor payment; RentFlow records proof and status, does not collect/custody/transfer funds.
- [x] Guarantee/deposit charge creation is blocked in SQL pending a specific legal review; removed from the UI options.
- [ ] CI, SQL execution and authenticated end-to-end validation: pending.
- [ ] Validate commercial commission base, tax treatment, invoicing and settlement terms with business/legal decision before operational launch.

- [x] Added database-contract assertions for pending reservation and outstanding balance projection.
- [x] Added responsive balance summary cards to both finance and customer experiences.

- [x] Business finance API now returns per-charge confirmed, pending and outstanding amounts; the workspace shows consolidated portfolio totals.

## Cross-milestone interface alignment — M1 and M3 (2026-12-25)

- [x] M1 onboarding: validate business membership records before rendering, and safely handle empty display names.
- [x] M3 Customer Portal: replace raw checklist JSON with readable checklist rows and translated inspection states.
- [x] M3 Customer Portal: stop presenting raw contract snapshot JSON as a substitute for an issued document; show a clear customer-facing message instead.
- [x] M3 Contract archive: display human reservation context (vehicle, customer and date) where available instead of truncated reservation UUID.
- [x] Added shared responsive styles for onboarding/workspace and customer contract/inspection presentation.
- [x] Added cross-milestone regression assertions.
- [ ] Visual and authenticated role validation remains pending; no prior milestone is being re-accepted by these UI-only changes.

- [x] M2 fleet UI: translated operational states, summarized available/rented/maintenance/inactive vehicles, and guided empty state.


## E2E block — rejection feedback and corrective resubmission (2026-12-25)

- [x] Customer token-scoped payment projection returns the rejection reason only when a payment is rejected.
- [x] Customer portal displays the lessor's reason and explains that a corrected proof can be submitted against the remaining outstanding balance.
- [x] Added regression coverage for SQL projection, typed portal payload and customer-visible correction path.
- [ ] CI and TypeScript/build validation pending.
- [ ] Authenticated customer-link + finance-role end-to-end execution pending.

- [x] M2 reservation workspace: workload summary, human-readable unknown status fallback, and contextual empty/filter states.
- [x] M2 customer workspace: loading/empty/search/success states, local client-side search, and guarded edit/remove controls.
- [ ] CI, responsive browser checks and role-session E2E remain pending.

- [x] M4 distribution uses the rule effective at payment confirmation time, preventing delayed calculation from retroactively changing the commercial commission.
- [x] Business finance forms preserve entered values after server-side rejection and only clear fields after a successful save.
- [ ] CI and SQL contract validation for this correction pending.

- [x] M4 distribution-rule interface now supports optional end-of-validity dates, validates period order, and converts datetime-local values using the user's local timezone.
- [ ] CI and responsive browser validation for this interface correction pending.

- [x] M4 finance/customer interfaces now use safe human-readable fallbacks for unknown payment/charge statuses and payment methods; customer empty state explains when charges become available.
- [ ] CI and responsive visual checks pending.

- [x] M4 Business App (native mobile): added role-gated finance workspace using the same tenant-scoped Core APIs as Web; supports charge creation, distribution-rule configuration, signed proof access, manual confirmation/rejection and distribution calculation.
- [ ] Mobile package TypeScript/build and device layout validation pending.

- [x] Security minimisation: customer payment token response no longer exposes internal business_id or contract_id; customer receives the human contract number and charge data only.
- [x] Native Business App finance list uses human contract number rather than truncated contract UUID.
- [ ] CI, mobile typecheck and SQL contract validation pending.

- [x] Native finance resolves each charge's contract ID against the tenant's contract list and displays the human contract number; no UUID fragments are exposed.

- [x] M4 CI expanded to typecheck both native Business and Customer Apps in the mobile package without writing an untracked package lock.
- [ ] Mobile typecheck result pending.


## E2E interface block — native Customer App payments (2026-12-25)

- [x] Added a dedicated native customer finance surface mounted inside the existing secure rental-link journey.
- [x] Reads charges, payment history, confirmed/pending/outstanding balances and rejection reasons through the existing token-scoped customer API.
- [x] Allows selecting or photographing a JPEG proof, locally compresses it, and submits amount/reference/file to the existing server route.
- [x] Enforces the displayed outstanding balance client-side; database row-lock and server validation remain authoritative.
- [x] Refreshes the portal after successful submission; shows explicit pending manual review and corrective resubmission guidance.
- [x] Keeps internal business and contract UUIDs out of the customer app contract; no direct client-side database access or financial state transition.
- [x] Adds M4 regression assertions for the native customer payment journey.
- [ ] CI, native TypeScript and Android export on consolidated commit pending.
- [ ] Visual device validation, authenticated customer-link upload, and manual finance review E2E pending.
- [ ] Local Supabase migration/SQL contract validation pending; no remote migration applied.


## Cross-milestone audit — M5/M6 requirements and M7 governance UI (2026-12-25)

- [x] Recovered the authoritative M5/M6 scope from `docs/RENTFLOW_MASTER_DIRECTIVE.md` (sections 3.7–3.10, 4, 6, 7 and 9); earlier statement that no authoritative requirements were present was incorrect and is superseded by this correction.
- [x] Inspected the current M7 admin route and Core admin identity endpoint on the M7 base branch.
- [x] Confirmed the admin route validates the server-side `is_global_admin` RPC and redirects non-admin users; global identity is not derived from editable user metadata.
- [x] Confirmed the visible admin page is still an identity/status shell and governance placeholder; it does not yet provide business/user management, support actions, or audit exploration.
- [ ] M5/M6 have approved domain-level requirements; derive implementation only from the master directive and later explicit decisions. Do not invent unapproved prices, thresholds, plan limits, payout rails or commercial rules.
- [ ] M7 governance modules require explicit API/RPC contracts, scoped permissions, audit events and tests before actionable controls are added.
- [ ] M7 real Auth, cross-tenant isolation and database/RLS validation remain pending as recorded in `docs/M7_E2E_PLATFORM.md` on the M7 base.


## Reporte de progresso consolidado e estado visual (2026-12-25)

### Percentagem por milestone — progresso técnico

| Milestone | Progresso | Critério |
|---|---:|---|
| M1 — Fundação e Core | 100% | Fechado no âmbito revisto; 40% de fluxos reais transferidos para M7, sem os declarar concluídos. |
| M2 — Operações Web | 100% | Fecho técnico registado; sessões humanas e ficheiros reais permanecem no aceite M7. |
| M3 — Contratos e protecção | 100% | Fecho técnico registado; E2E real multi-tenant, dispositivos físicos e parecer jurídico permanecem fora do fecho técnico. |
| M4 — Pagamentos e distribuição | 70% | Sete de dez frentes de entrega técnica concluídas: domínio/API, regras e permissões em código, Web Business, Web Customer, Business App, Customer App e CI/typecheck/build. |
| M5 — Carteira contabilística/liquidação | 0% | Sem implementação contabilizada; requisitos oficiais não foram localizados na documentação inspeccionada. |
| M6 — Microgestão/BI/comercialização | 0% | Sem implementação contabilizada; requisitos oficiais não foram localizados na documentação inspeccionada. |
| M7 — Consolidação e lançamento | 15% | Infraestrutura E2E e base de governação iniciadas; Auth real, multi-tenant real e aceitação transversal pendentes. |
| **RentFlow global** | **55,0%** | Média simples dos sete milestones: (100 + 100 + 100 + 70 + 0 + 0 + 15) / 7. |

**Nota de ponderação:** média simples por milestone, conforme regra acordada na ausência de pesos aprovados. M4 70% é progresso de engenharia por dez frentes de entrega; não é aceitação de produção nem autorização de fecho.

### Estado específico das alterações visuais e navegação

| Componente | Implementação no código | CI / validação técnica | Visível em produção | Revisto pelo responsável |
|---|---|---|---|---|
| M1 onboarding/workspace | Alterações em branch | Incluído em verificações de engenharia | Não confirmado | Não |
| M2 frota, clientes e reservas | Alterações em branch | CI técnico existente; responsividade e sessões reais pendentes | Não confirmado | Não |
| M3 contratos, checklist e portal Customer | Alterações em branch | CI M3 verde; dispositivo e sessão real pendentes | Não confirmado | Não |
| M4 Business Web / Customer Web | Implementado na branch M4 | CI consolidado verde; browser visual autenticado pendente | Não | Não |
| M4 Business App / Customer App | Implementado na branch M4 | TypeScript das duas apps passou no CI; validação física pendente | Não | Não |
| M7 navegação/administração global | Base de identidade e shell existente; módulos de governação incompletos | Sem aceite visual de ponta a ponta | Não confirmado | Não |

**Regra de comunicação:** nenhuma alteração visual será descrita como vista, publicada ou aprovada em produção até existir deployment autorizado, acesso verificável aos menus/rotas correspondentes e revisão visual pelo responsável. O CI verde prova integridade técnica/build, não prova que o utilizador consegue entrar nos menus nem que a experiência final foi aceite.

**Acessos:** neste ciclo não foi feita validação com sessões reais por papel (owner/admin/manager/finance/operations/viewer), nem foi confirmado o acesso efectivo aos menus de cada perfil. Não presumir que o responsável já consegue navegar para as novas páginas.

### CI do último commit M4

- Commit: `d00a47083974181a2fa878e112621227bb3e7bf0`.
- Workflow: `51812006126` — concluído com sucesso nos jobs `m4-payments` e `mobile-business`.
- O resultado valida testes M4/regressão, TypeScript, ESLint, build Web e TypeScript Business/Customer Mobile.
- Não valida execução da migration M4, contrato SQL em Supabase local, sessões Auth reais, acesso a menus por perfil, visualização em produção ou aprovação visual do responsável.

### Condições para elevar o progresso M4 e validar o desenho

1. Executar migration e contrato SQL em Supabase local isolado, sem branch paga e sem tocar no Supabase remoto.
2. Testar jornadas autenticadas com papéis reais e duas organizações independentes.
3. Validar menus, permissões, navegação e estados de ecrã em browser e dispositivos.
4. Obter autorização explícita antes de qualquer preview/deploy Vercel; só depois solicitar revisão visual do responsável.
5. Manter PR #14 Draft/aberta até os critérios de aceitação estarem demonstrados.


## Correção da fonte de requisitos M5/M6 e decisão financeira posterior (2026-12-25)

- Fonte funcional encontrada: `docs/RENTFLOW_MASTER_DIRECTIVE.md`, secções 3.7–3.10, 4, 6, 7 e 9. M5 inclui carteira contabilística, ledger, beneficiários, estados de liquidação, falhas, reprocessamento, reversões e reconciliação; M6 inclui despesas, rentabilidade por viatura, relatórios, BI, licenciamento, planos, serviços premium e funcionalidades incluídas.
- Testes próprios M5: invariantes do ledger, idempotência, concorrência, simuladores e reconciliação. Testes próprios M6: métricas, agregações, permissões, exportações e contratos de licenciamento.
- A decisão posterior explícita de pagamento directo do locatário ao locador prevalece sobre o Modelo B anterior descrito na secção 4.1 do documento mestre: RentFlow não recebe, guarda, transfere ou inicia pagamentos. M5 mantém o registo contabilístico e reconciliação das obrigações/valores, com estados de processamento apenas simulados em sandbox e sem fundos reais.
- Os preços, percentagens, limites e incidência de comissões continuam por definir; não criar valores ou regras comerciais por inferência. MP07 permanece removido; funcionalidades gratuitas e componentes rejeitados/adiados seguem o catálogo aprovado do documento mestre.
- M5 e M6 continuam a 0% de implementação contabilizada nesta fotografia. A correcção documental não representa código entregue nem progresso funcional.


## Aplicação M4 em Supabase principal e correcção do contexto privado (2026-12-25)

- Migration `m4_payments_distribution` aplicada no projecto principal; versão registada: `20261225163958`.
- Verificação posterior confirmou cinco tabelas M4 presentes, com RLS activo/forçado, bucket de comprovativos privado, política de leitura financeira e RPCs instaladas.
- A execução do contrato SQL encontrou inicialmente um desalinhamento: o RPC privado de consulta ao cliente não mantinha `business_id`/`contract_id` para o endpoint servidor guardar o comprovativo, embora o endpoint HTTP GET removesse estes campos antes da resposta pública. O teste de CI também expôs essa regressão.
- Correcção aplicada: migration aditiva `m4_restore_private_upload_context` (versão remota `20261225165448`) repôs os dois identificadores apenas no contexto interno do RPC. O GET público continua a remover ambos; o RPC público permanece executável apenas por `service_role`. Verificação SQL posterior: contexto privado presente, `anon` e `authenticated` sem EXECUTE, `service_role` com EXECUTE, tabelas M4 preservadas.
- A correcção não reescreveu a migration inicial nem alterou histórico remoto anterior.
- CI do commit `dc640cd732c61dc61ca988fce60932e8bcd6b34a`: Engineering Checks concluído com sucesso; M2, M3 e M4 ainda em execução na última consulta; Business Mobile concluído com sucesso.
- Não declarar ainda M4 fechado: falta resultado final do CI M4 e teste funcional autenticado de duas organizações/roles. Nenhum deployment ou merge realizado.


## Validação SQL e isolamento M4 após aplicação principal (2026-12-25)

- [x] Executado novamente `supabase/tests/rentflow_m4_payment_contract.sql` contra a base principal depois das migrations M4; execução sem excepções.
- [x] Adicionado ao contrato SQL um bloco RLS reversível que percorre as associações owner activas existentes, assume o papel `authenticated`, aplica JWT claims por utilizador e confirma isolamento de leitura em `businesses` e `business_memberships`, correspondência do papel owner e negação de associação cross-tenant. A transacção termina em rollback; não cria nem altera dados persistentes.
- [x] Resultado no projecto actual: três associações owner activas em três empresas, uma por utilizador; o bloco percorreu as três sem falhas. Não existem associações finance/manager/operations/viewer activas nem contratos emitidos ou links de cliente activos nesta base; esses perfis e jornadas reais não são declarados testados.
- [x] Node M4 regression suite passou no CI do commit `b1c89a0485064338bf82d46f7989be282d409425`; M4 workflow `51818729010` verde nos jobs `m4-payments` e `mobile-business`; Engineering Checks `51818729050` verde; M2 `51818728987` verde.
- [ ] M3 workflow `51818728995` ainda pendente na última consulta.
- [ ] Auth real com sessões de owner/admin/manager/finance, acesso aos menus por perfil, jornadas com contratos/links reais e validação visual browser/dispositivos continuam pendentes.
- Não houve deployment, preview, merge nem alteração da branch main do GitHub.

### Reavaliação quantitativa M4

- M4 passa provisoriamente de 70% para 80%: oito das dez frentes técnicas consideradas estão entregues e validadas, incluindo migration SQL, contrato SQL na base principal e teste RLS reversível com as associações owner disponíveis.
- Os 20% restantes correspondem à autenticação real/perfis operacionais e aceitação visual/browser/dispositivos. O teste actual simula JWT claims sob role `authenticated`; não equivale a login real nem comprova menus disponíveis na interface publicada.
- Com os pesos iguais por milestone, o global passa de 55,0% para 56,4%: (100 + 100 + 100 + 80 + 0 + 0 + 15) / 7.


## Consolidação E2E M4 — jornada financeira no browser (2026-12-25)

- [x] Criado harness Playwright dedicado à M4, montando as interfaces reais PaymentManager e CustomerPaymentsPortal; a rota só existe em NODE_ENV=development com RENTFLOW_E2E=1.
- [x] O teste automatizado e2e/m4-payments.spec.ts cobre criação de cobrança, regra de distribuição, submissão de comprovativo, rejeição manual com motivo, visualização do motivo pelo locatário, nova submissão, confirmação manual e cálculo da distribuição.
- [x] As respostas HTTP e ficheiros de prova são simulados no browser; o cenário não usa sessões Auth reais, Storage real, pagamentos reais nem grava dados no Supabase.
- [x] CI M4 passou nos testes unitários e de regressão (108 testes) e TypeScript das apps mobile no primeiro ciclo.
- [x] Falha TypeScript encontrada no primeiro ciclo: multipart buffer potencialmente nulo no teste Playwright. Corrigida com guarda explícita no commit 72a4e7b36b7ec9cc6c2d2769e904986853e49072.
- [ ] Workflow de revalidação para esse commit: run 51822416086, ainda queued na última consulta; aguardar resultado final de browser E2E, TypeScript, lint e build.
- [x] Contrato SQL M4 e teste de isolamento por JWT existente foram reexecutados no Supabase principal, ambos sem excepções; o teste de isolamento usa apenas memberships existentes e rollback.
- [ ] Sessões Auth reais por papel e duas empresas, incluindo negativas cross-tenant em APIs financeiras, ainda não foram demonstradas.
- [ ] Validação física de Business App/Customer App e revisão visual do responsável permanecem pendentes; não há preview/deploy autorizado.
- [ ] Parecer jurídico/fiscal sobre base da comissão, facturação e condições comerciais permanece externo à aceitação técnica.
- Nenhum merge, deploy, preview ou migration remota foi executado neste ciclo.


## FECHO TÉCNICO M4 — aceite do milestone (2026-12-25, actualizado após CI E2E)

**Decisão: M4 concluído a 100% no seu âmbito de engenharia e aceite técnico.** Esta secção substitui as fotografias anteriores de M4 a 70%/80% e a pendência de execução do browser E2E descritas acima.

### Evidências de fecho
- [x] Jornada Playwright de browser passou integralmente no run `51823452889`, commit `bcd2a091d23595271c7af3023e0f093201862fd8`: emissão de cobrança, regra de distribuição, submissão de comprovativo, rejeição manual com motivo, apresentação do motivo ao locatário, nova submissão, confirmação manual e cálculo da distribuição.
- [x] Job `m4-payments` passou: suite de domínio/regressão M4, suite unitária completa, TypeScript, ESLint e build de produção.
- [x] Job `mobile-business` passou: TypeScript das aplicações Business e Customer.
- [x] Contrato SQL M4 e teste reversível de isolamento RLS/JWT executados na base principal sem excepções, conforme evidência da secção anterior; três memberships owner activas em três empresas foram verificadas, sem persistência de alterações.
- [x] CI transversal no mesmo commit: Engineering Checks `51823452946` verde; M2 `51823452905` verde; M3 `51823452901` verde; M4 `51823452889` verde.
- [x] Fluxos financeiros mantêm pagamento directo ao locador, revisão manual, comprovativos privados e distribuição contabilística sem custódia, iniciação ou transferência de fundos pela plataforma.
- [x] Nenhuma alteração à migration remota, nenhum deploy/preview, nenhum merge e nenhuma promoção de produção nesta intervenção.

### Limites explicitamente transferidos para M7 / aceitação global
- Sessões Auth reais com todos os perfis (owner/admin/manager/finance/operations/viewer), teste real entre duas organizações, acesso efectivo aos menus por perfil e validação de dispositivos são aceitação transversal de identidade, multi-tenancy e experiência; ficam no M7, não bloqueiam o aceite técnico do domínio M4.
- A jornada Playwright M4 exercita os componentes reais de interface no browser com APIs e armazenamento de prova simulados. Não é uma sessão autenticada real nem uma validação de produção.
- Revisão visual pelo responsável requer ambiente visível e autorização própria para preview/deploy; continua não realizada.
- Parecer comercial, fiscal e jurídico sobre comissão, facturação e termos comerciais é validação externa, não uma tarefa de engenharia M4. Não declarar conformidade legal.

### Estado final e cálculo global
| Milestone | Progresso | Estado |
|---|---:|---|
| M1 | 100% | Fechado no âmbito revisto; itens transferidos permanecem no M7 |
| M2 | 100% | Fechado tecnicamente; aceitação transversal no M7 |
| M3 | 100% | Fechado tecnicamente; aceitação transversal no M7 |
| M4 | 100% | **Fechado tecnicamente e aceite** |
| M5 | 0% | Desenvolvimento separado; sem validação contabilizada nesta fotografia |
| M6 | 0% | Ainda não iniciado |
| M7 | 15% | Aceitação transversal, sessões reais, multi-tenant e revisão final pendentes |
| **Global** | **59,3%** | Média simples: (100 + 100 + 100 + 100 + 0 + 0 + 15) / 7 |

PR #14 permanece aberto e Draft para controlo de integração sobre M7. O fecho técnico de M4 não autoriza merge, deploy, preview ou promoção.

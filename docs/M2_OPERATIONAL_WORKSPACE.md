# M2 — Business Web e operações de aluguer

**Branch:** `feat/m7-super-admin-and-business-web`  
**Estado da base de dados:** migrations M2 aplicadas no Supabase remoto e confirmadas no ledger em 21-12-2026.

## Âmbito implementado

- Gestão de frota e clientes com criação, consulta, edição e remoção sujeita a permissões e referências existentes.
- Validação centralizada de entradas, normalização de matrícula/email e tratamento explícito de campos opcionais.
- Reservas com criação, consulta, calendário, transições de estado e edição transaccional apenas enquanto pendentes.
- Edição de reserva através de RPC server-side: valida negócio, viatura disponível, cliente do mesmo negócio, datas, bloqueio concorrente, conflito de disponibilidade e recálculo de diária/dias/total.
- Extensões com pedido pendente, prevenção de pedidos duplicados, aprovação/rejeição por RPC, cálculo no backend e prevenção de sobreposição.
- Arquivo documental por viatura, metadados tenant-scoped, bucket privado, limite 10 MB, PDF/JPEG/PNG, validação de assinatura do ficheiro e URLs assinadas de curta duração.
- Auditoria de reservas com snapshots anterior/posterior e distinção entre criação, alteração operacional e transição de estado.

## Estado remoto confirmado por catálogo read-only

- `vehicle_documents` e `reservation_extensions`: presentes, RLS activo e forçado.
- Bucket `rentflow-vehicle-documents`: privado, 10 MB, MIME PDF/JPEG/PNG.
- Três políticas Storage: SELECT por membro do negócio, INSERT por owner/admin/manager/operations, DELETE por owner/admin.
- Políticas de metadados: SELECT por membro; INSERT por operador; DELETE documental por owner/admin.
- RPCs `update_pending_reservation` e `decide_reservation_extension`: wrappers invoker públicos e implementações privadas definer, com execução autenticada.
- Trigger `reservations_audit` ligado a `private.audit_reservation_change()`; trigger de auditoria também presente em documentos e extensões.
- Índices de suporte às FKs M2 presentes no repositório e migration ledger.

## Validação distribuída do M2

- Testes unitários M2: validadores de frota/clientes, datas, calendário e transições de reservas.
- Testes de contrato SQL M2: RLS/force RLS, grants, políticas Storage, bucket, RPCs, índices e triggers.
- CI M2: testes de domínio, TypeScript, ESLint e build.
- Regressão transaccional remota (com rollback): duplicação de pedido pendente bloqueada; aprovação com sobreposição rejeitada sem alterar reserva/pedido; aprovação sem conflito recalcula dias/valor e regista auditoria da reserva e extensão. Script em supabase/tests/rentflow_m2_extension_regression.sql.
- Testes com sessões humanas independentes, upload/download/remoção de ficheiros reais e isolamento transversal entre negócios permanecem por executar no M7. Os três utilizadores Auth e dois negócios existentes foram confirmados; não foram obtidos tokens de sessão nem executadas chamadas de browser autenticadas.
- Nenhum teste de catálogo altera dados ou schema remoto. Não criar registos de teste no projecto de produção.

## Achado de segurança de privilégios

A inspecção efectiva identificou grants SQL excessivos para `anon` em `vehicles`, `customers` e `reservations`, além de privilégios estruturais desnecessários em `authenticated`. A migration `20261221184643_m2_least_privilege_operational_grants.sql` foi aplicada ao Supabase remoto após autorização expressa. A consulta pós-aplicação confirmou a revogação de todos os privilégios directos de `anon`, a remoção dos privilégios estruturais de `authenticated` e a manutenção dos grants funcionais mínimos.

## Limites conhecidos

- As oito migrations históricas sem ficheiros SQL permanecem reconciliadas por efeitos observáveis, sem reconstrução ou reexecução.
- A regressão de extensões foi executada em transacção com rollback; não deixou dados de teste no projecto remoto.
- Não foi possível executar upload/download/remoção de bytes reais no Storage, porque o ambiente de execução disponível não disponibiliza uma sessão Auth de browser nem um cliente Storage autenticado. Não confundir a confirmação das políticas com teste funcional de ficheiro.
- O contrato SQL M2 ampliado, incluindo grants de `anon` e privilégios estruturais de `authenticated`, foi executado no projecto remoto sem excepções após a migration `20261221184643`.
- Não foi feito merge para `main` nem deploy.


## Fecho técnico do M2 — 21-12-2026

**Estado: FECHADO — 100% do âmbito técnico e validação própria do milestone.**

A reconciliação final confirma que não existem pendências técnicas próprias do M2 que impeçam o fecho:
- CI M2 run [50877704703](https://github.com/acjl-mz/rentflow/actions/runs/50877704703): testes unitários/contrato, TypeScript, ESLint e build de produção concluídos com sucesso.
- CI de engenharia run [50877755922](https://github.com/acjl-mz/rentflow/actions/runs/50877755922): testes focados, TypeScript, ESLint e build de produção concluídos com sucesso.
- Ledger Supabase confirma as migrations M2 20261221170001, 20261221170014, 20261221170135, 20261221170328 e 20261221184643.
- Verificação read-only final confirma RLS e FORCE RLS nas cinco tabelas operacionais, ausência de SELECT directo para anon, grants autenticados mínimos, wrappers RPC invoker, índice único de extensão pendente, três triggers de auditoria e três políticas Storage.
- Regressão transaccional de extensões com ROLLBACK já registada acima.

**Fora do bloqueio de fecho M2:** os dois critérios reais transferidos por decisão 14.12 — fluxos com sessões humanas e upload/download/remoção de ficheiros reais — permanecem pendentes de confirmação administrativa no M7. Não são declarados testados nem aprovados.

Não foi efectuado merge para main, deploy Vercel ou nova mutação de schema de produção nesta intervenção.

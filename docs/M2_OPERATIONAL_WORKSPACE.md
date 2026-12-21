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
- Testes com sessões humanas independentes, upload/download de ficheiros reais e isolamento transversal entre negócios permanecem no M7; não são necessários para concluir as verificações próprias do domínio M2.
- Nenhum teste de catálogo altera dados ou schema remoto. Não criar registos de teste no projecto de produção.

## Achado de segurança de privilégios

A inspecção efectiva identificou grants SQL excessivos para `anon` em `vehicles`, `customers` e `reservations`, além de privilégios estruturais desnecessários em `authenticated`. A migration `20261221170400_m2_least_privilege_operational_grants.sql` e o contrato de segurança foram preparados para revogar estes privilégios e manter apenas as operações requeridas pelas APIs autenticadas. A correcção ainda não está aplicada ao Supabase remoto; depende de autorização explícita para mutação de schema.

## Limites conhecidos

- As oito migrations históricas sem ficheiros SQL permanecem reconciliadas por efeitos observáveis, sem reconstrução ou reexecução.
- O estado remoto não foi alterado nesta intervenção; foram executadas apenas consultas de catálogo e o contrato SQL em transacção com rollback.
- O contrato SQL M2 anterior foi executado no projecto remoto sem excepções. A versão ampliada que cobre grants de `anon` ainda não foi aprovada contra o estado remoto e deverá falhar até à aplicação da migration de correcção.
- Não foi feito merge para `main` nem deploy.

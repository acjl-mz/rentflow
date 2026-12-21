# M2 — documentação de viaturas e extensões de reservas

**Data:** 21 de Dezembro de 2026  
**Branch:** `feat/m7-super-admin-and-business-web`

## Reconcilição histórica

Consultar `docs/SUPABASE_HISTORICAL_RECONCILIATION.md`. As 21 versões remotas foram confirmadas por leitura do catálogo. Oito ficheiros históricos continuam ausentes e não foram reconstruídos. Nenhuma alteração foi aplicada ao Supabase remoto.

## Entregas adicionadas ao código

- Arquivo de documentos por viatura com metadados tenant-scoped, bucket privado, limite de 10 MB, MIME allowlist PDF/JPEG/PNG e URLs assinadas de curta duração.
- Upload sem overwrite; path Storage inclui business ID e vehicle ID; autorização de Storage verifica a relação da viatura com o negócio e a role activa.
- Leitura por membros activos; upload por owner/admin/manager/operations; remoção por owner/admin.
- Extensões de reservas com pedido pendente, decisão por RPC server-side e auditoria.
- Aprovação apenas por owner/admin/manager, apenas em reservas confirmadas; calcula dias e montante no PostgreSQL usando o snapshot diário existente e bloqueia sobreposição com advisory lock.
- API de decisão não permite actualizar directamente valores de reserva nem o estado da extensão.
- Ferramentas integradas na gestão da frota e na agenda de reservas.

## Limites de execução

- A migration nova está apenas na branch; não foi aplicada no Supabase remoto.
- Não foram executados CI, build ou testes E2E nesta sessão de ferramentas; não declarar o código validado.
- A validação funcional, Storage real, RPC real, RLS e isolamento multi-tenant permanecem centralizados no M7.
- Sem merge, sem deploy e sem alterações na branch `main`.

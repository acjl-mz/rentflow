# RentFlow M2 — reconciliação do estado remoto

**Data da inspecção:** 21 de Dezembro de 2026  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`  
**Branch de implementação:** `feat/m7-super-admin-and-business-web`  
**Commit de referência antes desta intervenção:** `db5c75075948b46dbfe47a35b40ae46552e5859a`

## 1. Estado M2 confirmado no PostgreSQL remoto

A inspecção read-only do catálogo confirmou:

| Objecto | Estado remoto antes da intervenção |
|---|---|
| `public.vehicles` | Existe; RLS activo e forçado; políticas de membro/leitura, operador/escrita e owner/admin/manager/remoção |
| `public.customers` | Existe; RLS activo e forçado; políticas equivalentes de negócio |
| `public.reservations` | Existe; RLS activo e forçado; políticas de membro/leitura e operador/actualização |
| `public.vehicle_documents` | Não existe |
| `public.reservation_extensions` | Não existe |
| Bucket privado `rentflow-vehicle-documents` | Não existe |
| Políticas Storage `rentflow_vehicle_documents_*` | Não existem |
| RPC `update_pending_reservation` | Não existe |
| RPC `decide_reservation_extension` | Não existe |
| Trigger `reservations_audit` | Existe, mas chama a implementação antiga e incompleta de `private.audit_reservation_change()` |

As tabelas base já têm os campos utilizados pelas rotas M2. A tabela `vehicles` já possui a chave única composta `(id,business_id)`; por isso, a migration M2 não deve criar um segundo índice equivalente. `reservations` precisa da chave única composta para suportar a FK tenant-safe de extensões.

## 2. Reconciliação das oito migrations históricas sem ficheiro SQL

Os oito registos continuam presentes no histórico remoto. Os conteúdos SQL originais não estão disponíveis no repositório nem são recuperáveis a partir do ledger. Em respeito pela decisão anterior do responsável, não foram inventados, reconstruídos ou reaplicados. A reconciliação abaixo verifica os efeitos actualmente observáveis no catálogo, sem afirmar que reproduz o SQL original.

| Versão | Nome remoto | Efeito actualmente confirmado |
|---|---|---|
| `20261220164037` | `rentflow_core_membership_audit` | Trigger `memberships_audit_change` activo em `business_memberships`, acompanhado por `memberships_set_updated_at` |
| `20261220164055` | `rentflow_core_least_privilege_grants` | `authenticated` tem apenas SELECT ao nível da tabela em `business_memberships`, `businesses`, `profiles` e `audit_events`; não tem grants de escrita ao nível destas tabelas |
| `20261220164108` | `rentflow_core_restrict_client_column_privileges` | `business_memberships` expõe a `authenticated` apenas colunas de leitura; não há grants de escrita por coluna |
| `20261220164128` | `rentflow_core_membership_and_audit_write_lock` | RLS está activo e forçado em `business_memberships` e `audit_events`; as políticas de `authenticated` são apenas de SELECT |
| `20261220164149` | `rentflow_core_least_privilege_profile_access` | Em `profiles`, `authenticated` tem SELECT e UPDATE apenas em `full_name`, `phone` e `avatar_path`; não tem UPDATE em `id` ou `created_at` |
| `20261220164206` | `rentflow_core_business_rpc_insert_privilege` | `businesses` concede apenas SELECT a `authenticated`; criação é exposta por RPC pública invoker que encaminha para `private.create_business` definer |
| `20261220164445` | `rentflow_core_rpc_insert_privilege_reconciliation` | O estado efectivo mantém a ausência de INSERT directo em `businesses` e a execução autenticada da RPC de criação |
| `20261220164526` | `rentflow_core_final_privilege_reconciliation` | Estado final observado mantém grants mínimos, RLS forçado e escrita de memberships/auditoria fora do acesso directo de `authenticated` |

### Limites da evidência

- A presença dos oito registos e os efeitos de catálogo acima foram confirmados directamente no projecto remoto.
- Não é possível provar o conteúdo literal nem a sequência interna das migrations originais.
- A reconciliação é do **estado efectivo**, não uma recuperação das definições históricas.
- O histórico remoto não foi alterado e nenhuma versão histórica foi criada artificialmente.
- A migration `20261221111500_revoke_direct_business_writes.sql` existente na branch não será reaplicada: o remoto já contém a versão `20261221104239_revoke_direct_business_writes`, e o catálogo confirma a ausência de escrita directa autenticada em `businesses`.

## 3. Migrations M2 incrementais preparadas

A partir do estado remoto confirmado, as migrations já existentes na branch cobrem apenas novos objectos e actualizações:

1. `20261221150000_m2_vehicle_documents_and_reservation_extensions.sql`
   - cria metadados documentais e pedidos de extensão;
   - define chaves compostas tenant-safe, RLS e grants mínimos;
   - cria o bucket privado com limite de 10 MB e PDF/JPEG/PNG;
   - cria políticas Storage por negócio, viatura e papel;
   - cria a decisão transaccional de extensão com bloqueio de concorrência e prevenção de sobreposição.
2. `20261221170000_m2_pending_reservation_edit.sql`
   - cria RPC transaccional para editar reservas pendentes;
   - recalcula snapshot da diária, dias facturáveis e total no backend;
   - substitui a função de auditoria para registar dados anteriores e posteriores;
   - volta a ligar o trigger de auditoria à função completa.

Estas migrations não reescrevem nem tentam reparar o histórico antigo. A primeira foi ajustada para não duplicar a chave única composta de `vehicles`.

## 4. Estado da validação

- [x] Estado remoto e ledger consultados em modo read-only.
- [x] Ausência das duas tabelas M2 confirmada.
- [x] Ausência do bucket e das políticas Storage confirmada.
- [x] Função e trigger de auditoria antigos identificados.
- [x] Efeitos efectivos das oito migrations históricas documentados.
- [x] Pré-condições das migrations M2 verificadas contra o catálogo.
- [ ] Aplicação das migrations M2 ao projecto remoto.
- [ ] Verificação pós-aplicação de tabelas, RLS, bucket, políticas e RPCs.
- [ ] Validação funcional integrada com sessões reais e ficheiros reais — centralizada no M7, conforme directiva.

A reconciliação documental não é confundida com validação funcional. Nenhum cenário E2E é declarado concluído neste documento.

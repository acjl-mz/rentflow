# RentFlow — reconciliação histórica do Supabase por catálogo

**Project ref:** `dgkegqtthjvnlnfmkamu`  
**Evidência histórica recolhida:** 21-12-2026; actualização de estado: 25-12-2026  
**Método:** consultas somente de leitura a `supabase_migrations.schema_migrations`, `pg_class`, `information_schema.columns`, `pg_constraint`, `pg_trigger`, `pg_policies`, `information_schema.role_table_grants` e `pg_proc`.

## Resultado da reconciliação

O histórico remoto contém 21 versões, em sequência desde `20261220160054` até `20261221104239`. As oito versões abaixo estão registadas no banco, mas os respectivos ficheiros SQL não existem na branch de trabalho nem foram encontrados na árvore do repositório consultada:

| Versão | Nome registado no banco | Evidência observável no catálogo |
|---|---|---|
| 20261220164037 | rentflow_core_membership_audit | Trigger `memberships_audit_change` em `public.business_memberships`, executando `private.audit_membership_change()`; a função escreve eventos em `public.audit_events`. |
| 20261220164055 | rentflow_core_least_privilege_grants | Estado actual de grants consultável em `information_schema.role_table_grants`; não é possível recuperar o SQL histórico exacto apenas a partir dos grants actuais. |
| 20261220164108 | rentflow_core_restrict_client_column_privileges | O catálogo de privilégios por coluna é a fonte de verdade para o estado actual; não permite inferir o conteúdo original da migration. |
| 20261220164128 | rentflow_core_membership_and_audit_write_lock | `business_memberships` e `audit_events` têm RLS enabled + forced; `pg_policies` mostra apenas a política de leitura em cada uma, sem políticas cliente de escrita. |
| 20261220164149 | rentflow_core_least_privilege_profile_access | `profiles` tem RLS enabled + forced; políticas `profiles_select_self` e `profiles_update_self` restringem acesso ao próprio `auth.uid()`. |
| 20261220164206 | rentflow_core_business_rpc_insert_privilege | `public.create_business(text,text,text)` é wrapper SECURITY INVOKER; `private.create_business(text,text,text)` é SECURITY DEFINER, valida `auth.uid()` e executa a criação/bootstrap. |
| 20261220164445 | rentflow_core_rpc_insert_privilege_reconciliation | Catálogo confirma funções públicas wrapper e funções privadas de implementação; privilégios efectivos devem ser lidos por função, não presumidos a partir do nome da migration. |
| 20261220164526 | rentflow_core_final_privilege_reconciliation | Estado final é representado pelos grants efectivos, RLS/policies e privilégios de execução observados em 21-12-2026; o SQL histórico não pode ser reconstruído com fidelidade a partir do catálogo. |

## Estado estrutural confirmado

- Tabelas operacionais existentes: `public.vehicles`, `public.customers`, `public.reservations`.
- Todas estas tabelas têm RLS activo e forçado.
- `vehicles` tem FK para `businesses`, matrícula única por negócio e constraints para ano, lugares, tarifa, combustível, transmissão e estado.
- `reservations` contém snapshot de tarifa diária, dias facturáveis, total, moeda, notas, criador e timestamps.
- Constraints compostas impedem associar reserva a viatura ou cliente de outro negócio.
- Triggers existentes: auditoria operacional em viaturas/clientes, auditoria de reservas, protecção de transições de estado, timestamps, auditoria de memberships e bootstrap do negócio.
- RPC `private.create_reservation` valida utilizador, role, datas, tarifa, viatura/cliente no negócio, usa advisory lock e rejeita sobreposição temporal.
- `public.create_reservation` é wrapper SECURITY INVOKER.
- `private.is_business_member` e `private.has_business_role` são SECURITY DEFINER, com `search_path=pg_catalog`, e verificam membership activa.
- O Storage não tinha bucket RentFlow identificado no catálogo consultado; não foi criada nem alterada qualquer bucket durante a reconciliação.

## Limites e decisão de reconciliação

1. A presença de uma versão em `schema_migrations` prova que a versão foi registada como aplicada, não fornece o SQL original.
2. O catálogo demonstra o estado actual dos objectos, não o estado intermédio nem a autoria de cada mudança.
3. Não foram criados oito ficheiros históricos artificiais, não foram alteradas versões em `schema_migrations`, nem executadas migrations retroactivas.
4. O estado remoto foi preservado. A branch local continua sem baseline histórico reproduzível; Supabase local/M7 não deve aplicar migrations enquanto esta diferença não for resolvida por recuperação de fontes autênticas ou por um baseline formal, separado e aprovado.
5. Em 25-12-2026 foram aplicadas três migrations incrementais M3 após revisão e autorização expressa: QR, upload Customer e ciclo de estado de ocorrências. As versões históricas listadas nesta reconciliação não foram modificadas.

## Próxima etapa

Manter os oito registos históricos como *remote-only history* documentado. Recuperar os ficheiros originais apenas se existir uma fonte Git verificável. Caso contrário, preparar um baseline de reconstrução explícito e não destrutivo em intervenção própria, sem alterar o histórico remoto.

# RentFlow M1 — Reconciliação de migrations

**Data da verificação:** 20 de Dezembro de 2026  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`  
**Branch inspeccionada:** `feat/m1-auth-core-hardening`

## Inventário confirmado no Supabase remoto

A tabela de histórico do Supabase reporta 14 migrations aplicadas:

| Versão | Nome |
|---|---|
| 20261220160054 | rentflow_core_identity_tenancy_audit |
| 20261220160212 | rentflow_core_rpc_and_privileges |
| 20261220160228 | harden_core_tenant_security |
| 20261220160319 | harden_rentflow_core_foundation |
| 20261220162142 | rentflow_core_audit_triggers |
| 20261220164037 | rentflow_core_membership_audit |
| 20261220164055 | rentflow_core_least_privilege_grants |
| 20261220164108 | rentflow_core_restrict_client_column_privileges |
| 20261220164128 | rentflow_core_membership_and_audit_write_lock |
| 20261220164149 | rentflow_core_least_privilege_profile_access |
| 20261220164206 | rentflow_core_business_rpc_insert_privilege |
| 20261220164445 | rentflow_core_rpc_insert_privilege_reconciliation |
| 20261220164526 | rentflow_core_final_privilege_reconciliation |
| 20261220164552 | rentflow_core_final_security_baseline |

## Ficheiros disponíveis na branch

A pasta `supabase/migrations` contém seis ficheiros:

- `20261220160054_rentflow_core_identity_tenancy_audit.sql`
- `20261220160212_rentflow_core_rpc_and_privileges.sql`
- `20261220160228_harden_core_tenant_security.sql`
- `20261220160319_harden_rentflow_core_foundation.sql`
- `20261220162142_rentflow_core_audit_triggers.sql`
- `20261220164552_rentflow_core_final_security_baseline.sql`

## Divergência identificada

Oito versões aplicadas no remoto não têm ficheiro SQL correspondente nesta branch:

- `20261220164037`
- `20261220164055`
- `20261220164108`
- `20261220164128`
- `20261220164149`
- `20261220164206`
- `20261220164445`
- `20261220164526`

Os nomes e a ordem constam do histórico remoto, mas não são suficientes para reconstruir com segurança o conteúdo SQL exacto de cada migration.

## Tratamento obrigatório

- Não executar novamente migrations já aplicadas.
- Não criar ficheiros SQL fictícios para preencher os oito espaços.
- Não inserir versões artificiais na tabela de histórico.
- Não executar `migration repair` nem alterar o histórico remoto como forma de ocultar a divergência.
- Por decisão expressa do responsável do projecto, não recuperar, reconstruir ou repor as oito migrations históricas.
- A divergência fica registada como limitação documental aceite e não bloqueia o desenvolvimento incremental.
- Qualquer alteração futura à base de dados deve ser entregue como nova migration incremental, baseada no schema remoto actualmente existente, validada em ambiente apropriado e sem reescrever o histórico.

## Estado

**Limitação documental aceite — não bloqueante para o desenvolvimento.** O histórico remoto permanece intacto; as oito definições históricas não serão recuperadas nem reconstruídas. Novas alterações serão exclusivamente incrementais.

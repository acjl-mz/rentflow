# RentFlow M1 — Reconciliação do histórico de migrations

**Data de verificação:** 20 de Dezembro de 2026  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`  
**Branch:** `feat/m1-auth-core-hardening`

## Estado observado

- O histórico remoto do Supabase contém **14 versões**.
- O repositório contém **6 ficheiros SQL** em `supabase/migrations/`.
- Não foi encontrada uma correspondência completa entre todas as versões remotas e os ficheiros versionados.
- Não foram reconstruídos nem inventados os conteúdos das oito migrations ausentes.
- Não foi executada qualquer migration nesta intervenção.

## Histórico remoto confirmado

| Versão | Nome remoto | Ficheiro versionado |
|---|---|---|
| 20261220160054 | rentflow_core_identity_tenancy_audit | Sim |
| 20261220160212 | rentflow_core_rpc_and_privileges | Sim |
| 20261220160228 | harden_core_tenant_security | Sim |
| 20261220160319 | harden_rentflow_core_foundation | Sim |
| 20261220162142 | rentflow_core_audit_triggers | Sim |
| 20261220164037 | rentflow_core_membership_audit | Não |
| 20261220164055 | rentflow_core_least_privilege_grants | Não |
| 20261220164108 | rentflow_core_restrict_client_column_privileges | Não |
| 20261220164128 | rentflow_core_membership_and_audit_write_lock | Não |
| 20261220164149 | rentflow_core_least_privilege_profile_access | Não |
| 20261220164206 | rentflow_core_business_rpc_insert_privilege | Não |
| 20261220164445 | rentflow_core_rpc_insert_privilege_reconciliation | Não |
| 20261220164526 | rentflow_core_final_privilege_reconciliation | Não |
| 20261220164552 | rentflow_core_final_security_baseline | Sim |

## Validação actual do estado remoto

- Projecto Supabase: `ACTIVE_HEALTHY`, PostgreSQL 17.
- Cinco tabelas públicas centrais inspeccionadas: RLS activo e forçado em todas.
- Políticas encontradas: profiles (2), businesses (3), business_memberships (1), business_settings (3), audit_events (1).
- Função `public.create_business`: `SECURITY INVOKER`.
- Funções privilegiadas internas observadas no schema `private`, com `search_path=pg_catalog`.
- Advisor de segurança: sem findings.
- Advisor de performance: cinco avisos informativos de índices sem utilização observada; não foram removidos porque a ausência de utilização num ambiente ainda sem tráfego não prova redundância.

## Próximos passos seguros

1. Recuperar o SQL original das oito migrations ausentes a partir de uma fonte de controlo/autoria verificável, ou produzir um snapshot de baseline novo e explicitamente documentado.
2. Não inserir versões históricas artificiais no histórico remoto.
3. Não executar novamente migrations já aplicadas no projecto remoto.
4. Antes de qualquer baseline/rebase, comparar o schema actual com o conteúdo de cada migration e testar a sequência numa base de dados descartável.
5. Manter a validação multi-tenant funcional adiada até existirem pelo menos duas contas reais registadas, conforme a directiva principal.

Este documento é um registo de reconciliação, não uma migration e não altera o schema remoto.

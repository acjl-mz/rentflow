# RentFlow M2 — reconciliação do estado remoto

**Data da inspecção e reconciliação:** 21 de Dezembro de 2026  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`  
**Branch de implementação:** `feat/m7-super-admin-and-business-web`  
**Branch de implementação:** `feat/m7-super-admin-and-business-web` (HEAD verificado em 21-12-2026)

## 1. Estado M2 confirmado no PostgreSQL remoto

A inspecção read-only do catálogo confirmou:

| Objecto | Estado remoto antes da intervenção |
|---|---|
| `public.vehicles` | Existe; RLS activo e forçado; políticas de membro/leitura, operador/escrita e owner/admin/manager/remoção |
| `public.customers` | Existe; RLS activo e forçado; políticas equivalentes de negócio |
| `public.reservations` | Existe; RLS activo e forçado; políticas de membro/leitura e operador/actualização |
| `public.vehicle_documents` | Criada pelas migrations M2; presente, RLS activo e forçado |
| `public.reservation_extensions` | Criada pelas migrations M2; presente, RLS activo e forçado |
| Bucket privado `rentflow-vehicle-documents` | Criado pelas migrations M2; presente e privado |
| Políticas Storage `rentflow_vehicle_documents_*` | Três políticas presentes e verificadas no catálogo |
| RPC `update_pending_reservation` | Wrapper público e implementação privada presentes |
| RPC `decide_reservation_extension` | Wrapper público e implementação privada presentes |
| Trigger `reservations_audit` | Ligado à função completa, com snapshots anteriores/posteriores e notas |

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

## 3. Migrations M2 incrementais aplicadas

A partir do estado remoto confirmado, as migrations já existentes na branch cobrem apenas novos objectos e actualizações:

1. `20261221170001_m2_vehicle_documents_and_reservation_extensions.sql`
   - cria metadados documentais e pedidos de extensão;
   - define chaves compostas tenant-safe, RLS e grants mínimos;
   - cria o bucket privado com limite de 10 MB e PDF/JPEG/PNG;
   - cria políticas Storage por negócio, viatura e papel;
   - cria a decisão transaccional de extensão com bloqueio de concorrência e prevenção de sobreposição.
2. `20261221170014_m2_pending_reservation_edit.sql`
   - cria RPC transaccional para editar reservas pendentes;
   - recalcula snapshot da diária, dias facturáveis e total no backend;
   - substitui a função de auditoria para registar dados anteriores e posteriores;
   - volta a ligar o trigger de auditoria à função completa.

Estas migrations foram aplicadas com sucesso ao projecto remoto. O Supabase atribuiu as versões `20261221170001` e `20261221170014`; os ficheiros foram alinhados com esses identificadores para evitar divergência em futuras execuções. Não reescrevem nem tentam reparar o histórico antigo. A primeira foi ajustada para não duplicar a chave única composta de `vehicles`.

## 4. Índices de suporte e advisor

A análise de performance após a criação das tabelas identificou oito FKs M2 sem índice de suporte. Foram criados os índices correspondentes na migration `20261221170135_m2_foreign_key_support_indexes.sql`, aplicada com sucesso. Uma nova consulta aos advisors deixou apenas uma FK não indexada fora do âmbito M2 (`private.global_admin_audit.user_id`). Os avisos de índices ainda não utilizados são esperados num projecto recém-criado e não justificam remoção prematura.

A migration `20261221170328_m2_complete_reservation_audit.sql` refina a classificação da auditoria: alterações de estado ficam como `reservation.status_changed`; actualizações de viatura, cliente, período, valores, moeda ou notas ficam como `reservation.updated`. Os snapshots anterior e posterior incluem estes campos e a função mantém o trigger existente.

## 5.1. Achado adicional de least privilege — 21-12-2026

A reconciliação de privilégios efectivos (`has_table_privilege`) detectou que `anon` ainda tinha privilégios directos de tabela em `vehicles`, `customers` e `reservations`, e que `authenticated` conservava privilégios estruturais desnecessários (TRUNCATE, REFERENCES e TRIGGER) nestas tabelas. RLS reduz a exposição de linhas, mas não substitui o princípio de não conceder privilégios SQL desnecessários.

A migration `20261221184643_m2_least_privilege_operational_grants.sql` foi aplicada ao projecto remoto após autorização expressa do responsável. O ledger remoto regista a versão `20261221184643`. A verificação pós-aplicação confirmou ausência de todos os privilégios de tabela de `anon` nos cinco objectos, ausência de TRUNCATE/REFERENCES/TRIGGER para `authenticated` e manutenção dos grants funcionais mínimos. O contrato SQL M2 ampliado foi executado no projecto remoto sem excepções.

## 6. Estado da validação

- [x] Estado remoto e ledger consultados em modo read-only.
- [x] Ausência das duas tabelas M2 confirmada.
- [x] Ausência do bucket e das políticas Storage confirmada.
- [x] Função e trigger de auditoria antigos identificados.
- [x] Efeitos efectivos das oito migrations históricas documentados.
- [x] Pré-condições das migrations M2 verificadas contra o catálogo.
- [x] Aplicação das migrations M2 ao projecto remoto (`20261221170001`, `20261221170014`).
- [x] Verificação pós-aplicação de tabelas, RLS forçado, bucket privado, três políticas Storage, políticas das tabelas, RPCs, grants, índices e triggers de auditoria.
- [x] Execução read-only do contrato SQL M2 remoto, sem excepções, antes da nova verificação de grants.
- [x] Aplicar a migration de least privilege (`20261221184643`) e executar novamente o contrato SQL M2 ampliado sem excepções.
- [x] Criação dos oito índices de suporte às FKs M2 (`20261221170135`).
- [x] Refinamento da auditoria de reservas, distinguindo alterações de estado e actualizações operacionais, com snapshots completos (`20261221170328`).
- [x] Regressão transaccional de extensões executada no Supabase remoto dentro de BEGIN/ROLLBACK: rejeição de pedidos pendentes duplicados, conflito temporal na aprovação, preservação do estado após conflito, aprovação sem conflito, recálculo de 4 dias × 3.200 MZN = 12.800 MZN e auditoria de reserva/extensão.
- [ ] Upload/download/remoção de ficheiros reais e fluxos autenticados de browser com sessões humanas — M7; não executados por falta de acesso a sessões/tokens de browser neste contexto.

A reconciliação documental não é confundida com validação funcional. Nenhum cenário E2E é declarado concluído neste documento.


## 6. Regressão transaccional de extensões

A suite supabase/tests/rentflow_m2_extension_regression.sql foi executada no projecto remoto com dados temporários e ROLLBACK. Confirmou: índice único de um pedido pendente por reserva; rejeição de aprovação quando a extensão colide com outra reserva; nenhuma alteração à reserva nem ao estado do pedido quando há conflito; aprovação sem conflito; recálculo de dias e valor no servidor; auditoria da reserva e da decisão da extensão. O teste não deixou registos persistentes.

## 7. Limite de validação funcional

A verificação incluiu catálogo, configuração, definições de funções e testes transaccionais com rollback. Não foram usados tokens/sessões de browser para testar endpoints autenticados, nem foram enviados bytes reais ao Storage. O projecto tem três utilizadores Auth e dois negócios, mas o conector disponível não expõe sessões de browser nem permite operar o Storage como cliente autenticado. Por isso, não se declara upload/download/remoção real nem E2E com sessões humanas como concluídos.


A aplicação remota das quatro migrations M2 foi confirmada pelo ledger do Supabase: `20261221170001`, `20261221170014`, `20261221170135` e `20261221170328`. A migration de grants `20261221184643` foi aplicada e confirmada no ledger remoto. A validação do domínio M2 é distribuída e inclui testes unitários e contratos de catálogo; a aceitação E2E transversal, com sessões humanas independentes e isolamento entre negócios, permanece no M7.


## 8. Fecho técnico do M2 — 21-12-2026

O M2 fica **FECHADO a 100% no seu âmbito técnico**, com evidência de domínio:
- CI M2 run [50877704703](https://github.com/acjl-mz/rentflow/actions/runs/50877704703) aprovado: testes de domínio/contrato, TypeScript, ESLint e build.
- CI engenharia run [50877755922](https://github.com/acjl-mz/rentflow/actions/runs/50877755922) aprovado: testes focados, TypeScript, ESLint e build.
- Ledger remoto e catálogo read-only confirmam migrations, tabelas, RLS/FORCE RLS, grants, RPCs, índices, triggers e Storage policies.
- A regressão transaccional de extensões com rollback permanece aprovada.

Os dois testes que dependem de sessões humanas e ficheiros reais não são pendências técnicas M2: foram formalmente transferidos para M7 na secção 14.12 e continuam **Pendente de confirmação administrativa**, sem equivalência a aprovação funcional. Não há outra pendência própria M2 identificada após reconciliação dos documentos, critérios, código, CI e catálogo remoto.

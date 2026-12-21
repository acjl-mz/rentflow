# RentFlow — registo da intervenção de reconciliação histórica e M2

**Data:** 21 de Dezembro de 2026  
**Branch:** `feat/m7-super-admin-and-business-web`

## Reconcilição do histórico

- Consultadas as 21 versões de `supabase_migrations.schema_migrations`.
- Consultados directamente catálogos de tabelas, colunas, constraints, triggers, policies, grants e funções.
- As oito migrations históricas em falta no repositório foram identificadas por versão e nome, e associadas apenas à evidência actual observável.
- Não foram inventados conteúdos históricos nem alteradas entradas remotas.
- O relatório detalhado está em `docs/SUPABASE_HISTORICAL_RECONCILIATION.md`.

## M2 — implementação integrada

- Migration incremental para metadados de documentos e pedidos/decisões de extensão.
- Rotas autenticadas tenant-scoped para upload/listagem/remoção de documentos e pedidos/decisões de extensão.
- Bucket privado e policies Storage com associação explícita business → vehicle.
- RPC de decisão bloqueia concorrência por viatura, verifica estado da reserva, recalcula total no servidor e impede conflito temporal.
- UI integrada na tabela de frota e agenda.

## Segurança, validação e execução

- As quatro migrations M2 constam no ledger remoto: `20261221170001`, `20261221170014`, `20261221170135` e `20261221170328`.
- Catálogo remoto confirmou tabelas, RLS forçado, bucket privado, políticas Storage e tenant, RPCs, grants, índices e triggers de auditoria.
- O contrato SQL M2 foi executado em transacção com rollback, sem excepções e sem alterar dados ou schema.
- CI `RentFlow Engineering Checks` aprovado no commit `4994a7cccae5bbbcd9053443847d9d858233b520`: testes focados, TypeScript, ESLint e build de produção.
- Correcções de frota/clientes: PATCH valida o registo combinado, actualiza só campos enviados, preserva omissões e permite limpar campos opcionais; payload vazio rejeitado.
- Criação de reservas: datas com fuso obrigatório e calendário validado, UUIDs verificados e notas validadas antes da RPC.
- Não foi criada branch Supabase paga. Não houve alteração na `main`, merge ou deploy.
- Testes com sessões humanas independentes, ficheiros reais e isolamento transversal permanecem no M7.


## Validação integrada M2 — extensões e Storage (21-12-2026)

- Confirmada a existência de três utilizadores Auth e dois negócios no projecto remoto; não foram criados utilizadores artificiais.
- Executada supabase/tests/rentflow_m2_extension_regression.sql no Supabase remoto com BEGIN/ROLLBACK.
- A regressão passou: duplicado pendente rejeitado pelo índice único; extensão conflituosa rejeitada; reserva e pedido mantidos inalterados após conflito; extensão válida aprovada; cálculo do total actualizado de 6.400 para 12.800 MZN (4 dias × 3.200 MZN); auditoria de reserva e extensão confirmada.
- A primeira versão exploratória do teste revelou que o evento de auditoria de extensão usa entity_type='reservation_extensions' e action='reservation_extensions.update'; a asserção foi corrigida para o contrato efectivo e a suite completa passou.
- Storage permanece estruturalmente confirmado (bucket privado, limite/MIME e três políticas). Não foi possível executar upload/download/remoção real porque não existe sessão/token Auth de browser exposto neste ambiente de execução. Nenhum ficheiro real foi enviado nem removido.
- A suite Playwright actualmente existente usa fixtures HTTP simuladas; não foi contada como evidência de integração real.

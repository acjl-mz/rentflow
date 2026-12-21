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

## Segurança e execução

- Não foi executada qualquer DDL no projecto Supabase remoto.
- Não foi criada branch Supabase paga.
- Não houve alteração na `main`, merge ou deploy.
- CI/build não executados; M7 permanece responsável pela validação integrada.

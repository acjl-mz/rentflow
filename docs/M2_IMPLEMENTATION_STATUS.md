# RentFlow — M2 Implementation Status

**Milestone:** M2 — Business Web e gestão operacional  
**Branch:** `feat/m2-business-web-operations`  
**Base:** `3a0e1e02a216ebdbaeee2456b9f09ae996a933e1`  
**Último commit verificado:** `af507cd3688b453be4a616e75421c5bab3adc4fc`

## Âmbito M2

- Dashboard operacional alimentado por dados do negócio activo.
- Gestão de frota, edição e estados operacionais.
- Arquivo privado de documentos de viaturas.
- Gestão e edição de clientes.
- Reservas, estados e prevenção de sobreposição.
- Disponibilidade e extensões.
- Histórico/auditoria operacional.
- Testes de isolamento por negócio.

Os 40% transferidos do M1 pertencem integralmente ao M7. Não entram no cálculo do M2.

## Ledger único de execução

| ID | Entrega | Estado | Evidência actual | Próxima acção |
|---|---|---|---|---|
| M2-01 | Modelo incremental de frota, documentos, clientes, reservas e extensões | Implementado na branch; remoto não aplicado | `20261220205000_rentflow_m2_operations_foundation.sql`; FKs compostas tenant-aware, RLS/force RLS e políticas por papel | Revisão SQL e validação em ambiente isolado |
| M2-02 | API de frota, clientes e reservas | Implementação inicial | GET/POST em `app/api/operations/*`; validação e filtro por negócio activo | Testes de integração e validação de regras de negócio |
| M2-03 | Edição e estados de viaturas/clientes/reservas | Implementação inicial | PATCH por entidade; controlos UI para viaturas, clientes e estado de reservas | Melhorar edição UX, regras de transição e validação |
| M2-04 | Arquivo documental de viaturas | Implementação inicial | API upload/list/delete, bucket privado e signed URLs; limite 10 MB e MIME allowlist; migration `20261220213000...` | Testar Storage real após aprovação/aplicação da migration |
| M2-05 | Interface operacional | Implementação inicial | Workspace com frota, clientes, reservas, painel de detalhe e documentos | Melhorar formulários, estados, acessibilidade e responsividade |
| M2-06 | Histórico/auditoria | Implementação inicial | Trigger genérico de auditoria e API filtrada pelo negócio activo | Validar registos INSERT/UPDATE/DELETE e UI |
| M2-07 | Disponibilidade e extensões | Por iniciar | Trigger de conflito de período previsto na migration; sem fluxo de extensão | Implementar calendário, disponibilidade e extensão |
| M2-08 | Dashboard operacional | Parcial | Contadores e reservas recentes baseados nas APIs | Validar métricas, filtros e dados reais |
| M2-09 | Isolamento por negócio | Cobertura estática inicial | `tests/m2-tenant-isolation.test.mjs` verifica contexto, filtros, RLS, Storage e histórico | Acrescentar testes com sessões reais independentes; dependem de contas e schema M2 em ambiente de teste |
| M2-10 | CI e critérios de fecho | Em validação | CI M2 run `50679705922` em execução no último registo; run anterior `50678949244` passou antes das últimas alterações | Confirmar resultado do CI mais recente e corrigir falhas |

## Limitações e segurança

- Nenhuma migration M2 foi aplicada à base de dados remota; tabelas operacionais ainda não existem no Supabase remoto.
- Não foram criados dados operacionais fictícios.
- Testes multi-tenant com sessões reais independentes ainda não foram executados. A cobertura actual é estática e não prova isolamento runtime.
- Bucket documental definido como privado; os acessos são por membership e papel do negócio.
- Não alterar `main`, não publicar M2 e não aplicar migrations remotas sem autorização expressa.
- Preservar Supabase Free e as exclusões de password policy já acordadas.

## Estado percentual

**M2: 20%** — implementação inicial da estrutura, APIs, UI, arquivo documental e auditoria. Não significa aceite funcional nem validação remota.

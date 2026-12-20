# RentFlow — M2 Implementation Status

**Milestone:** M2 — Business Web e gestão operacional  
**Branch:** `feat/m2-business-web-operations`  
**Commit validado pelo CI:** `6880e9e5759f67312b200b8e43105aee07db3de9`  
**CI:** run `50681832957` — sucesso (npm ci, testes unitários, TypeScript, ESLint e build).

## Âmbito M2

- Dashboard operacional alimentado por dados do negócio activo.
- Gestão de frota, edição e estados operacionais.
- Arquivo privado de documentos de viaturas.
- Gestão e edição de clientes.
- Reservas, estados e prevenção de sobreposição.
- Disponibilidade e extensões.
- Histórico/auditoria operacional.
- Testes de isolamento por negócio.

Os 40% transferidos do M1 pertencem integralmente ao M7 e não são contabilizados no M2.

## Ledger único de execução

| ID | Entrega | Estado | Evidência actual | Próxima acção |
|---|---|---|---|---|
| M2-01 | Modelo incremental de frota, documentos, clientes, reservas e extensões | Implementado na branch; remoto não aplicado | Migration `20261220205000_rentflow_m2_operations_foundation.sql`; FKs compostas, RLS/force RLS e políticas por papel | Rever e aplicar apenas em ambiente de teste autorizado |
| M2-02 | API de frota, clientes e reservas | Implementação inicial; CI verde | GET/POST/PATCH, contexto autenticado e filtros pelo negócio activo | Testes de integração com sessão real e regras de domínio |
| M2-03 | Edição e estados de viaturas/clientes/reservas | Implementação inicial; CI verde | PATCH por entidade e controlos na interface | Melhorar edição UX e validar transições e datas |
| M2-04 | Arquivo documental de viaturas | Implementação inicial; CI verde | Upload/listagem/remoção, bucket privado, signed URLs, 10 MB e MIME allowlist | Validar Storage real após migration em ambiente de teste |
| M2-05 | Interface operacional | Parcial; build verde | Workspace de frota, clientes, reservas, detalhe de viatura e documentos | Revisão visual, responsividade e fluxos completos |
| M2-06 | Histórico/auditoria | Implementação inicial; CI verde | Triggers de auditoria e API de histórico filtrada pelo negócio activo | Validar eventos reais de INSERT/UPDATE/DELETE |
| M2-07 | Disponibilidade e extensões | Parcial / pendente | Restrição de sobreposição de reservas na migration; tabela de extensões criada no SQL | Implementar fluxo de pedido, decisão e extensão de reserva; validar calendário |
| M2-08 | Dashboard operacional | Parcial | Indicadores e reservas recentes via APIs | Validar métricas e filtros com dados reais |
| M2-09 | Isolamento por negócio | Cobertura estática; runtime pendente | `tests/m2-tenant-isolation.test.mjs`; filtros de tenant, contexto e políticas RLS/Storage verificados por testes de código | Testes com duas sessões reais independentes em ambiente de teste |
| M2-10 | CI e critérios de fecho | CI aprovado; aceitação funcional pendente | Run `50681832957`, commit `6880e9e`: npm ci, unit tests, TypeScript, ESLint e build passaram | Acrescentar testes de integração e validar ambiente |

## Limitações e segurança

- A migration M2 não foi aplicada ao Supabase remoto. Consulta read-only confirmou que as cinco tabelas operacionais ainda não existem.
- Não foram criados dados operacionais fictícios.
- Testes multi-tenant com sessões reais independentes ainda não foram executados; a cobertura actual não prova isolamento runtime.
- O bucket documental está definido como privado; os acessos são por membership e papel do negócio.
- Não alterar `main`, não publicar M2 e não aplicar migrations remotas sem autorização expressa.
- Produção continua na versão M1; não foi feito deploy M2.
- Preservar Supabase Free e as exclusões de password policy já acordadas.

## Estado percentual

**M2: 25%** — base, APIs, UI inicial, arquivo documental e auditoria implementados na branch e CI verde. Ainda não significa validação funcional integrada nem aceite do milestone.

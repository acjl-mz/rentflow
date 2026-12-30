# RentFlow M6 — Acceptance ledger

**Estado:** 33% nesta fotografia de aceitação do domínio.  
**Branch de referência:** `main`  
**HEAD validado:** `e80294c22323530bce4c1184b3a54af25680a142`  
**Workflow M6 pós-merge:** [run 52751947787](https://github.com/acjl-mz/rentflow/actions/runs/52751947787) — SUCCESS

## Âmbito implementado e validado

- Registo e consulta de despesas gerais ou associadas a viaturas.
- Categorias de despesas, valores, datas, referências e resumo por categoria.
- Validação de vínculo da viatura ao mesmo negócio, com chave estrangeira composta.
- API tenant-scoped e permissões financeiras por papel.
- Migration aditiva com RLS/FORCE RLS e controlo de escrita através de RPC protegida.
- Relatório inicial de rentabilidade operacional por viatura e período, considerando receitas de aluguer concluídas menos despesas registadas.
- Navegação condicionada por permissões.

## Matriz de validação no HEAD integrado

| Requisito | Estado | Evidência |
|---|---|---|
| Migration M6 aplicada em Supabase local isolado | Aprovado | Run 52751947787, step “Apply repository migrations locally” |
| Contrato SQL de segurança/RLS | Aprovado | Step “Validate M6 database security contract” |
| Permissões de despesas e navegação | Aprovado | Step “M6 permission and navigation contracts” |
| Suite unitária completa | Aprovado | Step “Full unit suite” |
| TypeScript | Aprovado | Step “TypeScript” |
| ESLint | Aprovado | Step “ESLint” |
| Build de produção | Aprovado | Step “Production build” |
| E2E de fluxo de despesas com dados persistidos | Não demonstrado neste workflow | Não contabilizado como aceite independente |

## Critérios ainda não entregues

1. BI alargado: tendências, comparações entre períodos e indicadores executivos.
2. Relatórios adicionais e exportações com controlo de permissões e consistência dos dados.
3. Licenciamento, planos e serviços premium.
4. Catálogo de funcionalidades gratuitas e limites comerciais formalmente aprovados.

Não foram inventados preços, percentagens, planos, limites ou condições comerciais. A implementação destes elementos depende das decisões de produto aplicáveis. O valor de 33% resulta da conclusão de dois dos seis grupos de entrega definidos para esta fotografia: despesas e relatório inicial de rentabilidade.

## Limitações de interpretação

- O relatório actual apresenta resultado operacional parcial, não lucro líquido, demonstração bancária reconciliada ou contabilidade fiscal.
- CI verde valida o contrato e a implementação incluída, mas não substitui validação com sessões humanas reais nem revisão visual humana.
- A migration M6 foi aplicada apenas no Supabase local isolado pelo workflow. Não foi aplicada ao Supabase remoto.
- Nenhum deploy Vercel foi executado.

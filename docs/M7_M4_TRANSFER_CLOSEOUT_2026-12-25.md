# RentFlow — encerramento dos itens M4 transferidos para M7
**Data:** 2026-12-25

## Decisão
O fecho é por âmbito. Os itens com evidência técnica suficiente foram retirados da lista de pendências M4. Os critérios que exigem identidade real, isolamento multi-tenant, dispositivos físicos ou aprovação humana permanecem abertos exclusivamente em M7.

## Encerrados
| Item | Evidência | Estado |
|---|---|---|
| Jornada financeira M4 no browser | Componentes reais; API/Storage simulados; aprovação/rejeição/reenvio/confirmação | Encerrado em M4 |
| Matriz de menus | Owner, manager, finance, operations, viewer e global admin | Encerrado em M4 |
| Responsividade automatizada | Desktop 1440 px e mobile 390 px; toggle e links | Encerrado em M4 |
| Regressão e checks M4 | Workflows de engenharia e domínio | Encerrado em M4 |

Evidência de navegação: https://github.com/acjl-mz/rentflow/actions/runs/51832170543 (commit 5dc168fc12039c63bb81010304562b66d0d2c841).

## Permanecem em M7
1. Integração do código M4 na branch M7. PR #14 permanece aberto e Draft; os commits M4 ainda não estão integrados na linha M7.
2. Sessões Supabase Auth reais para os seis perfis.
3. Teste de duas sessões reais em organizações distintas, com tentativas cross-tenant nas APIs financeiras e revogação.
4. Validação em dispositivos físicos Business App e Customer App.
5. Revisão visual humana pelo responsável.
6. Reconciliação do schema/RLS no Supabase local. Migrations históricas ausentes não devem ser inventadas; não aplicar migrations remotas sem autorização.

## Controlo
M4 mantém 100% de fecho técnico. Os pontos encerrados deixam de ser contados como pendências M4. M7 continua aberto até evidência real dos critérios acima. Nenhum merge, deploy, preview, promoção ou migration remota foi executado nesta intervenção.

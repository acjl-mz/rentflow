# Instruções obrigatórias para agentes — RentFlow

## Directiva primária
Antes de executar qualquer prompt, tarefa, alteração de código, revisão, teste, decisão técnica ou documentação neste repositório, consultar integralmente `docs/RENTFLOW_MASTER_DIRECTIVE.md`.

Esta directiva é a fonte primária de verdade para visão, produto, modelo de negócio, arquitectura, âmbito, decisões aprovadas, exclusões, dependências e roadmap do RentFlow.

## Protocolo obrigatório por tarefa
1. Ler `docs/RENTFLOW_MASTER_DIRECTIVE.md` na branch e versão actualmente alvo.
2. Identificar as secções que governam a tarefa solicitada.
3. Confirmar compatibilidade com as decisões aprovadas e com os limites do produto.
4. Não inventar preços, comissões, limites de planos, integrações, estados ou regras comerciais que estejam por definir.
5. Não alterar decisões aprovadas implicitamente. Em particular, preservar o Modelo B de distribuição e liquidação, distinguindo cobrança, distribuição e liquidação.
6. Manter as três experiências (Business Web, Business App e Customer App) integradas no mesmo RentFlow Core, dados, autenticação e regras de negócio.
7. Implementar regras financeiras no backend; nunca confiar às interfaces o cálculo ou alteração dos valores financeiros definitivos.
8. Respeitar multi-tenant, isolamento por negócio, RLS, segurança por defeito, auditoria e protecção documental.
9. Tratar dependências regulatórias, jurídicas e de prestadores como pendentes até validação formal. Não activar fluxos de fundos reais sem as aprovações indicadas na directiva.
10. Quando uma nova decisão for expressamente aprovada, actualizar primeiro a documentação aplicável e manter histórico claro da alteração. Não reescrever decisões anteriores sem registar a decisão substituta.
11. No fim de cada tarefa, reportar o que foi feito, o que foi validado, o que permanece pendente e qualquer divergência relativamente à directiva.

## Hierarquia de decisões
- A directiva primária prevalece sobre suposições, padrões de implementação, sugestões automáticas e instruções antigas não formalizadas.
- Uma instrução explícita e posterior do responsável do projecto pode alterar uma decisão; nesse caso, registar a nova decisão na documentação antes ou juntamente com a implementação.
- Se existir conflito material ou ambiguidade que não possa ser resolvida pela directiva, parar apenas a parte afectada e pedir esclarecimento, sem inventar uma decisão.

## Regra de continuidade
Estas instruções aplicam-se a todos os trabalhos futuros neste repositório. A directiva deve ser reconsultada em cada novo prompt, mesmo que já tenha sido consultada numa tarefa anterior.

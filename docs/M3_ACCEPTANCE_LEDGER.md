# RentFlow — ledger de aceitação M3

**Reconciliação:** 25-12-2026  
**Branch:** `feat/m3-business-app-core-api`  
**PR:** [#5 — Draft, aberta, sem merge](https://github.com/acjl-mz/rentflow/pull/5)  
**HEAD verificado:** `c055200a975d6aec08926dd0b563e569bb3c127e`

## Estado consolidado

**M3: 60% (não recalculado nesta reconciliação).** O fecho funcional ainda não foi declarado: a revisão de segurança QR foi reforçada com testes de regressão no commit `5fafa70`, e o workflow M3 foi ajustado para também disparar em push nesta branch. No HEAD actual, os três workflows estão em execução. Código, migração QR rate-limit e controlo de grants foram consolidados no ambiente remoto. O contrato SQL M3 voltou a executar sem excepções após a correcção de privilégio. O percentual só será revisto quando a validação funcional própria das jornadas e restantes critérios de aceitação forem concluídos.

| Critério | Estado | Evidência / pendência |
|---|---|---|
| Contratos, modelos, versões e emissão | Implementado; CI verde | Core API e testes de domínio |
| Core API SSR/Bearer, membership e permissões | Implementado; CI verde | Contexto de negócio validado no servidor |
| Business App | Integrada; CI/export Android verde | Frota, clientes, reservas, extensões, contratos e operações |
| Customer App/portal | Integrada; CI/export Android verde | Link temporário, contrato, evidências e revisão |
| Entrega/devolução e revisão 48h | Implementado; SQL contract verde | Locador regista; locatário pode pedir revisão; original e histórico preservados |
| Protecção contratual e ocorrências | Implementado; SQL contract verde | RPCs e grants verificados |
| QR: emissão, revogação e verificação | Implementado; revisão de autorização documentada; teste adicional em validação CI | RPCs SECURITY DEFINER exigem utilizador autenticado e papel owner/admin/manager; wrappers públicos não executáveis por anon; rota verifica permissão e negócio. Teste reforçado em `tests/m3-qr-verification.test.mjs`, commit `5fafa70`; execução CI do HEAD `c055200` em curso. |
| Contrato SQL M3 | Aprovado na última execução | `supabase/tests/rentflow_m3_database_contract.sql`, resultado sem excepções |
| Reprodutibilidade local das migrations Core históricas | Pendente documental/estrutural | Oito versões remotas sem ficheiros-fonte verificáveis; não fabricar histórico nem executar reset |
| Parecer jurídico formal | Pendente externo | Profissional habilitado em Moçambique deve validar modelos e operação |
| Sessões reais, dispositivos e E2E transversal | Reservado ao M7 | Não bloqueia a validação própria do domínio M3 |

## Supabase — estado remoto confirmado

Project ref: `dgkegqtthjvnlnfmkamu`.

Migrations base M3 já existentes:
- `20261225060201` — QR verification base (`20261223120000_m3_contract_qr_verification`).
- `20261225060220` — Customer evidence upload (`20261224100000_m3_customer_evidence_upload`).
- `20261225060241` — incident resolution workflow (`20261224120000_m3_incident_resolution_workflow`).

Incremento aplicado nesta reconciliação:
- `m3_qr_verification_rate_limit` — tabela privada de contadores e RPC `verify_rental_contract_certificate_rate_limited(text,text)`.
- A primeira tentativa revelou incompatibilidade SQL na expressão `pg_catalog.extract`; a versão corrigida foi aplicada.
- O postflight confirmou a tabela e a função.
- A primeira execução do contrato SQL revelou que a função limitada ainda era executável por `anon`; o grant foi corrigido. Estado final: `anon` não executa a função limitada; `service_role` executa.
- O contrato SQL M3 completo foi novamente executado e terminou sem excepções.

**Nota de segurança:** a verificação pública é mediada pela rota/API do servidor; a função SQL limitada é privada à camada `service_role`. Não conceder execução directa a `anon`.

As oito migrations Core remotas sem fonte continuam intactas. Não executar `supabase db reset`, não inventar ficheiros históricos e não alterar `schema_migrations`.

## CI — HEAD actual: c055200

| Workflow | Run | Resultado |
|---|---:|---|
| Engineering Checks | 51755414465 | SUCCESS |
| M2 Domain Validation | 51755414460 | SUCCESS |
| M3 Contract Domain Validation | 51755414470 | SUCCESS |

A validação M3 inclui testes de domínio, TypeScript, ESLint, build Web e exports Android Business/Customer. Runs confirmados no commit `2989007e`: Engineering Checks `51757581583`, M2 Domain Validation `51757581651`, M3 Contract Domain Validation `51757581574` — SUCCESS. O commit `5fafa70` acrescenta testes de autorização QR e membership; o commit `c055200` corrige o gatilho de push do workflow M3. Runs actuais: M3 `51760391694` (in progress), Engineering `51760396893` (pending), M2 `51760396819` (pending). CI não substitui sessões reais, testes físicos nem aceitação transversal M7.

## Regras de aceitação preservadas

- O locador regista os relatórios de entrega/devolução e evidências; o locatário é notificado.
- O locatário não tem de co-confirmar por defeito; pode pedir revisão/contestar.
- O prazo operacional de 48 horas começa no timestamp do pedido de revisão. Não é prazo de caducidade legal nem bloqueia reclamações posteriores.
- O relatório original e evidências não são sobrescritos; a decisão é uma revisão separada. Expiração nunca equivale a aceitação automática.
- QR confirma apenas a existência/estado do registo RentFlow; não comprova propriedade, registo automóvel, seguro, licenciamento ou ausência de ónus.
- O módulo regista cauções/garantias, mas não recebe, movimenta, retém ou devolve fundos.
- Emissão, envio, visualização ou abertura de link não são, por si, assinatura ou aceitação juridicamente validada.
- Parecer jurídico formal continua pendente.

## Percentuais de referência do projecto

| Milestone | Fecho |
|---|---:|
| M1 | 100% |
| M2 | 100% |
| M3 | 60% |
| M4 | 0% |
| M5 | 0% |
| M6 | 0% |
| M7 | 15% |
| **Global (média simples)** | **39,3%** |

## Controlo de alterações

- Trabalho exclusivamente na branch/PR; PR #5 permanece Draft e aberta.
- PR #6 GPS continua independente.
- Nenhum merge, deploy, preview, build de deploy Vercel ou promoção para produção foi iniciado.
- Alterações Supabase limitadas às migrations incrementais explicitadas; sem reset ou reescrita de histórico.
- M7 mantém integração transversal, sessões reais multi-tenant, regressão global, testes físicos e aceitação final.

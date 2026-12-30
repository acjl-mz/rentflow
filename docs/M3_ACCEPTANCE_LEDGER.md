# RentFlow — ledger de aceitação M3

**Fecho técnico:** 25-12-2026  
**Branch:** `feat/m3-business-app-core-api`  
**PR:** [#5 — Draft, aberta, sem merge](https://github.com/acjl-mz/rentflow/pull/5)  
**HEAD verificado:** `64f47615ccc1ebc43240cb924c59f8136f4cf9f6`

## Estado consolidado

**M3: 100% — fecho técnico do domínio concluído.** No HEAD `64f47615ccc1ebc43240cb924c59f8136f4cf9f6`, os testes M3, TypeScript Web/Mobile, ESLint, build Web e validações dos bundles Android Business/Customer passaram. Engineering Checks e M2 Domain Validation também passaram. O contrato SQL M3 remoto foi executado sem excepções após correcção de grants. As jornadas de domínio estão cobertas pelos testes M3 e pela validação SQL. O aceite de sessões reais multi-tenant, dispositivos físicos e E2E transversal permanece expressamente no M7; parecer jurídico formal permanece dependência externa e não constitui aprovação legal deste produto.

| Critério | Estado | Evidência / pendência |
|---|---|---|
| Contratos, modelos, versões e emissão | Implementado; CI verde | Core API e testes de domínio |
| Core API SSR/Bearer, membership e permissões | Implementado; CI verde | Contexto de negócio validado no servidor |
| Business App | Integrada; CI/export Android verde | Frota, clientes, reservas, extensões, contratos e operações |
| Customer App/portal | Integrada; CI/export Android verde | Link temporário, contrato, evidências e revisão |
| Entrega/devolução e revisão 48h | Implementado; SQL contract verde | Locador regista; locatário pode pedir revisão; original e histórico preservados |
| Protecção contratual e ocorrências | Implementado; SQL contract verde | RPCs e grants verificados |
| QR: emissão, revogação e verificação | Aprovado nos testes de domínio e CI | RPCs SECURITY DEFINER exigem utilizador autenticado e papel owner/admin/manager; wrappers públicos não executáveis por anon; rota verifica permissão e negócio. Testes reforçados em `tests/m3-qr-verification.test.mjs`; CI M3 verde no HEAD `64f4761`. |
| Contrato SQL M3 | Aprovado na última execução | `supabase/tests/rentflow_m3_database_contract.sql`, resultado sem excepções |
| Reprodutibilidade local das migrations Core históricas | Limitação histórica registada; não bloqueia M3 | Oito versões remotas sem ficheiros-fonte verificáveis; preservar histórico remoto, sem fabricar migrations nem executar reset. Rastreio em `docs/SUPABASE_HISTORICAL_RECONCILIATION.md`. |
| Parecer jurídico formal | Dependência externa; fora do aceite técnico | Profissional habilitado em Moçambique deve validar modelos e operação antes de utilização comercial. Minuta v0.1 não está juridicamente aprovada. |
| Sessões reais, dispositivos e E2E transversal | Reservado ao M7 | Não bloqueia o fecho técnico M3; M7 mantém aceitação integrada e operacional. |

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

## CI — HEAD aceite: 64f4761

| Workflow | Run | Resultado |
|---|---:|---|
| Engineering Checks | 51763651584 | SUCCESS |
| M2 Domain Validation | 51763651490 | SUCCESS |
| M3 Contract Domain Validation (PR) | 51763651505 | SUCCESS |
| M3 Contract Domain Validation (push) | 51763646815 | Em execução duplicada; run PR equivalente SUCCESS |

No run M3 aprovado (`51763651505`), terminaram com sucesso: testes M3 de contratos/templates/API, TypeScript, ESLint, build Web, instalação das dependências móveis, TypeScript Mobile, validação do bundle Android Business e validação do bundle Android Customer. A conclusão do job foi SUCCESS. Engineering e M2 também terminaram SUCCESS. O contrato SQL M3 remoto (`supabase/tests/rentflow_m3_database_contract.sql`) já havia sido executado sem excepções após a correcção de privilégios.

A validação CI não equivale a teste físico em dispositivos nem a sessão real de múltiplos utilizadores; estes permanecem no M7.

## Validação integrada adicional — 29-12-2026

A execução M7 na PR #31 voltou a executar a jornada M3 completa num Supabase local isolado e descartável, sem ligação ao projecto remoto:

- Workflow M7 — run [52621077958](https://github.com/acjl-mz/rentflow/actions/runs/52621077958), job `acceptance`: SUCCESS.
- Playwright: teste `e2e/customer-portal-persistence.spec.ts` — **passou em 27,0 s**. O cenário autenticou dois negócios isolados, emitiu e consultou contratos versionados, percorreu o portal Customer, carregou comprovativo e fotografia de inspecção para buckets privados, confirmou metadados/hash e download byte-a-byte, registou revisão, preservou o original, verificou isolamento cruzado e testou expiração/revogação do link.
- Suite transversal: **30/30 testes Playwright aprovados**, incluindo a jornada M3.
- O mesmo job concluiu `npm test`, TypeScript, ESLint e `npm run build` com sucesso.
- O workflow M3 de domínio no commit `f3423e5792f9c2b22a09a8b092c2589a0cc30b8d` também terminou SUCCESS no run [52621077943](https://github.com/acjl-mz/rentflow/actions/runs/52621077943).

**Classificação correcta:** estes resultados fecham a validação técnica e de domínio M3. Não são prova de operação no Supabase principal nem de sessões das contas reais existentes. A confirmação administrativa com sessões reais, Storage no projecto principal e dispositivos físicos permanece no M7, conforme a secção 9 e 14.12 da directiva. Não é um bloqueio para o M3 técnico.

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
| M3 | 100% |
| M4 | 0% |
| M5 | 0% |
| M6 | 0% |
| M7 | 15% |
| **Global (média simples)** | **45,0%** |

## Controlo de alterações

- Trabalho exclusivamente na branch/PR; PR #5 aberta e pronta para revisão; não foi feito merge.
- PR #6 GPS continua independente.
- Nenhum merge, deploy, preview, build de deploy Vercel ou promoção para produção foi iniciado. O fecho M3 é técnico/documental; não altera a branch base da PR nem promove código.
- Alterações Supabase limitadas às migrations incrementais explicitadas; sem reset ou reescrita de histórico.
- M7 mantém integração transversal, sessões reais multi-tenant, regressão global, testes físicos e aceitação final.

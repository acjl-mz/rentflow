# M3 — Contratos, aplicações e protecção

**Branch:** `feat/m3-business-app-core-api`  
**HEAD de referência:** `3fb46286f82a2711e7a7f6aaa7dfeb9279c4b9ae`  
**PR:** #5 Draft, aberta, sem merge.

## Estado técnico reconciliado — 25-12-2026

- Contratos/modelos versionados, Core API Bearer, Business App e Customer App integrados na branch.
- CI no HEAD de referência: Engineering run `51755414465`, M2 run `51755414460`, M3 run `51755414470` — todos SUCCESS.
- Migrations QR base, Customer evidence upload e incident workflow aplicadas ao Supabase remoto.
- Migration adicional de rate limiting QR aplicada após correcção SQL. A função `public.verify_rental_contract_certificate_rate_limited(text,text)` e tabela privada foram confirmadas no postflight.
- A função limitada tem execução apenas por `service_role`; `anon` e `authenticated` não têm execução directa. A rota/API do servidor é a fronteira de acesso.
- O contrato SQL `supabase/tests/rentflow_m3_database_contract.sql` foi executado novamente sem excepções depois da correcção dos grants.
- As oito migrations Core históricas sem ficheiros-fonte permanecem intactas; não houve reset nem reescrita de histórico.

## Comportamentos implementados

- Criação de contrato a partir de reserva, com snapshot da viatura, locatário, período e valores.
- Modelos pertencentes ao negócio, versões publicadas imutáveis e hash SHA-256.
- Emissão a partir de versão específica do modelo.
- Ligação temporária do locatário com token aleatório, hash em repouso, expiração e revogação.
- Inspecção de entrega/devolução pelo locador, com quilometragem, combustível, checklist, observações e evidências.
- Pedido de revisão pelo locatário; resposta operacional do locador no prazo de 48 horas após o pedido.
- Resposta final guardada como revisão separada; relatório inicial e evidências originais preservados.
- Expiração do prazo operacional sem aceitação automática.
- Evidências privadas PDF/JPEG/PNG, validação de tipo/tamanho, hash e URLs assinados de curta duração.
- Registo de incidentes e configuração opcional de garantia/caução, sem movimentação de fundos.
- Portal do locatário para consulta do contrato, evidências e histórico de revisões.
- QR com emissão, revogação e verificação do registo RentFlow; rate limiting na camada de servidor.

## Segurança e limites

- Tabelas M3 com RLS/FORCE RLS e privilégios mínimos; escritas passam por RPCs controladas.
- RPCs verificam sessão, membership e papel de negócio quando aplicável.
- Portal público recebe apenas dados associados ao token temporário; caminhos internos do Storage não são expostos.
- A função SQL de rate limiting QR não é executável por `anon`; somente o servidor com `service_role` a invoca.
- Modelos são texto, não HTML executável.
- Emissão, consulta, visualização ou abertura de link não são apresentadas como assinatura/aceitação juridicamente concluída.
- QR não comprova propriedade, registo automóvel, seguro, licenciamento, regularidade oficial ou ausência de ónus.
- Garantia/caução não recebe, movimenta, retém nem devolve fundos.

## Estado actual de aceitação — reconciliado em 30-12-2026

O fecho técnico do domínio M3 está **100% concluído**. A lista histórica de pendências desta secção foi substituída pela evidência mais recente registada em `docs/M3_ACCEPTANCE_LEDGER.md`.

- Jornadas de contrato, emissão versionada, portal Customer, entrega/devolução, pedido de revisão, resposta e preservação de histórico: implementadas e validadas.
- Upload de comprovativo e fotografia para Storage privado, leitura independente, verificação de hash/conteúdo e isolamento cruzado: aprovados no E2E M3 executado em Supabase local isolado.
- QR, rate limiting e permissões: aprovados nos testes de domínio e contrato SQL M3 já documentados.
- CI M3 e integração transversal M7 no commit `f3423e5`: SUCCESS; jornada `customer-portal-persistence.spec.ts` passou e a suite Playwright terminou 30/30.
- Sessões reais das contas existentes, Storage no projecto Supabase principal e testes físicos Android/iOS permanecem critérios administrativos/transversais do M7; não reabrem o fecho técnico M3.
- Parecer jurídico formal em Moçambique continua dependência externa para utilização comercial e não equivale a defeito técnico nem a aprovação legal automática.
- As oito migrations Core históricas sem fonte continuam uma limitação de reprodutibilidade separada, sem bloquear M3; não executar reset nem fabricar migrations.

## Decisões operacionais e jurídicas

- O locador regista o relatório de entrega/devolução e as evidências; o locatário é notificado.
- O locatário não co-confirma por defeito, mas pode pedir revisão/contestar.
- As 48 horas contam do timestamp do pedido de revisão e constituem prazo interno de resposta do locador; não são caducidade de direitos nem impedem reclamações legais posteriores.
- O registo original nunca é sobrescrito; resposta e evidências posteriores são acrescentadas ao histórico.
- O silêncio ou expiração não representa aceitação automática.
- Cauções e garantias são apenas registadas até validação jurídica e operacional específica; nenhuma movimentação de dinheiro.
- A pesquisa normativa preliminar está documentada em `docs/M3_LEGAL_REVIEW_MOZAMBIQUE.md`; o modelo operacional está em `docs/M3_RENTAL_AGREEMENT_TEMPLATE_MZ.md`. Nenhum deles equivale a parecer jurídico.

## Fora do fecho funcional M3

Builds instaláveis, publicação em lojas, testes físicos Android/iOS, notificações push, sessões reais multi-tenant e E2E transversal ficam no âmbito de lançamento/M7. PR #6 GPS continua independente. Não executar merge, deploy, preview ou build Vercel sem autorização explícita.

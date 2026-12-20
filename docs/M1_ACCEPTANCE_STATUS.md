# RentFlow — Estado de aceitação do M1

**Última revisão:** 20 de Dezembro de 2026  
**Branch de trabalho:** `feat/m1-auth-core-hardening`  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`

## Estado percentual

| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | 60% | Em desenvolvimento |
| M2 — Business Web e gestão operacional | 0% | Por iniciar |
| M3 — Contratos, aplicações e protecção | 0% | Por iniciar |
| M4 — Pagamentos e reconciliação | 0% | Por iniciar |
| M5 — Carteira contabilística e liquidação | 0% | Por iniciar |
| M6 — Microgestão, BI e comercialização | 0% | Por iniciar |
| M7 — Consolidação e lançamento | 0% | Por iniciar |
| **RentFlow global** | **8,6%** | **Em desenvolvimento** |

O valor global corresponde à média simples dos sete milestones. O M1 mantém-se em 60%: as validações adicionais confirmam a base de dados e a segurança estática, mas não substituem os testes de sessão, integração e instalação reproduzível ainda pendentes.

## Evidência técnica confirmada nesta revisão

- Projecto Supabase `dgkegqtthjvnlnfmkamu` activo e saudável, PostgreSQL 17.12.
- Cinco tabelas centrais presentes: `profiles`, `businesses`, `business_memberships`, `business_settings` e `audit_events`.
- RLS activo e forçado nas cinco tabelas; dez políticas registadas.
- Contrato SQL de segurança `supabase/tests/rentflow_core_security_contract.sql` executado no projecto remoto sem falhas.
- Função `public.create_business` confirmada como SECURITY INVOKER; execução autorizada a `authenticated` e negada a `anon`.
- Funções internas SECURITY DEFINER observadas no schema `private` com `search_path=pg_catalog`; privilégios de execução inspeccionados.
- Advisor de segurança e advisor de saúde sem findings. O advisor de performance apresenta apenas avisos informativos de índices ainda não utilizados num ambiente sem tráfego representativo.
- Três contas indicadas para os testes foram encontradas em Supabase Auth, confirmadas por email e com perfil associado. A existência das contas permite iniciar os testes funcionais, mas não prova por si só o isolamento multi-tenant.
- CI GitHub Actions no HEAD `d856ad393a704f61dfb19ef10ef18747be8172bb` concluído com sucesso (run `50659981016`).
- A branch de M1 está 35 commits à frente de `main`, sem divergência; ainda não existe Pull Request aberto.

## Pendências de aceitação

1. Testes multi-tenant funcionais com sessões independentes das contas reais: acesso permitido ao próprio negócio, negação de acesso cruzado por ID/API, membership revogada, settings, auditoria, troca de negócio activo e logout/login. As contas existem, mas são necessárias sessões autenticadas independentes; não usar nem pedir que credenciais sejam colocadas no repositório.
2. Validação end-to-end dos fluxos de signup, confirmação, login, recuperação e redefinição com a configuração real de email do Supabase.
3. Reconciliação documental das migrations: o remoto tem 14 versões e o branch contém 6 ficheiros SQL. Oito definições históricas não foram recuperadas. Não inventar conteúdos, marcar versões históricas artificialmente nem reexecutar migrations remotas.
4. Lockfile e instalação reproduzível: o repositório não contém `package-lock.json` e o workflow usa actualmente `npm install`. Gerar e rever o lockfile e alterar CI para `npm ci`.
5. Renovar CI após resolver as pendências de instalação e integração.
6. Validação integrada da aplicação em ambiente de teste, incluindo perfil, workspace, persistência do negócio activo e fluxos de autenticação.
7. Rever e resolver os findings WARN de protecção contra palavras-passe comprometidas na configuração Supabase Auth, sem alterar a configuração de produção sem autorização adequada.

## Decisão de integração e publicação

A branch de M1 ainda não deve ser integrada em `main` nem publicada como milestone concluído enquanto subsistirem os critérios acima. A branch está pronta para continuar a intervenção de fecho, não para ser declarada 100%.

Não foi executada qualquer nova migration nesta revisão. Não foi feito deploy.

## Próxima intervenção de fecho

- Criar lockfile reproduzível e adaptar CI.
- Executar testes integrados da aplicação e completar os fluxos de autenticação.
- Executar testes multi-tenant com sessões independentes das contas reais já existentes, sem recolher ou armazenar as respectivas palavras-passe.
- Recuperar as oito migrations em falta a partir de fonte verificável ou documentar um baseline novo, sem alterar a história remota.
- Reexecutar CI, rever findings de segurança e só então preparar integração em `main`.

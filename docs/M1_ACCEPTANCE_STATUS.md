# RentFlow — Estado de aceitação do M1

**Última revisão:** 20 de Dezembro de 2026 (actualização após CI e reforço dos testes E2E)  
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

O valor global corresponde à média simples dos sete milestones. O M1 mantém-se em 60% até à conclusão dos itens técnicos que podem ser validados nesta fase. A validação multi-tenant com sessões reais fica expressamente adiada para uma fase avançada, conforme decisão do responsável, e não bloqueia a continuação dos restantes trabalhos do M1. O teste continuará identificado como pendente e não será reportado como aprovado.

## Evidência técnica confirmada nesta revisão

- Projecto Supabase `dgkegqtthjvnlnfmkamu` activo e saudável, PostgreSQL 17.12.
- Cinco tabelas centrais presentes: `profiles`, `businesses`, `business_memberships`, `business_settings` e `audit_events`.
- RLS activo e forçado nas cinco tabelas; dez políticas registadas.
- Contrato SQL de segurança `supabase/tests/rentflow_core_security_contract.sql` executado no projecto remoto sem falhas.
- Função `public.create_business` confirmada como SECURITY INVOKER; execução autorizada a `authenticated` e negada a `anon`.
- Funções internas SECURITY DEFINER observadas no schema `private` com `search_path=pg_catalog`; privilégios de execução inspeccionados.
- Advisor de segurança e advisor de saúde sem findings. O advisor de performance apresenta apenas avisos informativos de índices ainda não utilizados num ambiente sem tráfego representativo.
- Três contas indicadas para os testes foram encontradas em Supabase Auth, confirmadas por email e com perfil associado. A existência das contas não prova, por si só, o isolamento multi-tenant.
- Lockfile `package-lock.json` versionado na branch; workflow dedicado confirmou geração e `npm ci` com sucesso (run `50672320471`).
- CI GitHub Actions no commit `c950e8d97df9816dc85c600185b9b76f8ad72ce8` concluído com sucesso (run `50672677584`): `npm ci`, 8 testes unitários, 3 E2E iniciais, TypeScript, ESLint e build de produção.
- Os testes E2E foram posteriormente reforçados para submeter formulários e verificar respostas simuladas de login, registo e recuperação. A validação desse reforço está em execução; não é ainda contabilizada como aprovada.
- A branch de M1 está 35 commits à frente de `main`, sem divergência; ainda não existe Pull Request aberto.

## Pendências de aceitação nesta fase

1. Validação end-to-end dos fluxos de signup, confirmação, login, recuperação e redefinição com a configuração real de email do Supabase.
2. Reconciliação documental das migrations: o remoto tem 14 versões e o branch contém 6 ficheiros SQL. Oito definições históricas não foram recuperadas. Não inventar conteúdos, marcar versões históricas artificialmente nem reexecutar migrations remotas.
3. Completar e aprovar a nova execução E2E reforçada; os testes actuais usam respostas Supabase simuladas e não substituem testes com configuração real.
4. Validação integrada da aplicação em ambiente de teste, incluindo perfil, workspace, persistência do negócio activo e fluxos de autenticação.
5. Rever os avisos de qualidade remanescentes, incluindo a versão desactualizada do ESLint e avisos de módulos Node; distinguir avisos da aplicação de avisos do runner/upstream.
6. Rever e resolver os findings WARN de protecção contra palavras-passe comprometidas na configuração Supabase Auth, sem alterar a configuração de produção sem autorização adequada.

## Validação adiada para fase avançada

Os testes multi-tenant funcionais com sessões independentes das contas reais ficam adiados por decisão do responsável. Quando forem retomados, devem cobrir: acesso permitido ao próprio negócio; negação de acesso cruzado por ID/API; membership revogada; settings; auditoria; troca de negócio activo; logout/login; e tentativa de acesso a negócio sem membership activa.

Até essa fase, manter o teste como **pendente / não executado**. Não criar contas fictícias, não inserir utilizadores artificiais em `auth.users` e não declarar o isolamento multi-tenant funcionalmente aprovado com base apenas em inspecção de políticas ou testes SQL estáticos.

## Decisão de integração e publicação

O adiamento dos testes multi-tenant não bloqueia a continuação nem a conclusão dos restantes itens técnicos do M1. A integração em `main` e a publicação continuam sujeitas à conclusão e validação dos itens não adiados, bem como aos critérios de qualidade e segurança aplicáveis. O M1 não será declarado 100% enquanto o teste formalmente adiado continuar por executar, salvo revisão explícita dos critérios de aceitação pelo responsável.

Não foi executada qualquer nova migration nesta revisão. Não foi feito deploy.

## Próxima intervenção de fecho

- Concluir a execução dos testes E2E reforçados e validar os fluxos integrados da aplicação.
- Recuperar as oito migrations em falta a partir de fonte verificável ou documentar um baseline novo, sem alterar a história remota.
- Rever findings de segurança, reexecutar CI e preparar a integração em `main`.
- Retomar a validação multi-tenant numa fase avançada, com sessões independentes das contas reais já existentes e sem recolher ou armazenar as respectivas palavras-passe.

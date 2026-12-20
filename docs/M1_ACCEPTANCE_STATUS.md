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

O valor global corresponde à média simples dos sete milestones. O M1 não sobe nesta revisão porque o CI passou, mas persistem critérios de aceitação de integração e configuração real por validar.

## Evidência técnica disponível

- Projecto Supabase activo com PostgreSQL 17.
- Núcleo de identidade, perfis, negócios, memberships, settings e auditoria criado.
- RLS activado e forçado nas cinco tabelas centrais; políticas inspeccionadas.
- RPC `create_business` disponível para utilizadores autenticados e observada como SECURITY INVOKER.
- Workspace permite listar, criar e seleccionar negócios.
- Contexto do negócio activo é validado contra membership activa no servidor.
- Logout limpa o cookie do negócio activo.
- Interface de perfil pessoal e endpoint de actualização implementados.
- Fluxos de signup, confirmação, login, recuperação e redefinição de palavra-passe implementados.
- Testes unitários de redireccionamento seguro implementados.
- Validação centralizada dos payloads das APIs de perfil, criação de negócio e selecção do negócio activo, com testes unitários de campos permitidos, normalização, formatos inválidos e UUID.
- GitHub Actions para o commit `de9f644fc7c13f471799d44df9e9b14a0a96165f` concluído com sucesso (run `50659808421`): instalação de dependências, testes unitários, TypeScript, ESLint e build de produção.

## Pendências de aceitação

1. Testes multi-tenant funcionais com pelo menos duas contas reais registadas. **Adiados por decisão do responsável até existirem utilizadores registados.**
2. Validação end-to-end dos fluxos de autenticação com configuração real de email no Supabase.
3. Reconciliação documental das migrations: o remoto tem 14 versões e o branch contém 6 ficheiros SQL. O registo detalhado está em [M1_DATABASE_RECONCILIATION.md](./M1_DATABASE_RECONCILIATION.md). Oito definições históricas não foram recuperadas; não inventar conteúdos nem alterar a história remota para ocultar a diferença.
4. Lockfile e validação reproduzível da instalação de dependências. O workflow usa actualmente `npm install`; substituir por instalação reproduzível depois de gerar e rever o lockfile.
5. Execução CI confirmada para o commit `de9f644fc7c13f471799d44df9e9b14a0a96165f`; a confirmação deve ser renovada depois de cada novo conjunto de alterações.
6. Validação integrada da aplicação, incluindo perfil, workspace, persistência do negócio activo e fluxos de autenticação.

## Decisão de teste multi-tenant

A validação real será feita mais tarde, com sessões independentes de utilizadores registados no próprio RentFlow. Até lá, a inspecção de RLS, políticas, privilégios e triggers constitui evidência técnica parcial, não aprovação funcional do isolamento.

Cenários a executar quando as contas existirem:
- Conta A não consegue listar, consultar ou alterar negócio da Conta B sem membership activa.
- Acesso por ID directo e por endpoints/API não contorna RLS.
- Membership suspensa/revogada deixa de autorizar acesso.
- Cookie de negócio activo não permite mudar de tenant sem membership.
- Logout e login de outra conta limpam e reconstituem o contexto empresarial.
- Settings e audit events respeitam as funções autorizadas.

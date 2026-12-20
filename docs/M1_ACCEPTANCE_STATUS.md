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

O valor global corresponde à média simples dos sete milestones. O percentual do M1 não foi aumentado nesta intervenção porque as alterações mais recentes ainda não dispõem de execução CI confirmada nem de validação integrada.

## Evidência técnica disponível

- Projecto Supabase activo com PostgreSQL 17.
- Núcleo de identidade, perfis, negócios, memberships, settings e auditoria criado.
- RLS activado e forçado nas cinco tabelas centrais.
- Políticas, privilégios e triggers inspeccionados.
- RPC `create_business` disponível para utilizadores autenticados.
- CI já confirmou TypeScript, ESLint e build numa execução anterior; commits posteriores precisam de execução CI confirmada.
- Workspace permite listar, criar e seleccionar negócios.
- Contexto do negócio activo é validado contra membership activa no servidor.
- Logout limpa o cookie do negócio activo.
- Interface de perfil pessoal e endpoint de actualização implementados, ainda sem validação integrada confirmada.

## Pendências de aceitação

1. Testes multi-tenant funcionais com pelo menos duas contas reais registadas. **Adiados por decisão do responsável até existirem utilizadores registados.**
2. Testes completos de signup, confirmação de email, login, recuperação de palavra-passe e logout.
3. Reconciliação documental das migrations: a base de dados tem 14 versões registadas, enquanto o branch contém 6 ficheiros SQL. Os oito ficheiros históricos intermédios não foram recuperados; não inventar conteúdos nem alterar a história remota para ocultar a diferença.
4. Lockfile e validação reproduzível da instalação de dependências.
5. Execução CI confirmada para o último commit.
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

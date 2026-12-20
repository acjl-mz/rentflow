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

O valor global corresponde à média simples dos sete milestones.

## Evidência concluída no M1

- Base de dados Supabase PostgreSQL 17 activa.
- Núcleo de identidade, perfis, negócios, memberships, settings e auditoria criado.
- RLS activado e forçado nas cinco tabelas centrais.
- Políticas de acesso e privilégios de cliente inspeccionados.
- RPC `create_business` disponível para utilizadores autenticados.
- Trigger de criação de perfil e bootstrap transaccional do negócio presentes.
- Triggers de auditoria de negócio, configurações e memberships presentes.
- Auditoria Supabase de segurança sem findings.
- Contrato SQL de segurança estático executado sem erro.
- CI anteriormente confirmou TypeScript, ESLint e build numa execução; commits posteriores ainda precisam de execução CI confirmada.

## Pendências de aceitação

1. Testes multi-tenant funcionais com pelo menos duas contas reais registadas. **Adiados por decisão do responsável até existirem utilizadores registados.**
2. Testes completos de signup, confirmação de email, login, recuperação de palavra-passe e logout.
3. Reconciliação documental das migrations: a base de dados tem 14 versões registadas, enquanto o branch contém 6 ficheiros SQL. O estado actual de privilégios e triggers coincide com o baseline final versionado, mas os oito ficheiros históricos intermédios ainda não foram recuperados. Não se devem inventar os seus conteúdos nem alterar a história remota para ocultar a diferença.
4. Lockfile e validação reproduzível da instalação de dependências.
5. Execução CI confirmada para o último commit.
6. Validação final integrada da aplicação e dos fluxos de autenticação/workspace.

## Decisão de teste multi-tenant

A validação real será feita mais tarde, com sessões independentes de utilizadores registados no próprio RentFlow. Até lá, a inspecção de RLS, políticas, privilégios e triggers constitui evidência técnica parcial, não aprovação funcional do isolamento.

Cenários a executar quando as contas existirem:
- Conta A não consegue listar, consultar ou alterar negócio da Conta B sem membership activa.
- Acesso por ID directo e por endpoints/API não contorna RLS.
- Membership suspensa/revogada deixa de autorizar acesso.
- Cookie de negócio activo não permite mudar de tenant sem membership.
- Logout e login de outra conta limpam e reconstituem o contexto empresarial.
- Settings e audit events respeitam as funções autorizadas.

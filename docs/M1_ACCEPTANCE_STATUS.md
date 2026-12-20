# RentFlow — Estado de aceitação do M1

**Última revisão:** 20 de Dezembro de 2026, após CI do commit `0351b78e3d79a2f7b6f6ec11cbe139a4227447a3`  
**Branch de trabalho:** `feat/m1-auth-core-hardening`  
**Comparação com main:** 61 commits à frente, 0 atrás  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`

## Estado percentual

| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | 60% | Em desenvolvimento — não fechado |
| M2 — Business Web e gestão operacional | 0% | Por iniciar |
| M3 — Contratos, aplicações e protecção | 0% | Por iniciar |
| M4 — Pagamentos e reconciliação | 0% | Por iniciar |
| M5 — Carteira contabilística e liquidação | 0% | Por iniciar |
| M6 — Microgestão, BI e comercialização | 0% | Por iniciar |
| M7 — Consolidação e lançamento | 0% | Por iniciar |
| **RentFlow global** | **8,6%** | **Em desenvolvimento** |

O valor global é a média simples dos sete milestones. A percentagem do M1 mantém-se em 60%: a aprovação do CI fecha a validação automatizada do código, mas não substitui os testes integrados com Supabase real nem os critérios de aceitação ainda pendentes. A validação multi-tenant com sessões reais foi expressamente adiada para fase avançada e não será reportada como aprovada.

## Evidência confirmada

- Branch inspeccionada: `feat/m1-auth-core-hardening`, HEAD `0351b78e3d79a2f7b6f6ec11cbe139a4227447a3`.
- Comparação GitHub: 61 commits à frente de `main`, 0 atrás; `main` não foi alterada.
- Supabase `dgkegqtthjvnlnfmkamu`: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Cinco tabelas centrais presentes: `profiles`, `businesses`, `business_memberships`, `business_settings` e `audit_events`; RLS activo e forçado nas cinco; dez políticas registadas.
- Contrato SQL de segurança anteriormente executado no projecto remoto sem falhas. Função `public.create_business` confirmada como SECURITY INVOKER; privilégios internos inspeccionados.
- Advisor de saúde: sem findings. Advisor de segurança: um WARN, `auth_leaked_password_protection` (protecção contra palavras-passe comprometidas desactivada). Esta configuração não foi alterada. Advisor de performance: quatro INFO de índices ainda não utilizados; não foram removidos sem evidência de carga real.
- `package-lock.json` versionado e instalação limpa `npm ci` confirmada no workflow `50674071165` (sucesso).
- CI M1 no commit actual, workflow run `50674071091`: sucesso em todas as etapas — `npm ci`, 8 testes unitários, 3 E2E de autenticação, TypeScript, ESLint e build de produção.
- Os três E2E submetem formulários e validam respostas, mas interceptam/mocam as respostas Supabase. São testes automatizados de interface/integração simulada, não prova de funcionamento com o serviço real.
- Não houve deploy, publicação, merge em `main` nem nova migration nesta revisão.

## Critérios ainda por fechar

1. Executar e documentar os fluxos signup, confirmação de email, login, recuperação e redefinição com a configuração real do Supabase Auth e entrega real de email.
2. Validar a aplicação integrada em ambiente de teste com sessão real: perfil, workspace, listagem/criação de negócio e persistência do negócio activo.
3. Rever a configuração WARN de protecção contra palavras-passe comprometidas. A alteração de Auth permanece pendente de autorização explícita; não foi feita.
4. Manter os avisos INFO de índices sob observação até existir tráfego representativo; não remover índices apenas por estarem sem utilização observada.
5. Testes funcionais multi-tenant com sessões independentes ficam adiados para fase avançada, por decisão do responsável. Não podem ser marcados como aprovados nem usados para declarar isolamento validado.

## Validação multi-tenant adiada

Quando retomada, deve cobrir acesso ao próprio negócio, negação de acesso cruzado por ID/API, membership revogada, settings, auditoria, troca de negócio activo, logout/login e acesso sem membership activa. Não criar utilizadores artificiais nem recolher/armazenar palavras-passe. A ausência destes testes é uma pendência declarada, não uma aprovação implícita.

## Histórico de migrations

O remoto tem 14 versões aplicadas e a branch contém seis ficheiros SQL correspondentes. A divergência das oito definições históricas foi aceite como limitação documental não bloqueante. Por decisão expressa, não recuperar, reconstruir, repor nem inventar essas migrations. O histórico remoto permanece intacto. Alterações futuras à base de dados serão exclusivamente incrementais, baseadas no schema remoto actual e devidamente validadas.

## Decisão de fecho e publicação

**M1 não está fechado e permanece em 60%.** O CI verde fecha apenas o critério de validação automatizada do código. Os testes reais de autenticação/email, a validação integrada do workspace e a revisão da configuração de segurança ainda não estão concluídos. A validação multi-tenant permanece adiada e explicitamente pendente.

Não fazer merge em `main`, deploy ou publicação sem autorização e sem cumprir os critérios de aceitação aplicáveis. A directiva de não publicar antes de 100% mantém-se.

## Registo de trabalho — revisão de 20-12-2026

| Actividade | Estado | Evidência / próximo passo |
|---|---|---|
| Lockfile e instalação determinística | Concluído | Workflow `50674071165` — success |
| Unit tests, E2E simulados, TypeScript, ESLint e build | Concluído | Workflow `50674071091` — success, HEAD `0351b78` |
| Testes Auth com Supabase e email reais | Pendente | Requer configuração/execução real sem simulação |
| Integração real perfil/workspace/negócio activo | Pendente | Executar em ambiente de teste autenticado |
| Revisão do WARN de password protection | Bloqueado por autorização | Não alterar Auth sem autorização |
| Testes multi-tenant com sessões independentes | Adiado | Retomar em fase avançada |
| Merge / deploy / publicação | Não iniciado | Não autorizado; regra de 100% mantém-se |

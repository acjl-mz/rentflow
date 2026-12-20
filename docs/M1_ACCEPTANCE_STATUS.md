# RentFlow — Estado de aceitação do M1

**Última revisão:** 20 de Dezembro de 2026, após CI do commit `daa4a357073e3be8b61a33d27ac682b31613c067`  
**Branch de trabalho:** `feat/m1-auth-core-hardening`  
**Comparação com main:** 63 commits à frente, 0 atrás  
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

O valor global é a média simples dos sete milestones. A percentagem do M1 mantém-se em 60%: a aprovação do CI fecha a validação automatizada do código, mas não substitui os testes integrados com Supabase real nem os critérios de aceitação ainda pendentes. A confirmação de email foi retirada do âmbito actual por decisão do responsável. A política local de palavras-passe fortes e o bloqueio local de palavras-passe comuns também foram excluídos do âmbito. A limitação nativa de verificação de palavras-passe comprometidas no plano Free fica registada, sem upgrade nem alteração de configuração. A validação multi-tenant com sessões reais foi expressamente adiada para fase avançada e não será reportada como aprovada.

## Evidência confirmada

- Branch inspeccionada: `feat/m1-auth-core-hardening`, HEAD `a1032cad3528472663e542453f80feb3608de73b`.
- Comparação GitHub: 61 commits à frente de `main`, 0 atrás; `main` não foi alterada.
- Supabase `dgkegqtthjvnlnfmkamu`: `ACTIVE_HEALTHY`, PostgreSQL 17.12.
- Cinco tabelas centrais presentes: `profiles`, `businesses`, `business_memberships`, `business_settings` e `audit_events`; RLS activo e forçado nas cinco; dez políticas registadas.
- Contrato SQL de segurança anteriormente executado no projecto remoto sem falhas. Função `public.create_business` confirmada como SECURITY INVOKER; privilégios internos inspeccionados.
- Advisor de saúde: sem findings. Advisor de segurança: um WARN, `auth_leaked_password_protection` (protecção contra palavras-passe comprometidas desactivada). Esta configuração não foi alterada. Advisor de performance: quatro INFO de índices ainda não utilizados; não foram removidos sem evidência de carga real.
- `package-lock.json` versionado e instalação limpa `npm ci` confirmada no workflow `50674071165` (sucesso).
- CI M1 no commit actual, workflow run `50674627601`: sucesso no commit `daa4a35` (documentação posterior aguarda CI) em todas as etapas — `npm ci`, 8 testes unitários, 3 E2E de autenticação, TypeScript, ESLint e build de produção.
- Os três E2E submetem formulários e validam respostas, mas interceptam/mocam as respostas Supabase. São testes automatizados de interface/integração simulada, não prova de funcionamento com o serviço real.
- Não houve deploy, publicação, merge em `main` nem nova migration nesta revisão.

## Critérios ainda por fechar

1. Executar e documentar login real, sessão, recuperação e redefinição com a configuração Supabase Auth. A entrega real do email e o uso do link dependem de acesso à caixa de correio; não foram simulados como sucesso.
2. Validar a aplicação integrada com sessão real: perfil, workspace, listagem/criação de negócio e persistência do negócio activo. Os endpoints protegidos foram verificados sem sessão e devolveram HTTP 401; isso valida a barreira anónima, não a operação autenticada.
3. Confirmar com evidência a atribuição e aplicação de permissões de super administrador. O utilizador indicado está criado, mas a leitura de `raw_app_meta_data` não revelou `role` e a tabela `profiles` não tem campo de função global. Não atribuir privilégios por inferência.
4. Manter os avisos INFO de índices sob observação até existir tráfego representativo; não remover índices apenas por estarem sem utilização observada.
5. Testes funcionais multi-tenant com sessões independentes ficam adiados para fase avançada, por decisão do responsável. Não podem ser marcados como aprovados nem usados para declarar isolamento validado.

## Validação multi-tenant adiada

Quando retomada, deve cobrir acesso ao próprio negócio, negação de acesso cruzado por ID/API, membership revogada, settings, auditoria, troca de negócio activo, logout/login e acesso sem membership activa. Não criar utilizadores artificiais nem recolher/armazenar palavras-passe. A ausência destes testes é uma pendência declarada, não uma aprovação implícita.

## Histórico de migrations

O remoto tem 14 versões aplicadas e a branch contém seis ficheiros SQL correspondentes. A divergência das oito definições históricas foi aceite como limitação documental não bloqueante. Por decisão expressa, não recuperar, reconstruir, repor nem inventar essas migrations. O histórico remoto permanece intacto. Alterações futuras à base de dados serão exclusivamente incrementais, baseadas no schema remoto actual e devidamente validadas.

## Decisão de fecho e publicação

**M1 não está fechado e permanece em 60%.** O CI verde fecha apenas o critério de validação automatizada do código. Os testes reais de autenticação/email e a validação integrada do workspace ainda não estão concluídos. A protecção nativa contra palavras-passe comprometidas é uma limitação aceite do plano Free, fora do âmbito actual. A validação multi-tenant permanece adiada e explicitamente pendente.

Não fazer merge em `main`, deploy ou publicação sem autorização e sem cumprir os critérios de aceitação aplicáveis. A directiva de não publicar antes de 100% mantém-se.

## Registo de trabalho — revisão de 20-12-2026

| Actividade | Estado | Evidência / próximo passo |
|---|---|---|
| Lockfile e instalação determinística | Concluído | Workflow `50674071165` — success |
| Unit tests, E2E simulados, TypeScript, ESLint e build | Concluído | Workflow `50674071091` — success, HEAD `daa4a35` |
| Login e recuperação com Supabase/email reais | Pendente | Necessita sessão real e confirmação de entrega do link; confirmação de email excluída |
| Integração real perfil/workspace/negócio activo | Pendente | Executar em ambiente de teste autenticado |
| Protecção nativa contra palavras-passe comprometidas | Limitação aceite do plano Free | Sem upgrade ou mudança de configuração; fora do âmbito de fecho actual |
| Testes multi-tenant com sessões independentes | Adiado | Retomar em fase avançada |
| Merge / deploy / publicação | Não iniciado | Não autorizado; regra de 100% mantém-se |


## Decisões posteriores incorporadas — 20-12-2026

- Confirmação de email excluída do âmbito de aceitação actual, por instrução expressa.
- Não implementar nem contabilizar como pendentes políticas locais de palavra-passe forte ou bloqueio de palavras-passe comuns.
- Manter o projecto Supabase no plano Free; não propor upgrade pago para resolver o aviso de protecção nativa contra palavras-passe comprometidas.
- Acesso à versão de produção não é critério de teste desta branch. A validação pública foi feita no deployment Preview existente, sem publicação adicional.
- Os testes com sessão real continuam pendentes; não recolher credenciais do responsável nem declarar login real testado.

- Acesso ao Preview: os testes HTTP sem sessão confirmaram que `/api/core/profile`, `/api/core/businesses` e `/api/core/active-business` devolvem HTTP 401 para chamadas anónimas. Os pedidos GET às páginas `/app` e `/app/account` foram seguidos pelo cliente HTTP até HTML de resposta; não foram contabilizados como prova de sessão autenticada.

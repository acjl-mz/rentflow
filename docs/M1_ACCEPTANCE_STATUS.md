# RentFlow — Estado de aceitação e fecho do M1

**Revisão:** 20 de Dezembro de 2026  
**Branch de trabalho:** `feat/m1-auth-core-hardening`  
**HEAD de referência antes desta actualização:** `881ac2fbabbff14246d194ced1cea9eadcb2be66`  
**Decisão:** âmbito do M1 revisto por instrução expressa do responsável.

## Estado percentual após reespecificação

| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | **Fechado no âmbito revisto** |
| M2 — Business Web, identidade integrada e gestão operacional | 0% | Por iniciar; recebe entregas transferidas do M1 |
| M3 — Contratos, aplicações e protecção | 0% | Por iniciar |
| M4 — Pagamentos e reconciliação | 0% | Por iniciar |
| M5 — Carteira contabilística e liquidação | 0% | Por iniciar |
| M6 — Microgestão, BI e comercialização | 0% | Por iniciar |
| M7 — Consolidação e lançamento | 0% | Por iniciar; recebe testes multi-tenant transferidos |
| **RentFlow global** | **14,3%** | **Em desenvolvimento** |

O global é a média simples dos sete milestones: (100 + 0 + 0 + 0 + 0 + 0 + 0) / 7 = 14,3%. A alteração de 8,6% para 14,3% resulta exclusivamente da revisão formal do âmbito e do fecho do M1; não representa a conclusão das funcionalidades transferidas.

## Âmbito considerado concluído no M1

- Estrutura do projecto e branch de trabalho.
- Schema central inicial: perfis, negócios, memberships, configurações e auditoria.
- RLS activo e forçado nas cinco tabelas centrais, com políticas registadas.
- Triggers centrais de criação de perfil e bootstrap do negócio.
- RentFlow Core API com protecção de pedidos anónimos.
- Preparação estrutural das interfaces.
- Lockfile e instalação determinística com `npm ci`.
- CI automatizado aprovado, incluindo testes unitários, E2E simulados, TypeScript, ESLint e build de produção.
- Limitações documentais do histórico de migrations aceites e registadas, sem reconstrução ou alteração do histórico remoto.

## Trabalho transferido — não concluído

| Entrega pendente | Novo destino | Condição de fecho |
|---|---|---|
| Login real, sessão e logout com Supabase Auth | M2 | Fluxo autenticado testado com conta real |
| Recuperação e redefinição de palavra-passe | M2 | Pedido, entrega do link, redefinição e novo login validados; não recolher credenciais |
| Perfil, criação/listagem de negócio e negócio activo com sessão real | M2 | Operações autenticadas e persistência verificadas |
| Modelo global e atribuição segura de super administrador | M2 | Autoridade global definida, atribuída por mecanismo seguro e validada no servidor |
| Isolamento multi-tenant com sessões independentes | M7 | Testes com contas reais, incluindo acesso próprio/cruzado, membership revogada e troca de negócio |

M2 deverá tratar a autenticação e o workspace como pré-requisitos funcionais antes de considerar concluída a experiência operacional da Business Web. M7 deverá validar o isolamento multi-tenant de ponta a ponta. Os itens transferidos não são considerados concluídos nem adicionam percentagem aos milestones de destino.

## Evidência técnica disponível no fecho do M1

- Supabase `dgkegqtthjvnlnfmkamu` estava ACTIVE_HEALTHY na última inspecção; cinco tabelas centrais com RLS activo e forçado.
- Os endpoints centrais protegidos devolveram HTTP 401 em pedidos sem sessão. Isto comprova a barreira anónima, não operações autenticadas.
- CI no commit `881ac2fbabbff14246d194ced1cea9eadcb2be66`, workflow run `50676807244`: sucesso.
- O CI cobre `npm ci`, 8 testes unitários, 3 E2E de autenticação simulados, TypeScript, ESLint e build de produção.
- Os E2E interceptam respostas Supabase; não comprovam login real, entrega de email ou sessão real.
- Nenhum deploy, publicação ou merge em `main` foi executado nesta revisão.
- As oito definições históricas de migrations continuam ausentes da branch; a limitação documental foi aceite e o histórico remoto não foi alterado.

## Exclusões e decisões preservadas

- Confirmação de email excluída do âmbito actual.
- Sem política local de palavra-passe forte ou bloqueio local de palavras-passe comuns.
- Supabase permanece no plano Free; não será proposto upgrade pago para protecção nativa contra palavras-passe comprometidas.
- Não recolher credenciais.
- Não alterar schema ou Auth remoto sem autorização expressa.
- Não fazer merge em `main` nem deploy sem autorização individual. O fecho do M1 não constitui autorização de publicação.

## Registo de decisão

Em 20-12-2026, o responsável determinou que os 40% pendentes do M1 fossem transferidos para milestones posteriores e que o M1 fosse fechado. A reclassificação foi documentada sem apagar pendências nem converter validações por executar em resultados aprovados.

**Resultado:** M1 fechado a 100% no âmbito revisto. As entregas funcionais transferidas continuam pendentes e devem ser executadas e validadas nos milestones de destino.

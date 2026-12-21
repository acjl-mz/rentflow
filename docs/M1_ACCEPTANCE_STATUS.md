# RentFlow — Estado de aceitação e fecho do M1

**Revisão:** 20 de Dezembro de 2026  
**Branch de trabalho:** `feat/m1-auth-core-hardening`  
**HEAD de referência antes desta actualização:** `881ac2fbabbff14246d194ced1cea9eadcb2be66`  
**Decisão:** âmbito do M1 revisto por instrução expressa do responsável.

## Estado percentual após reespecificação

| Milestone | Fecho | Estado |
|---|---:|---|
| M1 — Fundação e RentFlow Core | **100%** | **Fechado no âmbito revisto** |
| M2 — Business Web e gestão operacional | **25%** | CRUD de frota/clientes, reservas/calendário e dashboard implementados; validação funcional real pendente |
| M3 — Contratos, aplicações e protecção | **0%** | Por iniciar |
| M4 — Pagamentos e reconciliação | **0%** | Por iniciar |
| M5 — Carteira contabilística e liquidação | **0%** | Por iniciar |
| M6 — Microgestão, BI e comercialização | **0%** | Por iniciar |
| M7 — Consolidação e lançamento | **15%** | Autoridade global e consolidação parcial implementadas; autenticação real e multi-tenant pendentes |
| **RentFlow global** | **20,0%** | **Em desenvolvimento** |

O global é a média simples dos sete milestones: (100 + 25 + 0 + 0 + 0 + 0 + 15) / 7 = 20,0%.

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
| Login real, sessão e logout com Supabase Auth | M7 | Fluxo autenticado testado com conta real |
| Recuperação e redefinição de palavra-passe | M7 | Pedido, entrega do link, redefinição e novo login validados; não recolher credenciais |
| Perfil, criação/listagem de negócio e negócio activo com sessão real | M7 | Operações autenticadas e persistência verificadas |
| Modelo global e atribuição segura de super administrador | M7 | Autoridade global definida, atribuída por mecanismo seguro e validada no servidor |
| Isolamento multi-tenant com sessões independentes | M7 | Testes com contas reais, incluindo acesso próprio/cruzado, membership revogada e troca de negócio |

Todos os itens funcionais retirados do M1 (os 40% pendentes) ficam atribuídos ao M7. O M2 começa sem receber essas pendências; M7 deverá concluir a autenticação real, recuperação, workspace, super administrador e validar o isolamento multi-tenant de ponta a ponta. Os itens transferidos não são considerados concluídos nem adicionam percentagem aos milestones de destino.

## Evidência técnica disponível no fecho do M1

- Supabase `dgkegqtthjvnlnfmkamu` estava ACTIVE_HEALTHY na última inspecção; cinco tabelas centrais com RLS activo e forçado.
- Os endpoints centrais protegidos devolveram HTTP 401 em pedidos sem sessão. Isto comprova a barreira anónima, não operações autenticadas.
- CI no commit `7f7d1e56dd63e71274b295527f0f31ebd3ed99ed`, workflow run `50677442609`: sucesso.
- O CI cobre `npm ci`, 8 testes unitários, 3 E2E de autenticação simulados, TypeScript, ESLint e build de produção.
- Os E2E interceptam respostas Supabase; não comprovam login real, entrega de email ou sessão real.
- O Preview do commit `7f7d1e56dd63e71274b295527f0f31ebd3ed99ed` está READY. A publicação de produção aguarda a integração aprovada em `main`.
- As oito definições históricas de migrations continuam ausentes da branch; a limitação documental foi aceite e o histórico remoto não foi alterado.

## Exclusões e decisões preservadas

- Confirmação de email excluída do âmbito actual.
- Sem política local de palavra-passe forte ou bloqueio local de palavras-passe comuns.
- Supabase permanece no plano Free; não será proposto upgrade pago para protecção nativa contra palavras-passe comprometidas.
- Não recolher credenciais.
- Não alterar schema ou Auth remoto sem autorização expressa.
- O deploy de produção do M1 foi autorizado expressamente pelo responsável em 20-12-2026; esta autorização cobre apenas uma publicação bem-sucedida.

## Registo de decisão

Em 20-12-2026, o responsável determinou que os 40% pendentes do M1 fossem transferidos integralmente para o M7 (e não para o M2), e que o M1 fosse fechado. A reclassificação foi documentada sem apagar pendências nem converter validações por executar em resultados aprovados.

**Resultado:** M1 fechado a 100% no âmbito revisto. As entregas funcionais transferidas continuam pendentes e devem ser executadas e validadas nos milestones de destino.


## Actualização de progresso — 21-12-2026

- Branch de trabalho: `feat/m7-super-admin-and-business-web`.
- HEAD: `5864914b080090e515b4a09484dbe88da84d0c92`.
- CI run `50777390998` para o commit de código `0043c9887adf8788cb7947abf94b2d730b045c51`: SUCCESS — npm ci, testes unitários, E2E de autenticação simulada, TypeScript, ESLint e build.
- Depois desse commit foi actualizado apenas este registo documental; não houve alteração de código posterior ao CI verde.
- M2: edição e remoção integradas de viaturas/clientes, endpoint de indicadores tenant-scoped e resumo operacional; reservas/calendário já descritos no registo de intervenção.
- M7: fonte global de super administrador e verificação server-side implementadas; a atribuição da conta indicada foi confirmada na tabela privada. Falta testar o papel por sessão real e executar cenários multi-tenant.
- Nenhuma publicação ou merge foi realizado.

## Actualização de segurança — 21-12-2026

- Corrigida a criação de negócios com implementação privada `SECURITY DEFINER` e wrapper público `SECURITY INVOKER`.
- Removidos privilégios directos de escrita de `authenticated` na tabela `businesses`; criação pelo RPC continua autorizada.
- Teste transaccional com JWT subject de conta cliente confirmou execução do RPC e foi revertido.
- Isolamento entre contas foi verificado em SQL transaccional com roles/JWT simulados; E2E real com sessões independentes continua pendente.
- CI run `50782753410` passou no commit `10240fefa90b3efdcd28cd07ad866fc9cd781625`; a migration de least privilege e actualizações documentais posteriores ainda aguardam CI próprio.


## Actualização de configuração e CI — 21-12-2026

- A variável `NEXT_PRIVATE_SUPABASE_KEY` existe no projecto Vercel como tipo `sensitive`, mas está configurada apenas para o target `production`; não está configurada para o Preview da branch `feat/m7-super-admin-and-business-web`.
- A inspecção do código confirmou que a aplicação actual não lê nem referencia `NEXT_PRIVATE_SUPABASE_KEY`. Os clientes browser e server usam exclusivamente `NEXT_PUBLIC_SUPABASE_URL` e `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Portanto, a secret privada não é requisito para o build nem para os fluxos actuais; não copiar, revelar ou duplicar uma secret desnecessariamente.
- As duas variáveis públicas do Supabase estão configuradas para o Preview da branch de trabalho.
- CI run `50783341852`, commit `1b73d69b1800be9f1848392f2de0c20e4b6cfcf7`: SUCCESS.
- O deployment Preview READY mais recente inspeccionado é do commit `d70e65eb7dd388a9c3e875522370e3e84f0f7fb2`, não do HEAD `1b73d69`; não deve ser apresentado como preview do HEAD actual.
- Não foi iniciado deploy adicional nem alterada a configuração de produção.


## Actualização M7/M2 — 21-12-2026

- M2: API de alteração de reservas passou a validar transições explícitas e concorrência optimista; testes unitários cobrem transições válidas e inválidas.
- Segurança: contrato SQL reforçado para RPCs de reservas e autoridade global; privilégios remotos confirmados (RPC authenticated permitido, anon negado; escrita directa em businesses negada).
- CI para o HEAD `de5cff9bbcc34b4d53c357d3b0379275ec9df4db` foi iniciado como run `50784451354`; resultado ainda pendente no momento do registo.
- Testes E2E com duas sessões reais independentes permanecem pendentes; não foram criadas contas artificiais.


## Actualização M2 — calendário de disponibilidade — 21-12-2026

- Implementado calendário mensal de seis semanas, com início à segunda-feira, navegação entre meses, selecção de dias e consulta das reservas pendentes/confirmadas.
- A lógica de calendário e sobreposição de períodos foi isolada em `lib/core/reservation-calendar.ts` e coberta por quatro testes unitários.
- O componente de reservas integra o calendário com os endpoints existentes de viaturas, clientes e reservas; não foi criada uma nova migration nem alterado o schema remoto.
- CI run `50785262466`, commit `0d391c137640d0360f5aa6237737c5cee9f0059c`: SUCCESS — testes unitários, oito E2E simulados, TypeScript e build passaram. ESLint reportou um aviso de acessibilidade sobre `aria-pressed` num elemento com role `gridcell`; não houve erros.
- O aviso foi corrigido no commit `7b09e6d7a1035a0ef71b09ab15a9d97ef9bf9436`, mantendo os controlos de dia como botões nativos. O CI próprio desse commit é o run `50785487315`, ainda pendente na última consulta.
- O CI E2E continua a validar autenticação simulada e protecção de rotas sem sessão; não equivale a testes de sessões Supabase reais independentes.
- Percentuais mantidos: M1 100%, M2 25%, M3 0%, M4 0%, M5 0%, M6 0%, M7 15%, global 20,0%. A nova funcionalidade está implementada e o primeiro commit passou CI, mas a aceitação funcional integrada do M2 ainda está pendente.
- Nenhum merge na `main` ou deploy foi executado.


## Intervenção E2E integrada M2 — 21-12-2026

- Foi acrescentado um percurso E2E de interface para o ciclo operacional de frota, clientes e reservas: criar viatura, criar cliente, criar reserva, confirmar reserva, consultar o dia no calendário e verificar que uma viatura associada a reserva não pode ser removida.
- O percurso utiliza um harness de desenvolvimento exclusivo, servido apenas quando `NODE_ENV=development` e `RENTFLOW_E2E=1`; o endpoint não fica disponível em produção.
- As chamadas API deste teste são simuladas com estado isolado em memória. Este teste valida a integração UI/estado dos componentes e o comportamento de apresentação; não comprova persistência Supabase, RLS nem isolamento multi-tenant real.
- Commit da intervenção: `68e8007ea21e69c64186bed82a4797e176ae508a`.
- CI run `50786479268`: queued na última consulta. Não há ainda resultado de Playwright, TypeScript, ESLint ou build para este commit.
- O CI run `50785542326` para o commit documental anterior `86e01845bb6e02e9b11b9891bf00e6c68bd279fe` terminou SUCCESS; o run anterior `50785262466` também terminou SUCCESS para o código do calendário antes da correcção de acessibilidade e da nova suite.
- A correcção de acessibilidade no commit `7b09e6d7` não recebeu CI próprio conclusivo: o run correspondente foi cancelado após a documentação seguinte ter iniciado outro workflow.
- Próximo gate: aguardar CI do commit `68e8007`, corrigir eventuais falhas na suite E2E e executar validação integrada com dados reais/sessões reais quando o mecanismo de sessão estiver disponível.
- Não houve alteração de schema Supabase, merge na `main` ou deploy.
- Percentuais mantidos: M1 100%, M2 25%, M3 0%, M4 0%, M5 0%, M6 0%, M7 15%, global 20,0%.

# RentFlow — registo de intervenção M7/M2

**Data:** 21 de Dezembro de 2026  
**Branch:** `feat/m7-super-admin-and-business-web`

## M7 — autoridade global e consolidação do Core

### Concluído nesta intervenção
- Criada a fonte global de autoridade em `private.global_admins`, inacessível às roles de cliente.
- Criada auditoria privada de atribuições/revogações.
- Criada a função `public.is_global_admin()`, que valida o utilizador autenticado no servidor e não depende de metadata editável.
- Atribuído o utilizador `al.andrelangaa@gmail.com` como super administrador, por instrução expressa do responsável. A atribuição ficou registada na auditoria.
- Criadas a rota `GET /api/core/admin/me` e a página protegida `/app/admin`.
- A navegação do workspace passou a expor o acesso administrativo apenas quando a função segura confirma a autoridade.

### Pendente de validação
- Teste da função com sessão real do super administrador via navegador/API autenticada.
- Teste negativo com as duas contas clientes.
- Testes multi-tenant com sessões independentes e tentativas de acesso cruzado.
- Fluxos reais de recuperação/redefinição e logout.
- CI/TypeScript/ESLint/build da branch.

## M2 — Business Web e gestão operacional

### Implementado nesta intervenção
- Tabelas `vehicles` e `customers`, ambas com RLS activo e forçado.
- Quatro políticas por tabela para leitura, criação, edição e remoção condicionadas a membership e role empresarial.
- Auditoria por trigger das alterações operacionais.
- APIs tenant-scoped `/api/core/vehicles` e `/api/core/customers`, que derivam o negócio exclusivamente do contexto activo validado no servidor.
- Páginas de frota e clientes com formulários de criação e listagens.
- Navegação contextual e estilos responsivos iniciais.

### Pendente
- Testes funcionais autenticados com as duas contas e confirmação de isolamento por sessão.
- Edição e remoção integradas de viaturas/clientes.
- Dashboard com métricas reais.
- Reservas e calendário de disponibilidade.
- Testes automatizados adicionais e CI.

## Estado da validação
- Atribuição global: confirmada por consulta à tabela privada e evento de auditoria.
- RLS de `vehicles` e `customers`: activo e forçado; quatro políticas por tabela confirmadas.
- Teste SQL de criação de negócio sob role authenticated, simulando JWT via SQL editor: falhou com RLS. Este método não reproduz uma sessão PostgREST real; não é considerado prova suficiente da causa do erro da UI. O endpoint foi actualizado para registar código/detalhe técnico no log do servidor e devolver código seguro ao cliente.
- Não foi executado CI válido nesta branch. Não declarar build ou testes aprovados.
- Nenhum deploy foi executado nesta intervenção.

## Próxima unidade de trabalho
Corrigir e validar a criação de negócio por sessão real; concluir CRUD integrado de frota/clientes, dashboard e reservas/calendário; implementar E2E com sessões isoladas; depois consolidar M7 e M2 com CI verde.

## Continuação da intervenção — reservas, calendário e reconciliação

### Implementado
- Reconciliadas no repositório as migrations já aplicadas no Supabase para autoridade global, frota/clientes e permissões do schema privado. Os ficheiros espelham o estado remoto; não foram reaplicados para alterar dados.
- Criada a estrutura tenant-scoped de reservas com chaves estrangeiras compostas para impedir associação de viatura/cliente de outro negócio.
- RLS activo e forçado em reservas; leitura por membership activa e alteração de estado por roles operacionais.
- Criação de reserva centralizada em RPC de backend: valida membership/role, viatura e cliente do negócio, datas, tarifa, cálculo de dias e total, e impede sobreposição concorrente através de advisory lock.
- Preço diário e total são guardados como snapshot no momento da reserva; a interface não envia nem calcula valores financeiros definitivos.
- Transições de estado protegidas por trigger e alterações registadas na auditoria.
- API de reservas e página de calendário integradas no workspace.
- Tipos Supabase actualizados para veículos, clientes, reservas e RPC.
- CI estendido à branch de M2/M7.
- Adicionado E2E de protecção das rotas autenticadas.

### Validação e falhas observadas
- Supabase confirma 19 migrations remotas; as novas versões de autoridade global, frota/clientes, reservas e hardening estão registadas.
- Super administrador continua atribuído e confirmado na tabela privada.
- Supabase Security Advisor já não reporta a função pública de administrador como SECURITY DEFINER; permanece apenas o aviso de protecção nativa contra palavras-passe comprometidas, limitação aceite no plano Free.
- CI run 50774608680: npm ci, 8 testes unitários e 3 E2E passaram; TypeScript falhou por inferência dos campos enum da API de viaturas. A falha foi corrigida no commit seguinte.
- CI run 50774969197, commit cb897e8891280982ff41c7cf3bfd7fd32abd3b0d: em execução na última consulta; aguarda TypeScript, ESLint e build.
- Os testes E2E existentes simulam respostas Auth; ainda não são testes multi-tenant com sessões reais.
- Não foi feito deploy, merge ou publicação.

### Pendências
- Confirmar CI verde no HEAD actual e corrigir qualquer falha restante.
- Implementar edição e remoção integradas de viaturas/clientes.
- Validar a criação de negócio por sessão real e executar cenários multi-tenant com as duas contas já existentes.
- Confirmar funcionamento real das reservas e concorrência com sessões autenticadas.

## Segunda continuação — CRUD operacional e dashboard

### Implementado
- API de viaturas passou a suportar edição e remoção, sempre filtradas pelo negócio activo validado no servidor; validação estrita de campos e identificadores; matrícula duplicada devolve conflito; remoção associada a reservas é bloqueada pela FK.
- API de clientes passou a suportar edição e remoção tenant-scoped; validação estrita dos campos; remoção associada a reservas é bloqueada pela FK.
- Formulários integrados de viaturas e clientes substituíram a experiência apenas de criação: edição carrega os dados existentes, permite guardar alterações e cancelar; remoção pede confirmação e apresenta erros de integridade.
- Criado endpoint de indicadores do dashboard com contagens de viaturas, viaturas disponíveis, clientes, reservas pendentes e confirmadas, todas limitadas ao negócio activo.
- Integrado resumo operacional na página principal do workspace.

### CI
- CI run 50776709622, commit 2a63d4dfd219001fe989124de4fa8c95cc83e388: SUCCESS — npm ci, testes unitários, E2E de autenticação, TypeScript, ESLint e build de produção.
- O commit posterior 0043c9887adf8788cb7947abf94b2d730b045c51 integra o dashboard no workspace. A validação desse HEAD tem de ser confirmada separadamente; não extrapolar o sucesso do commit anterior.

### Limites da validação funcional
- O estado real de Auth confirma as três contas conhecidas e a atribuição global exclusiva à conta indicada para super administrador.
- Não foi possível estabelecer sessões autenticadas das contas a partir do MCP; não foram pedidos nem recolhidos passwords, tokens ou cookies.
- A base de dados confirmou RLS forçado em negócios, memberships e settings, mas a consulta directa ao SQL Editor não reproduz o contexto JWT de uma sessão PostgREST. Assim, a criação real de negócio, CRUD, reservas e isolamento cruzado continuam sem prova de ponta a ponta.
- O endpoint de dashboard só lê dados do negócio activo; a sua execução autenticada ainda precisa de teste funcional.
- Nenhum deploy ou merge foi realizado.

## Terceira continuação — reparação de criação de negócio e segurança multi-tenant

### Causa identificada e reparada
- Os logs Postgres registavam repetidamente `new row violates row-level security policy for table "businesses"` durante o RPC de criação de negócio.
- A implementação anterior era `SECURITY INVOKER` e tentava inserir directamente na tabela `businesses`, sujeita à política RLS. A transacção de bootstrap cria ainda membership, settings e evento de auditoria; o cliente autenticado não deve receber privilégios directos de escrita nessas tabelas.
- Criada a função interna `private.create_business(text,text,text)` como `SECURITY DEFINER`, com `search_path=pg_catalog`, validação de `auth.uid()`, nome e tipo. O wrapper público `public.create_business` permanece `SECURITY INVOKER` e apenas delega na função privada. Execução concedida apenas a authenticated, sem permissões anon/public.
- Migration aplicada no Supabase: `20261221102836_repair_create_business_rls_bootstrap`.
- O RPC foi testado sob role authenticated com JWT subject das duas contas clientes, dentro de transacção revertida.

### Teste multi-tenant transaccional
- Conta A: cria negócio de teste, vê o próprio negócio, não vê o negócio da conta B, e só vê a sua membership/settings.
- Conta B: cria negócio de teste, vê o próprio negócio, não vê o negócio da conta A, e só vê a sua membership/settings.
- Todos os registos de teste foram revertidos com `ROLLBACK`; nenhum negócio de teste foi persistido.
- A função global de super administrador devolveu true para a conta administrativa; contas clientes foram verificadas como false. A consulta final da conta B devolveu false; a verificação A/admin foi feita em execução separada, com resultado verdadeiro para admin.
- Estes são testes SQL com role/JWT simulados dentro da base de dados, não substituem E2E PostgREST/browser com sessões reais independentes.

### Repositório e testes
- Adicionada migration de reparação ao repositório.
- O contrato SQL de segurança passou a verificar a implementação privada SECURITY DEFINER e o wrapper público SECURITY INVOKER.
- Removido ficheiro de migration global-admin duplicado e não aplicado, evitando colisão de timestamp/versão.
- CI run `50781326024` para o commit `778f15bbfecf51c8720e4828270244fac16f20a1` passou unit tests, Playwright E2E simulado, TypeScript e ESLint; build estava em execução quando a consulta foi feita. Os commits posteriores do contrato SQL e limpeza de migration precisam de CI próprio.
- Nenhum deploy ou merge foi realizado.

## Quarta continuação — least privilege no registo de negócios

- A revisão do baseline remoto revelou que a migration histórica `20261220164552` ainda concedia INSERT/UPDATE directos em `public.businesses`, apesar da criação já ter sido migrada para o RPC.
- Aplicada migration remota `20261221111500_revoke_direct_business_writes`: removidos INSERT/UPDATE/DELETE/TRUNCATE/REFERENCES/TRIGGER directos a `anon` e `authenticated`; mantido SELECT autenticado; execução do RPC público e da implementação privada limitada a authenticated.
- Verificação de privilégios após aplicação: direct INSERT=false, UPDATE=false, DELETE=false; RPC authenticated=true; RPC anon=false.
- Smoke test de criação através do RPC, sob role authenticated e subject da conta cliente A, passou; transacção revertida. Nenhum registo de teste persistiu.
- O ficheiro da migration foi incluído nesta branch. A alteração remota foi aplicada e está registada no histórico Supabase.
- A execução CI `50782753410` no commit `10240fefa90b3efdcd28cd07ad866fc9cd781625` terminou SUCCESS (incluindo build). A migration e este registo foram adicionados depois; a validação do HEAD mais recente está em curso.
- Nota de repositório: a migration foi inicialmente criada no branch por omissão por omissão de parâmetro da ferramenta; o ficheiro foi imediatamente removido desse branch. A branch de trabalho contém a migration; não foi feito merge nem deploy.

## Quinta continuação — integridade de transições de reservas e contrato de segurança RPC

### API de reservas
- Implementado `lib/core/reservation-transition.ts` com matriz explícita de transições: pending → confirmed/cancelled; confirmed → completed/cancelled; estados cancelled/completed terminais.
- A API PATCH agora valida UUID, payload exacto, estado actual e transição permitida. A actualização inclui o estado anterior no filtro, evitando que dois pedidos concorrentes sobrescrevam silenciosamente uma transição já efectuada.
- Respostas distinguem payload inválido (422), reserva não encontrada (404) e conflito/estado alterado em concorrência (409).
- Adicionados testes unitários para transições permitidas, saltos inválidos, reabertura e estados desconhecidos.

### Contrato de segurança Supabase
- Expandido `supabase/tests/rentflow_core_security_contract.sql` para verificar privilégios e fronteiras SECURITY DEFINER/INVOKER dos RPCs de criação de negócio, criação de reserva e verificação de super administrador.
- Verificada a base remota: escrita directa em businesses por authenticated=false; execução dos RPCs públicos por authenticated=true e anon=false.
- Confirmado que o schema private não tem USAGE para anon e tem USAGE para authenticated, conforme a fronteira de wrappers invoker.
- Security Advisor apenas devolveu o aviso previamente aceite de protecção nativa contra palavras-passe comprometidas desactivada; não foi alterada a configuração.

### CI
- HEAD actual: `de5cff9bbcc34b4d53c357d3b0379275ec9df4db`.
- Run `50784451354` foi criado para o HEAD actual e estava pending no momento da consulta; run `50784354699` para o commit imediatamente anterior ainda estava in_progress. O resultado de CI para o HEAD actual deve ser confirmado antes de considerar a intervenção validada.
- Nenhum deploy ou merge foi efectuado.
- E2E com duas sessões reais independentes ainda não foi possível executar através destas ferramentas: não foi criada nem utilizada qualquer credencial, sessão ou conta artificial.

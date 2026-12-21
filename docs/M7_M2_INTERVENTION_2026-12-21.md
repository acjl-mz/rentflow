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

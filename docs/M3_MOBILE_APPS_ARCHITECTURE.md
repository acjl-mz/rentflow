# M3 — Arquitectura das aplicações móveis

**Estado em 24-12-2026:** base Expo implementada com variantes Business e Customer; percursos iniciais de autenticação/workspace e portal seguro do locatário implementados. Ainda não existem builds instaláveis nem validação em dispositivos físicos.  
**Produto:** RentFlow Business App (locador) e RentFlow Customer App (locatário).

## 1. Decisão arquitectural proposta

Usar **React Native + Expo** para Android e iOS, com duas experiências de aplicação no mesmo monorepo e partilha de componentes/utilitários quando apropriado. O backend continua a ser o RentFlow Core e Supabase existentes; não criar um segundo backend nem duplicar regras de negócio.

A aplicação web actual permanece como Business Web e portal web do locatário.

## 2. Business App — Locador

- Login Supabase Auth e selecção de negócio activo.
- Dashboard operacional resumido.
- Frota, disponibilidade e reservas.
- Aprovar/rejeitar pedidos de extensão.
- Consulta de clientes e contratos.
- Registar entrega/devolução, quilometragem, combustível e checklist.
- Capturar e carregar fotografias/PDF como evidências.
- Registar incidentes.
- Consultar situação de garantia/caução, sem movimentar fundos.
- Abrir/partilhar acesso seguro do locatário.
- Notificações push numa fase posterior, sem depender do envio externo adiado.

## 3. Customer App — Locatário

- Entrada inicial através do link seguro existente, sem exigir instalação.
- Associação opcional a uma conta Supabase Auth, após desenho de identidade do cliente.
- Consulta de contrato e condições.
- Consulta de registos de entrega/devolução e evidências.
- Pedido de revisão do registo.
- Consulta do histórico de revisões.
- Submissão de evidências e documentos, quando autorizado.
- Histórico de alugueres, quando a identidade do cliente estiver validada.

A aplicação não deve exigir instalação para o fluxo básico; o portal web existente continua a funcionar como fallback.

## 4. Segurança e dados

- Sessões e tokens armazenados em armazenamento seguro nativo.
- Nunca colocar service-role keys nas aplicações.
- Usar APIs/RPCs já protegidas por sessão e papel de negócio.
- Respeitar isolamento multi-tenant.
- Uploads directos apenas para bucket privado e com as mesmas validações de tipo/tamanho/hash.
- Customer App recebe apenas dados associados ao locatário autenticado ou ao link temporário validado.
- Sem dados de outro negócio ou cliente em cache partilhada.
- Logout limpa sessão local; tokens temporários não são convertidos em sessão permanente sem consentimento.

## 5. Estado da implementação móvel (24-12-2026)

- Monorepo Expo com variantes de build Business e Customer, identificadores de pacote e esquemas próprios.
- Business App: autenticação Supabase, carregamento de memberships activas, selecção de negócio e resumo RLS de viaturas, reservas e contratos.
- Customer App: entrada por token/link seguro, abertura por deep link `rentflow-customer://rental/<token>`, consulta do contrato, inspecções, histórico de revisões, abertura de evidências privadas, pedido de revisão e submissão de fotografias adicionais (câmara/galeria) através da API existente.
- O token temporário permanece apenas em memória; links HTTPS só são aceites quando pertencem à origem HTTPS configurada. Não há conversão automática para sessão Auth.
- CI M3 valida parsing/origens, TypeScript móvel e exportação Android das duas variantes.
- Upload nativo de evidências do locatário: implementado por endpoint token-scoped, validação de assinatura JPEG/PNG, limite de 4 MB, hash SHA-256, Storage privado e associação auditável à ligação temporária. A migration correspondente permanece apenas na branch até autorização de aplicação remota.
- Ainda não implementados: operações de frota/reservas/contratos na Business App, upload nativo de evidências pelo locador, notificações push, builds instaláveis e testes físicos Android/iOS. Sessões reais e aceitação transversal permanecem no M7.

## 6. Entrega técnica

1. Monorepo Expo com projectos Business e Customer.
2. Configuração de ambientes dev/staging/production sem segredos no bundle.
3. Biblioteca comum de Supabase e tipos API.
4. Navegação e autenticação.
5. Funcionalidades operacionais Business.
6. Funcionalidades Customer e ligação profunda para links temporários.
7. Upload/câmara e permissões móveis.
8. Testes unitários, de navegação e integração.
9. Builds Android e iOS; distribuição interna antes de lojas.
10. Publicação nas lojas só após revisão de privacidade, termos e aceitação M7.

## 7. Dependências e limites

- Definir identificadores de pacote, nome de loja, ícones e identidade visual.
- Configurar credenciais de assinatura Android/iOS em ambiente seguro.
- Confirmar contas de publicação e política de privacidade.
- Push notifications externas ficam adiadas conforme decisão do responsável.
- Sessões reais e testes ponta a ponta ficam centralizados no M7.

**Nota:** a escolha Expo permite partilhar a base de código entre Android e iOS. Não se declara qualquer app móvel entregue até haver builds instaláveis e testes de dispositivo aprovados.


## 8. Auditoria de reutilização do RentFlow Core — 24-12-2026

### Resultado

A arquitectura está **parcialmente desacoplada**, mas ainda não oferece uma camada de aplicação partilhada que permita a todas as interfaces consumir os mesmos contratos de forma uniforme.

**O que já é reutilizável:**
- As regras persistentes e transaccionais relevantes estão maioritariamente protegidas no PostgreSQL/Supabase, através de RLS, RPCs e constraints.
- A Business Web usa endpoints em `app/api/core/*` para os fluxos operacionais; esses endpoints aplicam sessão, negócio activo, permissões e validação antes de chamar consultas/RPCs.
- A Customer Web e Customer App usam o portal token-scoped existente para consultar contrato, inspecções, revisões e evidências. O Customer App usa o mesmo endpoint público seguro e o endpoint de upload adicional.
- Existem utilitários de domínio partilháveis em `lib/core/*`, por exemplo validação operacional, transições de reserva, permissões e validação de pedidos.

**O que ainda não está suficientemente desacoplado:**
- A Business App móvel faz consultas directas a `business_memberships`, `vehicles`, `reservations`, `rental_contracts` e `rental_vehicle_inspections`, e invoca RPCs/Storage directamente. Isto reutiliza RLS/RPCs na base de dados, mas não reutiliza os contratos HTTP da Business Web.
- Os endpoints `app/api/core/*` usam a sessão SSR/cookies do Next.js e o negócio activo do contexto web. A autenticação nativa Expo usa sessão Supabase nativa; não se deve presumir que consegue chamar esses endpoints sem uma camada de autenticação Bearer validada no servidor.
- A lógica de validação e orquestração ainda está distribuída entre route handlers, componentes Web e a aplicação móvel. Não existe, neste momento, um pacote de aplicação/serviços independente do Next.js e do React Native.
- A tela móvel principal concentra múltiplos fluxos num único ecrã/componente. Isto não impede reutilização do backend, mas aumenta o custo de evolução da interface.

### Decisão de arquitectura para a sequência de execução

1. **Não reconstruir o RentFlow Core.** Preservar schema, RLS, RPCs, constraints e regras já implementadas.
2. **Tratar os endpoints `/api/core/*` e os endpoints token-scoped como contratos de produto**, não como lógica exclusiva da Web.
3. Antes de ligar novos fluxos Business Mobile aos endpoints Web, introduzir e testar autenticação nativa segura por Bearer token, resolução do negócio activo e autorização no servidor. Não aceitar IDs de negócio enviados pelo cliente como prova de autorização; não expor service-role no bundle.
4. Extrair, por domínio, validação e orquestração sem dependência de Next.js para serviços de aplicação partilháveis. Os route handlers Web e os adaptadores móveis devem chamar os mesmos serviços/RPCs, sem duplicar regras.
5. Manter as decisões transaccionais/financeiras no backend e na base de dados. Nenhuma interface calcula valores financeiros definitivos.

### Ordem de entrega revista

- **M3 — Web primeiro:** consolidar Business Web e Customer Web para contratos, modelos/versões, emissão, acesso seguro, entrega/devolução, evidências, revisões, ocorrências e garantias opcionais. Corrigir lacunas funcionais no domínio/Core antes de expandir ecrãs móveis.
- **M3 — integração móvel:** manter o código Expo já desenvolvido; completar primeiro a fronteira de autenticação/API e os contratos partilhados. Depois ligar os percursos móveis existentes ao mesmo Core, sem reimplementar regras.
- **M4 — pagamentos recebidos:** construir o domínio de cobranças, comprovativos, validação, C2B/simulador, distribuição e reconciliação no backend; entregar a experiência Business Web sobre esses contratos. Só depois acrescentar vistas/acções móveis necessárias.
- **M5 — carteira e liquidação:** construir ledger, beneficiários, estados, processamento simulado, falhas e reconciliação no backend; Business Web como superfície operacional principal; mobile consome os mesmos contratos.
- **M6 — microgestão e comercialização:** despesas, rentabilidade, relatórios, BI, licenciamento e permissões comerciais no Core/API e Business Web; mobile recebe indicadores resumidos sem lógica duplicada.
- **M7 — transversal:** executar E2E, segurança, sessões reais, isolamento multi-tenant, regressão, dispositivos, compatibilidade, acessibilidade e aceitação final. M7 não substitui os testes próprios dos domínios.

### Critérios de reutilização obrigatórios por fluxo

Um fluxo só será considerado reutilizável entre Web e Mobile quando:
- o contrato de entrada/saída e os estados forem documentados e versionados;
- autenticação e contexto do negócio forem resolvidos no servidor;
- permissões e isolamento forem aplicados no servidor/RLS;
- validação, transições e cálculos definitivos não residirem na interface;
- o mesmo caso de uso/RPC puder ser exercido por ambas as interfaces;
- testes de contrato provarem respostas, erros e negação de acesso.

**Conclusão:** a estratégia de núcleo único é viável e já parcialmente praticada, mas não está concluída na camada de aplicação/API. A decisão de adiar a expansão visual mobile é tecnicamente fundamentada; não significa descartar a aplicação móvel nem adiar a definição dos seus contratos.

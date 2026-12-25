# M3 — Arquitectura das aplicações móveis

**Estado em 25-12-2026:** variantes Expo Business e Customer integradas com a Core API e com os fluxos operacionais M3 implementados: frota e clientes (registo/edição), reservas e extensões, modelos e emissão de contratos, ocorrências, inspecções, revisões e evidências privadas. Permanecem fora do fecho funcional M3 as builds instaláveis, publicação e validação em dispositivos físicos, bem como notificações push.  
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
- Registar incidentes associados a contratos emitidos, com selecção do contrato em vez de introdução manual de identificadores.
- Consultar situação de garantia/caução, sem movimentar fundos.
- Criar, partilhar novamente, abrir e revogar ligações temporárias do locatário; as acções de ligação têm estado de carregamento independente do fluxo de inspecções.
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
- Business App: autenticação Supabase, memberships activas, selecção de negócio, resumo operacional, registo de viaturas, consulta e transição de reservas, gestão de clientes (registo, consulta e edição), selecção de modelos publicados e emissão de contratos, registo/gestão de ocorrências com associação a contratos emitidos, consulta de inspecções, registo de entrega/devolução, revisão final, upload nativo de evidências pelo locador e gestão de ligações seguras do locatário.
- Customer App: entrada por token/link seguro, abertura por deep link `rentflow-customer://rental/<token>`, consulta do contrato, inspecções, histórico de revisões, abertura de evidências privadas, pedido de revisão e submissão de fotografias adicionais (câmara/galeria) através da API existente.
- O token temporário permanece apenas em memória; links HTTPS só são aceites quando pertencem à origem HTTPS configurada. Não há conversão automática para sessão Auth.
- CI M3 valida parsing/origens, TypeScript móvel e exportação Android das duas variantes. A execução no commit `1671904a85a11e97364bc53d09531b5f706916d5` passou integralmente (GitHub Actions run `51565101153`), incluindo testes M3, TypeScript, ESLint, build Web, TypeScript móvel e exportação Android Business/Customer.
- Upload nativo de evidências do locatário: implementado por endpoint token-scoped, validação de assinatura JPEG/PNG, limite de 4 MB, hash SHA-256, Storage privado e associação auditável à ligação temporária. A migration correspondente foi aplicada ao Supabase remoto e validada pelo contrato SQL M3.
- Fora do âmbito de fecho funcional M3: remoção de clientes, remoção avançada de viaturas/documentação da viatura, notificações push, builds instaláveis e testes físicos Android/iOS. O M3 inclui registo/edição de clientes e viaturas, reservas, extensões, emissão de contratos, ocorrências, inspecções e evidências. Sessões reais e aceitação transversal E2E permanecem centralizadas no M7.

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


**Regra de integração:** as operações de alteração de reserva e extensões devem manter o mesmo contrato de autenticação Bearer e contexto de negócio da Core API, com testes de contrato por endpoint. Nenhuma interface móvel deve recorrer a cookies da sessão Web ou contornar a autorização do servidor.


## 8. Incremento móvel Business — 25-12-2026

- O formulário de ocorrência passou a carregar os contratos do negócio e permite seleccionar um contrato emitido, eliminando a introdução manual do UUID do contrato. A API continua a validar o contexto do negócio e as permissões.
- A gestão de ligações do locatário passou a usar estado de carregamento independente, permite partilhar novamente ou abrir a ligação criada e apresenta o resultado da revogação devolvido pela API.
- As alterações foram feitas na branch `feat/m3-business-app-core-api`; não houve deploy, build de publicação, merge ou alteração remota de schema.


## 9. Gestão de clientes na Business App — 25-12-2026

- A aplicação móvel carrega a carteira de clientes do negócio através de `GET /api/core/customers`.
- Permite registar clientes com nome, telefone, e-mail, tipo/número de documento e notas.
- Permite seleccionar um cliente existente, editar os seus dados e guardar através de `PATCH /api/core/customers`.
- O formulário utiliza as validações e permissões já existentes na Core API; os dados são sempre consultados/alterados no contexto do negócio activo. Não foi criada uma segunda regra de negócio no cliente móvel.


## 10. Fluxos E2E operacionais na Business App — 25-12-2026

### Reserva e extensão
- O utilizador consulta viaturas disponíveis e clientes do negócio activo, selecciona os registos e cria uma reserva com recolha/devolução em ISO 8601 com fuso horário.
- A aplicação envia a operação para `POST /api/core/reservations`; preço, dias facturáveis, disponibilidade e conflitos permanecem sob responsabilidade da Core API e da função transaccional `create_reservation`.
- Após criação, a lista é recarregada a partir do servidor. A reserva confirmada expõe o histórico de pedidos de extensão, criação de novo pedido e decisão aprovar/rejeitar segundo permissões devolvidas pela API.
- A decisão usa `PATCH /api/core/reservation-extensions/[extensionId]`, que invoca a função transaccional do domínio; a interface não altera directamente datas, preços ou estado de reserva.
- Erros de validação, conflitos e permissões são apresentados sem simular sucesso local.

### Gestão de clientes
- O fluxo móvel de registo/edição consulta e actualiza a carteira do negócio através da Core API, mantendo validação e autorização centralizadas.


## 11. Gestão de frota móvel — 25-12-2026

- A lista de frota permite abrir uma viatura existente e editar os campos principais, mantendo a matrícula, marca, modelo, ano, tarifa e estado operacional.
- O formulário passou a capturar também cor, transmissão, combustível, lugares e notas, usando os campos e validações já suportados por `POST/PATCH /api/core/vehicles`.
- O estado operacional pode ser alterado entre disponível, manutenção e inactiva; a opção alugada continua a ser controlada pelo ciclo de reservas e não é atribuída manualmente na aplicação.
- Depois de guardar, a aplicação volta a consultar a frota persistida. As permissões de gestão continuam centralizadas na Core API.
- A funcionalidade foi integrada na branch `feat/m3-business-app-core-api`; não foi aplicada qualquer alteração remota de schema nem executada publicação.


## 12. Reconciliação de estado — 25-12-2026

- A migration de upload Customer `20261224100000_m3_customer_evidence_upload` está aplicada no Supabase remoto; não está apenas na branch.
- A migration de rate limiting QR também está aplicada no remoto. A função limitada é executável apenas por `service_role`; a API pública deve chamar a camada de servidor, nunca conceder execução SQL directa a `anon`.
- O contrato SQL M3 completo foi executado novamente sem excepções após correcção dos grants.
- O estado de builds instaláveis, publicação em lojas e testes físicos não se confunde com exports Android de CI; estes itens continuam fora da aceitação funcional M3/M7 conforme definido.

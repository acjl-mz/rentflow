# RENTFLOW
## Documento consolidado de visão, produto, modelo de negócio e arquitectura

**Versão:** 2.0 — Dezembro de 2026  
**Entidade promotora:** ALINVEST  
**Mercado inicial:** Moçambique  
**Estado:** Visão consolidada e decisões de produto aprovadas

---

# 1. Visão geral

O **RentFlow** é uma plataforma digital de gestão, microgestão, controlo financeiro e protecção de negócios de aluguer de viaturas.

A solução integra gestão operacional, frota, clientes, reservas, contratos, pagamentos, distribuição financeira, liquidação, controlo de riscos e inteligência de negócio numa única plataforma.

O RentFlow destina-se inicialmente a:

- Proprietários particulares com uma ou várias viaturas para aluguer.
- Pequenas e médias empresas de rent-a-car.
- Operadores de aluguer com estruturas operacionais mais desenvolvidas.

O mercado inicial é Moçambique, com foco de entrada em Maputo e Matola.

A proposta central é permitir que um proprietário ou operador consiga controlar o seu negócio de aluguer de viaturas, desde a aquisição e gestão de clientes até à rentabilidade de cada veículo, sem depender de processos dispersos, registos manuais ou sistemas independentes.

## 1.1. Definição institucional

> RentFlow é uma plataforma de gestão, microgestão e protecção de negócios de aluguer de viaturas, que integra gestão operacional, contratos, pagamentos, distribuição financeira e inteligência de negócio numa única solução digital.

## 1.2. Posicionamento

O RentFlow não é apenas um sistema de reservas ou de controlo de frota. É um instrumento de gestão do negócio de aluguer.

A sua diferenciação assenta em quatro pilares:

1. **Gestão:** frota, clientes, reservas, contratos e operações.
2. **Mobilidade:** aplicações para locadores e locatários, complementadas por uma plataforma web.
3. **Segurança:** identificação, legitimidade documental, evidências e gestão de ocorrências.
4. **Finanças e inteligência:** cobranças, distribuição, liquidação, reconciliação, rentabilidade e relatórios.

---

# 2. Modelo de produto: três experiências integradas

O RentFlow terá três interfaces distintas, partilhando um único núcleo funcional e uma única estrutura de dados.

## 2.1. RentFlow Business Web — Locador

É o centro de comando do negócio.

Deverá permitir uma gestão aprofundada, administrativa, financeira e estratégica.

Principais funcionalidades:

- Dashboard executivo.
- Gestão de viaturas e documentação.
- Gestão de clientes.
- Reservas e calendário de disponibilidade.
- Gestão de extensões e cancelamentos.
- Contratos e arquivo documental.
- Entregas e devoluções.
- Cobranças e pagamentos.
- Reconciliação financeira.
- Carteira contabilística do locador.
- Registo de despesas.
- Rentabilidade por viatura.
- Relatórios e Business Intelligence.
- Gestão de subscrições e configurações.

## 2.2. RentFlow Business App — Locador

É a extensão móvel da plataforma empresarial.

Não deverá ser apenas uma aplicação de consulta. Deve permitir executar as principais operações do negócio fora do escritório.

Funcionalidades:

- Dashboard resumido.
- Consulta da frota e disponibilidade.
- Aprovação e acompanhamento de reservas.
- Consulta de clientes e contratos.
- Confirmação de entregas e devoluções.
- Recolha de fotografias e evidências.
- Registo de despesas.
- Registo de ocorrências.
- Acompanhamento de cobranças e pagamentos.
- Consulta de valores calculados e liquidações.
- Notificações de atrasos e riscos.
- Indicadores financeiros essenciais.

## 2.3. RentFlow Customer App — Locatário

É a aplicação gratuita destinada à pessoa que aluga a viatura.

Deve ser simples, intuitiva e orientada para as tarefas do aluguer.

Funcionalidades:

- Registo e identificação.
- Submissão de documentos.
- Consulta de reservas.
- Consulta e confirmação de contratos.
- Consulta de condições e valores.
- Pagamentos e submissão de comprovativos.
- Pedidos de extensão.
- Confirmação de entrega e devolução.
- Submissão de fotografias e evidências.
- Notificações.
- Histórico de alugueres.

Deve ser possível iniciar o relacionamento com o locatário através de um link seguro enviado pelo locador, sem obrigar à instalação imediata da aplicação.

## 2.4. Princípio de integração

As três interfaces partilham:

- RentFlow Core.
- Base de dados central.
- Regras de negócio.
- Autenticação e permissões.
- Motor financeiro.
- Sistema de notificações.
- Auditoria e histórico.

Não devem existir três sistemas independentes.

---

# 3. Âmbito funcional

O RentFlow será organizado em dez domínios funcionais.

## 3.1. Identidade, utilizadores e segurança

- Registo e autenticação.
- Autenticação por telefone e outros métodos suportados.
- Perfis de locadores e locatários.
- Gestão de sessões.
- Recuperação de acesso.
- Multi-tenant.
- Isolamento dos dados por negócio.
- Permissões e controlo de acesso.
- Auditoria de operações relevantes.

## 3.2. Gestão de viaturas

Cada viatura deverá possuir um registo próprio, contendo, conforme aplicável:

- Matrícula.
- Marca e modelo.
- Ano.
- VIN/chassis.
- Fotografias.
- Documentação.
- Proprietário legal.
- Autorização de representação, quando aplicável.
- Estado operacional.
- Disponibilidade.
- Histórico de alugueres.
- Histórico de despesas e ocorrências.

## 3.3. Clientes, reservas e alugueres

- Registo de clientes.
- Histórico de relacionamento.
- Criação de reservas.
- Calendário de disponibilidade.
- Períodos de aluguer.
- Extensões.
- Cancelamentos.
- Acompanhamento de estados.
- Associação entre locador, locatário, viatura e contrato.

## 3.4. Contratos e documentação

- Geração de contratos.
- Modelos profissionais.
- Personalização com identidade visual.
- Associação entre viatura e locatário.
- Condições de aluguer.
- Arquivo documental.
- Consulta e confirmação pelo locatário.
- Histórico de versões e alterações.

## 3.5. Entregas, devoluções e evidências

- Registo da entrega.
- Registo da devolução.
- Fotografias.
- Quilometragem.
- Nível de combustível.
- Acessórios e equipamentos.
- Estado da viatura.
- Data e hora.
- Confirmação das partes.
- Registo de divergências.

A recolha de evidências deve fazer parte do processo normal de entrega e devolução.

## 3.6. Pagamentos e cobranças

- Cobranças de alugueres.
- Pagamentos por M-Pesa.
- Transferências bancárias.
- Submissão de comprovativos.
- Validação de pagamentos.
- Pagamentos de garantias, quando exigidas.
- Cobranças de extensões e adicionais.
- Histórico financeiro por contrato.
- Notificações de vencimento e atraso.

## 3.7. Carteira contabilística do locador

A carteira será um painel contabilístico que apresenta:

- Valores calculados.
- Valores por liquidar.
- Valores em processamento.
- Valores liquidados.
- Valores com falhas.
- Comissões e deduções aplicáveis.
- Histórico de movimentos.

Não deverá ser apresentada como uma carteira electrónica ou serviço de custódia de dinheiro electrónico.

## 3.8. Distribuição e liquidação financeira

O RentFlow terá um motor central para calcular, registar e acompanhar os valores devidos aos diferentes beneficiários.

A arquitectura aprovada é o **Modelo B**, descrito na secção financeira deste documento.

## 3.9. Protecção e gestão de ocorrências

O produto deverá permitir registar e acompanhar riscos associados à viatura, ao cliente e à execução do contrato.

O âmbito proposto para o RentFlow Vehicle Protection inclui:

- Verificação documental do locatário.
- Verificação da legitimidade da viatura.
- Registo da propriedade ou autorização de representação.
- Certificado digital e QR Code de consulta.
- Registo de contratos e relações de aluguer.
- Alertas de atrasos e situações de risco.
- Registo de ocorrências.
- Preservação de evidências.
- Histórico de verificações.

O QR Code não substitui documentos oficiais nem constitui prova autónoma de propriedade. As verificações externas e integrações institucionais dependerão de acordos e permissões adequadas.

**Estado:** proposta estratégica de âmbito a formalizar como decisão de implementação.

## 3.10. Relatórios e Business Intelligence

- Receitas por período.
- Despesas por período.
- Rentabilidade por viatura.
- Utilização da frota.
- Taxa de ocupação.
- Períodos de inactividade.
- Cobranças em atraso.
- Histórico dos alugueres.
- Desempenho operacional.
- Exportação de relatórios financeiros.

---

# 4. Modelo financeiro e de liquidação

## 4.1. Decisão aprovada: Modelo B

O modelo de liquidação do RentFlow será baseado na recepção inicial dos pagamentos no fluxo/conta de liquidação da ALINVEST, seguida do cálculo e da liquidação dos valores devidos aos locadores.

O fluxo será:

1. O locatário efectua o pagamento.
2. O pagamento é recebido através do mecanismo C2B ou de outro canal suportado.
3. Os fundos entram no fluxo/conta de liquidação da ALINVEST.
4. O RentFlow identifica a cobrança e associa-a à reserva ou contrato.
5. O motor financeiro calcula os valores devidos aos beneficiários.
6. O sistema regista a distribuição.
7. O RentFlow instrui a liquidação ao locador através de B2C, quando aplicável.
8. O sistema confirma o resultado e executa a reconciliação.

## 4.2. Separação dos três objectos financeiros

A arquitectura deve distinguir três objectos:

**A. Cobrança**

Representa o valor que o locatário deve pagar e o pagamento efectivamente recebido.

**B. Distribuição**

Representa o cálculo do valor devido a cada beneficiário, de acordo com as regras comerciais e contratuais.

**C. Liquidação**

Representa a execução do pagamento ao beneficiário e a respectiva confirmação.

Esta separação é essencial para garantir rastreabilidade, controlo e reconciliação.

## 4.3. Integração M-Pesa

A arquitectura deverá contemplar:

- C2B para recepção de pagamentos.
- B2C para liquidação aos locadores.
- Referências únicas de transacção.
- Associação entre pagamento, reserva e contrato.
- Controlo de duplicações.
- Confirmação de transacções.
- Tratamento de falhas.
- Registo de tentativas.
- Reconciliação automática.
- Auditoria.

Os segredos e credenciais da integração devem permanecer exclusivamente no backend.

## 4.4. Transferências bancárias

O sistema deverá permitir pagamentos por transferência bancária.

O processo será:

1. O locatário recebe os dados bancários aplicáveis.
2. Efectua a transferência.
3. Submete o comprovativo.
4. O sistema regista o comprovativo como pendente de validação.
5. O locador valida os pagamentos que recebe directamente.
6. A confirmação é associada à reserva ou contrato.

A submissão de um comprovativo não significa que o pagamento esteja confirmado.

A ALINVEST valida apenas pagamentos que lhe sejam devidos. Não intervém na validação de pagamentos privados entre locador e locatário.

## 4.5. Estados financeiros

O sistema deverá suportar estados distintos para cobranças, distribuição e liquidação.

Estados de cobrança:

- Por pagar.
- Comprovativo submetido.
- Em verificação.
- Confirmado.
- Rejeitado.
- Cancelado.
- Expirado.

Estados de liquidação:

- Calculado.
- A liquidar.
- Em processamento.
- Liquidado.
- Falhado.
- Em reconciliação.

Devem existir mecanismos de controlo de reprocessamento, prevenção de duplicações e registo de reversões ou reembolsos, quando suportados.

## 4.6. Carteira contabilística

A carteira do locador deve apresentar os movimentos e a posição financeira do negócio.

Não deverá prometer disponibilidade imediata de fundos se a liquidação ainda não ocorreu.

A interface deve distinguir claramente:

- Valor calculado.
- Valor a liquidar.
- Valor em processamento.
- Valor liquidado.
- Valor em falha ou reconciliação.

## 4.7. Remoção da taxa MP07

A taxa por Cash-Out identificada como MP07 foi removida do catálogo de receitas.

A funcionalidade de liquidação continua a existir.

Eventuais custos cobrados pelo prestador de pagamentos não devem ser confundidos com uma taxa própria do RentFlow.

## 4.8. Dependências de conformidade

A aprovação do Modelo B é uma decisão de arquitectura do produto.

A operação com fundos reais depende de confirmação formal da Vodacom e da validação do enquadramento regulatório aplicável, incluindo, quando necessário, consulta ao Banco de Moçambique ou a um parceiro autorizado.

Devem ser confirmados:

- Titularidade e natureza da conta de liquidação.
- Admissibilidade da recepção de pagamentos de terceiros.
- Condições de utilização do C2B.
- Condições de utilização do B2C.
- Pagamentos a múltiplos beneficiários.
- Identificação dos locadores como beneficiários.
- Requisitos de reconciliação e prestação de contas.

A arquitectura não deverá ser descrita como custódia ou carteira electrónica.

---

# 5. Garantias e cauções

A exigência de garantia será **opcional**.

O locador decide, em cada reserva ou contrato, se exige uma garantia.

Quando exigida:

- O locador define o valor.
- Define as condições aplicáveis.
- O locatário visualiza as condições antes de confirmar.
- A aceitação fica associada ao contrato.
- O pagamento é registado.
- Eventuais deduções são documentadas.
- O encerramento deve registar a devolução, aplicação ou retenção do valor, conforme o contrato.

A aplicação da garantia à última prestação só poderá ocorrer quando estiver expressamente acordada e for juridicamente adequada.

É necessário distinguir caução reembolsável, adiantamento de renda e crédito contratual. A estrutura contratual deverá ser validada por profissional jurídico em Moçambique.

---

# 6. Modelo de receitas

O RentFlow combina receitas transaccionais, serviços premium e licenciamento.

## 6.1. Catálogo de receitas aprovado

O catálogo original contém 34 componentes.

Após as decisões comerciais, a situação é:

| Situação | Quantidade |
|---|---:|
| Aprovados | 20 |
| Rejeitados | 9 |
| Adiados | 4 |
| Removidos | 1 |
| Total | 34 |

Dos 20 componentes aprovados:

- 13 são monetizáveis.
- 7 passam a estar incluídos gratuitamente na licença.

## 6.2. Componentes monetizáveis

**Transaccionais — 5**

- MP01
- MP02
- MP03
- MP04
- MP06

**Serviços premium — 3**

- SV01
- SV04
- SV05

**Gestão de extensões — 1**

- OP01

**Licenciamento — 4**

- SU01
- SU02
- SU03
- SU04

Os preços, percentagens, limites e incidência das comissões permanecem por definir.

## 6.3. Funcionalidades gratuitas incluídas na licença

As seguintes funcionalidades passam a estar incluídas nos planos:

| Código | Funcionalidade |
|---|---|
| SV02 | Pacote de contratos profissionais |
| SV03 | Relatório de rentabilidade por veículo |
| SV06 | Exportação de relatórios financeiros |
| SV07 | Gestão avançada de cobranças em atraso |
| SV09 | Relatórios de histórico dos alugueres |
| SV10 | Personalização de contratos com identidade visual |
| MP08 | Reconciliação financeira avançada |

Estas funcionalidades não serão cobradas individualmente.

## 6.4. Componentes rejeitados

- MP05 — Taxa de conveniência por pagamento.
- SV08 — Notificações SMS adicionais.
- OP02 — Gestão de entregas/recolhas como serviço pago.
- OP03 — Limpeza extraordinária como serviço pago.
- OP04 — Gestão de manutenção/reparações como serviço pago.
- OP05 — Assistência em viagem como serviço pago.
- OP06 — Inspecções avançadas como serviço pago.
- OP07 — Relatório fotográfico profissional como serviço pago.
- OP08 — Gestão de multas/ocorrências como serviço pago.

A rejeição de serviços pagos não elimina funcionalidades operacionais básicas, como fotografias e inspecções de entrega e devolução.

## 6.5. Componentes adiados

- SU05 — Plano anual por volume transaccional.
- SU06 — Suporte prioritário.
- SU07 — Integrações empresariais especiais.
- SU08 — Relatórios de desempenho premium.

## 6.6. Componente removido

- MP07 — Taxa por Cash-Out.

Não deverá ser reintroduzido no modelo de receitas sem nova decisão expressa.

---

# 7. Licenciamento

O modelo de referência prevê três planos:

**Individual:** destinado a proprietários particulares.

**Professional:** destinado a pequenas empresas de rent-a-car.

**Business:** destinado a operadores de maior dimensão.

Uma licença dá acesso à RentFlow Business Web e à RentFlow Business App.

A RentFlow Customer App será gratuita para os locatários.

A diferenciação dos planos deverá considerar:

- Capacidade de gestão da frota.
- Volume operacional.
- Armazenamento.
- Capacidades adicionais.
- Profundidade de gestão e análise.
- Necessidades empresariais.

Não estão aprovados preços ou limites específicos.

---

# 8. Arquitectura tecnológica

## 8.1. Componentes

**Business Web**
- React / Next.js.

**Business App**
- React Native / Expo.

**Customer App**
- React Native / Expo.

**Backend**
- RentFlow Core API.
- Regras de negócio centralizadas.
- Motor financeiro.
- Integrações externas.

**Dados e serviços**
- Supabase.
- PostgreSQL.
- Supabase Auth.
- Supabase Storage.
- Row Level Security (RLS).

## 8.2. Princípios arquitecturais

- Arquitectura modular.
- Separação entre interfaces e regras de negócio.
- Multi-tenant.
- Isolamento rigoroso dos dados.
- Segurança por defeito.
- APIs reutilizáveis.
- Auditoria de operações financeiras e contratuais.
- Gestão segura de documentos.
- Sincronização entre aplicações.
- Preparação para utilização offline em operações seleccionadas.
- Testes automatizados.
- Protecção de credenciais e segredos.

## 8.3. Arquitectura financeira

O motor financeiro deverá ser centralizado no backend.

Deverá manter registos separados para:

- Cobranças.
- Distribuições.
- Liquidações.
- Comissões.
- Movimentos contabilísticos.
- Reconciliações.
- Falhas e reprocessamentos.

As interfaces não devem calcular ou alterar directamente os valores financeiros definitivos.

---

# 9. Roadmap de desenvolvimento

O projecto será desenvolvido em sete milestones.

## M1 — Fundação e RentFlow Core

**Âmbito de fecho revisto por decisão expressa do responsável em 20-12-2026.** Este milestone fecha a fundação técnica e estrutural do RentFlow Core, sem declarar como concluídos os fluxos de autenticação e workspace que ainda não foram validados com sessões reais.

- Estrutura do projecto e pipeline de validação.
- Schema central inicial e estrutura de dados.
- RLS activo e forçado nas tabelas centrais, com políticas base.
- Auditoria e triggers centrais.
- RentFlow Core API e barreiras de autenticação para pedidos anónimos.
- Preparação estrutural das três interfaces.
- Lockfile, instalação determinística e CI automatizado aprovado.

**Estado:** concluído a 100% dentro deste âmbito revisto. As validações funcionais reais explicitamente transferidas permanecem pendentes nos milestones de destino.

## M2 — Business Web e gestão operacional

M2 inicia a implementação da experiência Business Web e das capacidades operacionais previstas. As entregas funcionais transferidas do M1 foram integralmente atribuídas ao M7 e não constituem escopo herdado pelo M2.

- Dashboard.
- Gestão de frota.
- Documentação.
- Clientes.
- Reservas.
- Disponibilidade.
- Extensões.
- Gestão operacional.

## M3 — Contratos, aplicações e protecção

- Contratos.
- Modelos documentais.
- Business App.
- Customer App.
- Entregas e devoluções.
- Evidências.
- Garantias opcionais.
- QR e verificações essenciais.
- Gestão de ocorrências.

A Business App e a Customer App deverão ser preparadas desde M1 e desenvolvidas progressivamente, não apenas nesta fase.

## M4 — Pagamentos e reconciliação

- M-Pesa C2B.
- Transferências bancárias.
- Comprovativos.
- Validação.
- Cobranças.
- Motor de cálculo.
- Distribuição financeira.
- Reconciliação.

## M5 — Carteira contabilística e liquidação

- Painel financeiro do locador.
- Estados de liquidação.
- M-Pesa B2C.
- Verificação de beneficiários.
- Processamento de pagamentos.
- Tratamento de falhas.
- Auditoria.
- Reconciliação de liquidações.

## M6 — Microgestão, BI e comercialização

- Despesas.
- Rentabilidade por viatura.
- Relatórios financeiros.
- Business Intelligence.
- Licenciamento.
- Planos.
- Serviços premium.
- Funcionalidades gratuitas incluídas.

## M7 — Consolidação e lançamento

- Testes integrados.
- Testes de segurança.
- Login real, sessão e logout com Supabase Auth, transferidos do M1.
- Recuperação e redefinição de palavra-passe com validação do fluxo de email, transferidas do M1.
- Perfil, criação/listagem de negócio e negócio activo com sessão real, transferidos do M1.
- Modelo global e atribuição segura de super administrador, transferidos do M1.
- Testes de isolamento multi-tenant com sessões independentes e contas reais, transferidos do M1.
- Testes financeiros.
- Optimização da experiência.
- Validação operacional.
- Preparação de publicação.
- Lançamento.

## Directiva transversal de testes e validação — decisão de 21-12-2026

Por decisão expressa do responsável, todas as actividades de testes intermédios, validação funcional, integração, regressão, segurança e aceitação que estavam distribuídas pelos M1 a M6 ficam centralizadas no M7 — Consolidação e lançamento. Esta reclassificação aplica-se a todos os módulos, sem excepção.

### Responsabilidades dos M1 a M6
- Cada milestone M1–M6 concentra-se na construção e integração das infraestruturas e capacidades funcionais que lhe pertencem.
- Não criar gates de aceitação E2E, campanhas de regressão, ciclos de validação transversal ou tarefas de certificação final dentro dos milestones M1–M6.
- Verificações técnicas locais estritamente necessárias para desenvolver (por exemplo, typecheck, lint, build e testes unitários focados durante uma alteração) podem ser usadas como instrumentos de engenharia, mas não constituem uma actividade de fecho/aceitação do módulo, não devem gerar ciclos intermédios de reporte e não bloqueiam a passagem para o próximo trabalho de infraestrutura, salvo se revelarem uma falha que impeça o próprio desenvolvimento.
- Não duplicar no M1–M6 planos, suites ou evidências que serão executados centralmente no M7.

### Responsabilidade do M7
O M7 passa a ser o único módulo responsável pelo ciclo consolidado de validação final de todos os módulos:
- E2E de ponta a ponta de todos os percursos Business Web, Business App e Customer App, conforme forem implementados.
- Integração entre interfaces, APIs, base de dados, autenticação, Storage e serviços externos.
- Segurança, RLS, isolamento multi-tenant, permissões, sessões, auditoria e controlo de acesso.
- Testes funcionais, negativos, de concorrência, regressão, acessibilidade, compatibilidade e desempenho.
- Testes financeiros, reconciliação, idempotência e tratamento de falhas.
- Validação operacional, evidências, critérios de aceitação, prontidão de publicação e lançamento.
- Consolidação de resultados de todos os módulos numa única matriz de aceitação e num único relatório de fecho.

### Prioridade imediata: infraestrutura de execução E2E sem bloqueios
Antes de retomar ciclos extensos de testes, construir uma plataforma de testes automatizada, repetível e independente de contas, dados ou serviços externos indisponíveis:
1. Ambientes isolados de desenvolvimento/teste, sem mutações acidentais em produção.
2. Provisionamento e limpeza idempotente de dados de teste, tenants, memberships, viaturas, clientes, reservas e documentos.
3. Contas e sessões de teste geridas por mecanismo seguro, sem recolher credenciais humanas, sem utilizar utilizadores artificiais em produção e sem depender de intervenção manual entre cenários.
4. Fixtures e factories tipadas, identificadores determinísticos por execução e reset/seed reproduzíveis.
5. Contratos e simuladores locais para email, Storage, pagamentos e integrações externas, com perfis sandbox; dependências externas reais só entram nos testes específicos de integração autorizados.
6. Ambiente de teste Supabase isolado ou estratégia local/disposable compatível com o plano Free; nunca aplicar migrations destrutivas no projecto de produção.
7. Orquestração de Playwright e API tests, preparação automática de ambiente, health checks, readiness gates, recolha de traces/logs/screenshots e limpeza mesmo em falha.
8. Execução paralela segura, isolamento por worker, retries limitados e diagnóstico automático; retries não podem ocultar falhas determinísticas.
9. CI único, com etapas de infraestrutura e validação final consolidadas no M7, sem criar sucessivos ciclos manuais ou bloquear desenvolvimento por dependências externas.
10. Matriz de cobertura que liga requisitos, cenários E2E, dados, ambiente, evidência e resultado.

A sequência de trabalho imediata passa a ser: primeiro construir e estabilizar esta infraestrutura E2E; depois completar as funcionalidades dos módulos sem campanhas de teste intermédias; por fim executar uma única campanha integrada e abrangente no M7. A reclassificação não declara testes executados nem aumenta percentagens de fecho.

---

# 10. Exclusões e limites do produto

O RentFlow não será, na sua primeira versão:

- Um marketplace público de aluguer de viaturas.
- Uma plataforma de transporte de passageiros.
- Um sistema de gestão de motoristas de transporte.
- Um ERP genérico.
- Uma carteira electrónica generalista.
- Uma plataforma de gestão de terceiros ou convidados com contas operacionais adicionais.
- Um sistema integrado com o INATRO.

O núcleo do relacionamento operacional será o **locador ↔ locatário**.

Integrações institucionais e serviços externos poderão ser avaliados futuramente, mediante acordos e validação.

---

# 11. Riscos e dependências estratégicas

| Tema | Estado | Implicação |
|---|---|---|
| Modelo B de liquidação | Aprovado | Orienta a arquitectura financeira |
| Autorização operacional do fluxo de fundos | Pendente | Necessária antes de operar com fundos reais |
| Integração C2B/B2C | Prevista | Depende de confirmação técnica e contratual |
| Preços e comissões | Por definir | Não implementar valores comerciais presumidos |
| Planos e limites | Por definir | Definir antes da comercialização |
| Contratos e garantias | Validação jurídica pendente | Rever enquadramento em Moçambique |
| Vehicle Protection | Proposta estratégica | Formalizar âmbito antes da implementação integral |
| Integrações institucionais | Futuras | Dependem de acordos e permissões |

---

# 12. Critério de conclusão do produto

O RentFlow deverá ser considerado funcionalmente consolidado quando um locador conseguir:

1. Registar o seu negócio.
2. Registar e gerir viaturas.
3. Registar clientes.
4. Criar e acompanhar reservas.
5. Gerar contratos.
6. Executar entregas e devoluções com evidências.
7. Receber e acompanhar pagamentos.
8. Consultar a distribuição financeira.
9. Acompanhar as liquidações.
10. Registar despesas.
11. Consultar a rentabilidade por viatura.
12. Gerir o negócio pela Web e pela aplicação móvel.

O locatário deverá conseguir:

1. Aceder ao processo de aluguer.
2. Submeter documentos.
3. Consultar e aceitar contratos.
4. Efectuar pagamentos.
5. Acompanhar o aluguer.
6. Pedir extensões.
7. Confirmar entregas e devoluções.
8. Consultar o histórico.

O sistema deverá assegurar que todas as operações relevantes são rastreáveis, seguras e associadas ao respectivo negócio, cliente, viatura e contrato.

---

# 13. Directriz final

O RentFlow deve ser desenvolvido como um **ecossistema digital integrado para a gestão profissional de negócios de aluguer de viaturas**.

A prioridade não é construir funcionalidades isoladas, mas assegurar que todas as áreas operacionais, financeiras e administrativas funcionam de forma coerente.

O núcleo do produto deve garantir:

- Uma única fonte de dados.
- Regras de negócio centralizadas.
- Três experiências integradas.
- Gestão operacional completa.
- Distribuição e liquidação financeira rastreáveis.
- Microgestão e inteligência de negócio.
- Segurança e protecção documental.

O Modelo B de liquidação está aprovado e integra a arquitectura-alvo. A sua operação com fundos reais permanece condicionada à validação externa aplicável.

**Este documento constitui a referência consolidada de visão, produto, modelo de negócio e arquitectura do RentFlow. Todas as futuras especificações, decisões de desenvolvimento e intervenções técnicas deverão respeitar esta base, actualizando-a sempre que uma nova decisão seja formalmente aprovada.**

# 14. Directivas permanentes de execução, intervenção e publicação

As regras desta secção são obrigatórias para todas as sessões, tarefas, prompts, agentes e intervenções futuras no RentFlow. Complementam e prevalecem sobre qualquer rotina de trabalho, preferência operacional ou automatismo de ferramentas que lhes seja contrário.

## 14.1. Consulta obrigatória no início de cada sessão e tarefa

- No início de cada nova sessão de trabalho no RentFlow, consultar integralmente este documento e o ficheiro `AGENTS.md` antes de executar qualquer intervenção.
- Em cada novo prompt/tarefa, voltar a consultar a versão vigente desta directiva no repositório, mesmo que tenha sido consultada noutra tarefa ou sessão.
- Após a consulta, avançar directamente para a intervenção técnica compatível com o pedido e com o roadmap. Não apresentar relatórios, resumos, diagnósticos introdutórios ou recapitulações iniciais ao responsável do projecto.
- Se faltar uma decisão essencial ou existir conflito material que impeça uma execução segura, colocar apenas a pergunta de aprovação/clarificação estritamente necessária; não preencher lacunas com suposições.

## 14.2. Autorização de deploy Vercel — maturidade e controlo unitário

- A regra normal de publicação é concluir integralmente o milestone correspondente antes de propor ou executar o deploy. Um milestone só está a 100% quando a implementação, integração entre componentes, testes pertinentes e validação funcional e técnica estiverem concluídos; uma interface visual, módulo isolado ou build bem-sucedida não constitui conclusão.
- Não propor nem executar, por iniciativa própria, deploy de um milestone abaixo de 100%.
- Excepção expressa do responsável: o responsável pode ordenar inequivocamente a publicação de um milestone ainda aberto, incompleto ou em fase intermédia. Essa ordem prevalece sobre a regra normal de maturidade e autoriza apenas o deploy expressamente solicitado, sem alterar nem revogar esta directiva.
- Em qualquer cenário — milestone concluído ou excepção expressamente ordenada — é obrigatória autorização prévia, explícita e inequívoca para cada deploy.
- A autorização aplica-se a um único deploy e apenas fica consumida quando esse deploy alcança estado de sucesso/READY. Não é autorização permanente, recorrente ou extensível a publicações futuras.
- Se um deploy autorizado falhar antes de alcançar sucesso, não se presume autorização para nova tentativa. É necessária nova autorização explícita, salvo se o responsável tiver autorizado inequivocamente uma tentativa adicional.
- Aprovação de código, commits, intervenção, milestone ou testes não constitui, por si só, autorização de deploy.
- Uma autorização pontual nunca altera, suspende ou revoga esta directiva. Só uma decisão posterior, explícita e especificamente destinada a alterar a regra poderá fazê-lo.
- Não alterar configurações da conta ou do projecto Vercel para bloquear a integração Git, auto-deploy, deploy hooks ou mecanismos equivalentes. A gestão e o respeito pela autorização de publicação são responsabilidade do agente, não devendo ser impostas limitações técnicas à conta.
- É permitido editar, testar, validar e fazer commits no repositório sem autorização de deploy, desde que não seja iniciada uma publicação no Vercel.

## 14.3. Padrão obrigatório de intervenção técnica

- Não executar micro-intervenções, correcções avulsas sem contexto, alterações fragmentadas, commits de conveniência em série ou tarefas artificialmente divididas para parecer progresso.
- Agrupar o trabalho por intervenção coerente, robusta, extensa e transversal, cobrindo todas as camadas e dependências necessárias ao resultado solicitado.
- Cada intervenção deve ser executada end-to-end: análise da directiva e do estado real do repositório, desenho, implementação integrada, documentação, testes pertinentes, verificação de segurança, validação e consolidação dos resultados no GitHub.
- Uma intervenção pode conter vários ficheiros, módulos e commits tecnicamente necessários, mas deve representar uma unidade funcional completa e coerente. Não deixar conscientemente metades funcionais ou componentes órfãos para uma intervenção posterior.
- Não iniciar uma intervenção que dependa de uma decisão essencial não aprovada. Isolar a dependência e pedir aprovação antes de implementar essa parte.
- A robustez não autoriza alargar o âmbito sem controlo: a intervenção deve ser transversal dentro do domínio aprovado e respeitar milestones, exclusões e dependências da directiva.

## 14.4. Comunicação e aprovação entre intervenções

- Durante a execução, não enviar relatórios intermédios, actualizações de progresso, resumos parciais, listas de commits ou perguntas de aprovação para etapas internas.
- Executar a intervenção de ponta a ponta e só depois apresentar uma mensagem final concisa de conclusão técnica e, quando aplicável, o resultado das validações.
- No final, apresentar apenas o pedido de aprovação da próxima intervenção ou a única decisão que efectivamente bloqueie a continuidade. Não apresentar menus de opções ou relatórios extensos não solicitados.
- A aprovação de uma intervenção autoriza a execução dessa intervenção; não autoriza deploy. A autorização de deploy é sempre independente e unitária, conforme a secção 14.2.

## 14.5. Continuidade operacional

- Em cada nova sessão, depois de consultar estas regras, retomar directamente a próxima intervenção coerente ainda não concluída, sem pedir ao responsável que repita decisões já documentadas.
- Manter a directiva e o `AGENTS.md` sincronizados. Toda alteração aprovada a estas regras deve ser registada nos dois ficheiros no mesmo conjunto de alterações.
- A directiva permanece vigente até ser formalmente alterada por decisão explícita do responsável do projecto.


## 14.6. Acompanhamento percentual obrigatório do projecto e milestones

- Em cada comunicação de conclusão de uma intervenção RentFlow, apresentar o percentual de fecho global do projecto e o percentual individual de cada milestone (M1 a M7).
- Os percentuais representam fecho funcional verificável, não volume de código, commits, horas ou tarefas iniciadas.
- O progresso de um milestone só pode aumentar quando existirem entregáveis implementados e evidência de validação correspondente. Itens bloqueados, pendentes ou adiados devem permanecer identificados e não podem ser contabilizados como concluídos.
- O percentual global deve ser calculado pela média simples dos sete milestones, salvo se o responsável aprovar formalmente outro método de ponderação.
- Não declarar um milestone a 100% enquanto subsistirem critérios de aceitação, integração, segurança ou validação pertinentes por concluir dentro do âmbito vigente. Uma alteração expressa do responsável pode rever o âmbito e transferir critérios para outro milestone; nesse caso, documentar os itens, destinos e dependências, e não os apresentar como concluídos.
- A comunicação de estado deve distinguir validação executada, validação pendente e validação expressamente adiada.

## 14.7. Validação multi-tenant com contas reais registadas

- A validação funcional de isolamento multi-tenant entre utilizadores reais será executada numa fase posterior, depois de existirem pelo menos duas contas de utilizador registadas no RentFlow.
- Não criar contas fictícias, não inserir utilizadores artificiais em `auth.users` e não declarar o isolamento multi-tenant funcionalmente aprovado com base apenas em inspecção de políticas, privilégios ou testes SQL estáticos.
- Por decisão expressa de 20-12-2026, o M1 foi reespecificado e fechado a 100% no âmbito técnico/estrutural revisto. Todos os 40% de trabalho funcional pendente — autenticação real, recuperação, workspace, super administrador e testes multi-tenant — foram transferidos integralmente para M7. M2 não recebe pendências do M1. Nenhuma destas entregas pode ser reportada como concluída antes da respectiva validação.
- Quando existirem contas registadas, testar com sessões independentes: visibilidade dos negócios, memberships, settings e eventos de auditoria; acesso cruzado por ID directo/API; selecção do negócio activo; alteração de sessão e logout; e tentativa de acesso a negócio sem membership activa.
- Registar evidência dos resultados por conta e por cenário, sem expor dados pessoais ou credenciais.


## 14.8. Âmbito de autenticação e limitações aceites (20-12-2026)

- A confirmação de email está excluída do âmbito de aceitação actual por decisão expressa do responsável. Não a tratar como bloqueio nem reintroduzir no fluxo de fecho do M1 sem nova decisão.
- Não implementar nem contabilizar como pendentes políticas locais de palavra-passe forte ou bloqueio de palavras-passe comuns. Aplicar os requisitos mínimos técnicos do fornecedor sem inventar regras adicionais locais.
- Manter Supabase no plano Free. Não propor upgrade pago para activar a protecção nativa contra palavras-passe comprometidas; registar a limitação como risco aceite, sem alterar a configuração.
- O acesso à versão de produção não substitui a validação da branch de trabalho. Usar apenas o Preview existente para verificações públicas; não criar deploys adicionais nem publicar sem autorização individual e cumprimento da regra de 100%.
- Não pedir nem armazenar palavras-passe, tokens ou códigos de recuperação do responsável. Os testes reais autenticados devem ser realizados com um mecanismo seguro de sessão, sem exposição de credenciais.
- A atribuição de super administrador deve usar uma fonte de autoridade global, controlada no servidor e não editável pelo próprio utilizador. Não inferir esse papel de membership de negócio nem confiar em metadata editável pelo cliente. A atribuição efectiva aguarda mecanismo validado e autorização técnica apropriada.

## Plataforma E2E centralizada — M7 (21-12-2026)
- Infraestrutura base: fixtures determinísticas por teste/worker, simuladores externos, guardas anti-produção, readiness, evidências Playwright e workflow manual M7.
- CI normal M1–M6 executa verificações de engenharia necessárias (unit checks, TypeScript, ESLint e build); não executa campanhas E2E ou gates de aceitação por módulo.
- E2E, validação integrada e segurança final são exclusivas do workflow manual M7. A suite operacional actual usa API simulada e não substitui Auth/PostgREST/RLS reais.
- Supabase local pode ser iniciado sem ligação remota; não aplicar migrations automaticamente enquanto as oito definições históricas ausentes não forem reconciliadas. Nunca inventar migrations.
- Não considerar a infraestrutura estabilizada antes de CI verde e execução M7 verde. Auth real e isolamento multi-tenant com duas sessões independentes permanecem critérios M7.


## 14.9. Execução integral e comunicação orientada a resultados — decisão de 21-12-2026

- O agente deve executar cada intervenção de ponta a ponta, até produzir o resultado funcional solicitado, sem transferir ao responsável tarefas internas de engenharia, validação, diagnóstico, consolidação de CI, resolução de dependências ou preparação de alterações.
- É proibido substituir execução por promessas, planos, listas de próximos passos, relatórios de progresso, pedidos para o responsável continuar a tarefa ou mensagens que apenas anunciem o que será feito depois.
- Quando uma tarefa revelar falhas de CI, TypeScript, lint, build, integração, permissões, schema ou dependências, o agente deve investigar a causa, corrigir a implementação e prosseguir autonomamente até obter o resultado pretendido, respeitando os limites de segurança, autorização e publicação desta directiva.
- Não parar após criar um commit se ainda houver trabalho necessário dentro da mesma intervenção. Não considerar a tarefa concluída enquanto alterações relacionadas permanecerem incoerentes, incompletas ou sem consolidação.
- Produzir avanço visível no repositório e no produto: código integrado, infraestrutura funcional, documentação actualizada e decisões aplicadas. Relatar apenas resultados concretos já alcançados, sem narrar trabalho futuro.
- A comunicação final deve ser curta e factual, sem secções de “próxima etapa”, “o que falta fazer a seguir” ou equivalentes. Só mencionar um bloqueio quando exista uma dependência externa ou autorização que o agente não possa resolver legitimamente; nesse caso, identificar apenas a decisão indispensável.
- Esta regra não autoriza deploy, merge, alterações destrutivas em produção, custos pagos, criação de utilizadores artificiais em produção ou qualquer acção que exija autorização independente. Todos os restantes trabalhos seguros dentro do âmbito aprovado devem ser executados sem transferir microtarefas ao responsável.

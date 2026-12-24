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


## 8.4. Serviços externos, tracking e ecossistema de parceiros

O RentFlow deverá suportar um ecossistema extensível de prestadores externos, sem acoplar os fluxos Core a um fornecedor específico. O âmbito inclui, progressivamente, telemática/GPS, seguros, assistência automóvel, oficinas, inspecções e serviços complementares.

### Princípios de arquitectura
- Criar um Partner Integration Hub no backend, com catálogo de parceiros, adaptadores versionados, credenciais protegidas, configuração por negócio/viatura, sincronização, webhooks, auditoria e monitorização de falhas.
- Normalizar os dados externos em contratos internos estáveis. A troca de fornecedor não pode exigir reconstruir os módulos de frota, contratos ou aplicações.
- O cliente móvel e Web nunca recebem credenciais de prestadores. A comunicação com parceiros é servidor-a-servidor.
- Cada ligação deve identificar o negócio, proprietário/viatura, prestador, dispositivo/serviço, estado contratual, finalidade, consentimentos/autorização, validade e origem dos dados.
- Isolar dados por negócio e aplicar controlo de acesso por papel, titularidade e finalidade. Localização é dado de elevado risco: acesso mínimo, rastreabilidade, retenção configurável e revogação.
- Webhooks devem validar assinatura/origem, timestamp e idempotência; processamentos repetidos não podem duplicar eventos, cobranças ou comissões.
- Guardar estado da última sincronização, qualidade/frescura dos dados, falhas, tentativas e possibilidade de suspender o conector sem apagar histórico.
- Nenhuma integração deve ser anunciada como activa ou disponível sem credenciais, contrato, autorização e testes com o parceiro.

### Tracking na aplicação RentFlow
- O proprietário/locador poderá consultar, na sua aplicação RentFlow, a última posição conhecida, data/hora da última comunicação, estado do dispositivo e, conforme o plano, trajectos, quilometragem, geofencing e alertas.
- A aplicação RentFlow consome a API normalizada do Hub; não necessita de abrir a aplicação do prestador para as funções suportadas pelo conector.
- A localização não deve ser apresentada como tempo real quando o dispositivo ou parceiro não fornecer actualização em tempo real. A UI deve mostrar sempre a frescura/idade da posição e estados offline/sem sinal.
- O acesso do locatário é separado e limitado ao que estiver previsto no contrato e legalmente permitido. Não se presume consentimento nem se permite vigilância indiscriminada.
- A instalação, activação, manutenção física, conectividade e cobertura de rede continuam sob responsabilidade do prestador, salvo acordo escrito diferente.
- Não se garante bloqueio remoto, imobilização ou comandos do veículo na primeira versão. Qualquer comando remoto exige avaliação de segurança, autorização expressa, desenho de contingência e aprovação específica do parceiro.

### Seguros e ocorrências
- Modelar apólices, seguradora, número, coberturas, vigência, comprovativos, estado de validação e histórico.
- Relacionar participações/sinistros com viatura, contrato, incidente e evidências, mantendo o registo original e as actualizações auditáveis.
- Distinguir documento carregado, informação declarada pelo utilizador e confirmação recebida directamente da seguradora. Só a última, por canal autorizado, pode ser apresentada como validação externa.
- Não emitir, intermediar, aconselhar ou confirmar cobertura em nome de seguradora sem enquadramento contratual e regulatório aplicável.

### Modelo comercial e receita
- O catálogo de serviços deve apresentar parceiro, serviço, cobertura geográfica, preço/condições, instalação, periodicidade, elegibilidade e responsabilidades.
- Cada oportunidade/ordem deve ter identificador, origem RentFlow, negócio, viatura, cliente, serviço, parceiro, estado, preço cotado, conversão, prova de activação e regra de comissão.
- Suportar modelos comerciais configuráveis: comissão por lead qualificada, comissão por instalação/activação, percentagem ou valor fixo por subscrição, margem de revenda e licença premium de funcionalidades RentFlow.
- O motor financeiro centralizado regista comissão prevista, comissão confirmada, montante devido, liquidação, reconciliação, reversão e disputa. Não calcular valores financeiros definitivos nas aplicações.
- A comissão recorrente deve depender de estado confirmado pelo parceiro (subscrição activa/paga), com regra para cancelamentos, reembolsos, períodos gratuitos, impostos e atrasos.
- O modelo inicial recomendado é descoberta e pedido dentro do RentFlow, com contratação/pagamento e instalação executados pelo parceiro; o RentFlow recebe comissão contratual por lead convertida ou serviço activado. A integração financeira em checkout RentFlow pode ser adicionada quando houver PSP autorizado, acordo de liquidação e validação jurídica/fiscal.
- O RentFlow não deve custodiar fundos de terceiros nem prometer split settlement até confirmação formal de admissibilidade, titularidade de contas, responsabilidades fiscais e enquadramento regulatório.
- Não inventar preços, percentagens de comissão ou disponibilidade. Estes são parâmetros de cada acordo comercial.

### Sequência de implementação
1. Fundação: catálogo de parceiros, adaptadores, credenciais, associações, estados, consentimentos e auditoria.
2. Tracking read-only: dispositivo/viatura, última posição, frescura, histórico e alertas conforme capacidade da API.
3. Comercialização: catálogo, pedidos, encaminhamento, tracking da conversão e ledger de comissões.
4. Seguros: apólices, validade, comprovativos e ligações a incidentes/participações.
5. Checkout e liquidação integrada apenas após aprovação jurídica, fiscal, contratual e do prestador de pagamentos.
6. Testes integrados e aceitação transversal no M7.
---

# 9. Roadmap de desenvolvimento e fecho incremental

O projecto mantém sete milestones, mas passa a ser executado por incrementos funcionais integrados e frentes paralelas coordenadas. Um milestone representa um domínio de produto com entregáveis, contratos de integração e critérios próprios de fecho; não representa uma fase em que todo o trabalho anterior tenha de terminar para o seguinte começar.

## M1 — Fundação, identidade e plataforma Core
- Estrutura do projecto, pipeline de engenharia e ambientes.
- Schema central, multi-tenancy, RLS, privilégios, auditoria e Core API.
- Autenticação, sessões, perfil, membership, negócio activo e autoridade global de super administrador.
- Contratos comuns de API, eventos, erros, permissões e dados.
- Base técnica e componentes partilhados das três interfaces.
- Testes próprios: unidade, contratos, integração de Core/Auth/DB, migrações e segurança estrutural.
- Critério de fecho: fundação reproduzível, interfaces de integração versionadas, CI verde e cenários próprios aprovados. Os testes com duas sessões reais e a aceitação transversal multi-tenant são repetidos no M7.

**Reclassificação preservada:** o M1 continua a 100% no âmbito técnico/estrutural aprovado em 20-12-2026. Os fluxos reais de autenticação, workspace e super administrador transferidos permanecem trabalho funcional pendente e são tratados como entregáveis identificados no M1, sem reabrir retroactivamente o âmbito histórico já fechado; a sua aceitação transversal é coordenada no M7.

## M2 — Business Web e operações de aluguer
- Dashboard, frota e documentação.
- Clientes, reservas, disponibilidade, extensões e gestão operacional.
- APIs, políticas, Storage, auditoria e regras de negócio correspondentes.
- Testes próprios: unidade e integração de domínio, contratos API, regras de disponibilidade, cálculo, validação de entradas e persistência.
- Critério de fecho: fluxos de gestão operacional implementados e integrados com Core, contratos estáveis e verificações próprias aprovadas. E2E transversal e sessões reais são aceites no M7.

## M3 — Contratos, aplicações e protecção
- Contratos, modelos, versões e arquivo documental.
- Business App e Customer App.
- Entregas/devoluções, evidências, garantias opcionais, QR e ocorrências.
- Testes próprios: unidade, contratos entre aplicações e APIs, estados documentais, evidências e regras de negócio.
- Critério de fecho: percursos de contrato e mobilidade integrados com Core e M2, com contratos de interface estáveis e verificações próprias aprovadas.

## M4 — Cobranças, pagamentos recebidos e distribuição
- M-Pesa C2B e transferências bancárias, mediante dependências autorizadas.
- Comprovativos, validação, cobranças e estados.
- Motor de cálculo, distribuição financeira e reconciliação de recebimentos.
- Testes próprios: unidade financeira, precisão decimal, idempotência, contratos de gateway e simuladores, estados, duplicações e falhas.
- Critério de fecho: ciclo de cobrança e distribuição demonstrável em sandbox/simulador, sem fundos reais nem integrações não autorizadas.

## M5 — Carteira contabilística e liquidação
- Painel financeiro do locador e movimentos contabilísticos.
- Estados e processamento de liquidação, beneficiários e M-Pesa B2C.
- Falhas, reprocessamento, reversões e reconciliação de liquidações.
- Testes próprios: ledger, invariantes, idempotência, concorrência, simuladores B2C e reconciliação.
- Critério de fecho: fluxo de liquidação tecnicamente integrado e verificável em sandbox, mantendo operação com fundos reais bloqueada até às aprovações externas.

## M6 — Microgestão, BI e comercialização
- Despesas, rentabilidade por viatura e relatórios.
- Business Intelligence, licenciamento, planos e serviços premium.
- Catálogo de parceiros externos, serviços de tracking/GPS, seguros, assistência e oficinas; pedidos, encaminhamento e acompanhamento comercial.
- Monetização por lead convertida, instalação activada, comissão recorrente ou margem de revenda, com ledger e reconciliação no motor financeiro central.
- Funcionalidades gratuitas incluídas e limites comerciais aprovados.
- Testes próprios: unidade de métricas, consistência de agregações, permissões, exportações e contratos de licenciamento.
- Critério de fecho: indicadores e regras comerciais aprovados implementados sobre dados reais do Core, com rastreabilidade e verificações próprias aprovadas.

## M7 — Integração transversal, segurança e lançamento
- Integração de ponta a ponta entre Business Web, Business App, Customer App, Core, DB, Auth, Storage e serviços.
- Segurança transversal, isolamento multi-tenant com sessões independentes, permissões, auditoria e controlo de acesso.
- Regressão transversal, concorrência entre domínios, acessibilidade, compatibilidade, desempenho e recuperação de falhas.
- Testes integrados dos fluxos completos, incluindo contratos, operações, pagamentos, distribuição e liquidação em sandbox.
- Evidências, matriz de aceitação global, prontidão operacional, publicação e lançamento.
- Critério de fecho: todos os critérios transversais aprovados, riscos externos explicitamente resolvidos ou aceites, CI e workflow M7 verdes, e autorização de publicação obtida separadamente.

## 9.1. Distribuição da validação por domínio

Fica revogada a centralização de todos os testes M1–M6 no M7, decidida em 21-12-2026. A validação passa a ser distribuída por responsabilidade funcional:

- **M1:** testes de fundação, identidade, Core, schema, políticas estruturais e contratos comuns.
- **M2:** testes de frota, clientes, reservas, disponibilidade, extensões, Storage e auditoria operacional.
- **M3:** testes de contratos, documentos, aplicações móveis, entregas, devoluções e evidências.
- **M4:** testes de cobrança, recebimentos, cálculo, distribuição e reconciliação de entradas.
- **M5:** testes de carteira, ledger, beneficiários, liquidação, idempotência e reconciliação de saídas.
- **M6:** testes de despesas, BI, relatórios, licenciamento, planos e permissões comerciais.
- **M7:** testes de integração entre domínios, regressão global, segurança transversal, isolamento multi-tenant real e aceitação final.

Cada milestone executa e mantém a evidência dos testes que provam o seu próprio comportamento. O M7 não repete indiscriminadamente toda a validação de cada módulo: executa os cenários transversais, regressões seleccionadas e jornadas completas que dependem da integração entre domínios. Uma falha de regressão pode reabrir o domínio responsável.

## 9.2. Desenvolvimento transversal e paralelo — modelo Scrum adaptado

O RentFlow adopta execução paralela por frentes multidisciplinares, com planeamento e integração contínuos, inspirada em Scrum, sem exigir equipas formais ou cerimónias artificiais.

1. **Backlog único:** cada requisito é registado uma vez, ligado ao domínio/milestone responsável, prioridade, dependências, contrato técnico, evidência e estado.
2. **Frentes paralelas:** UI, API/backend, dados/RLS, integrações e automação podem avançar em paralelo quando os contratos estiverem definidos. Não esperar pela conclusão integral de uma camada para iniciar outra.
3. **Contratos primeiro:** antes de dividir trabalho dependente, definir interfaces, payloads, estados, erros, permissões, eventos e ownership. Usar mocks/fixtures tipados para desbloquear trabalho paralelo; substituir por implementação real durante a integração.
4. **Grafo de dependências:** registar dependências como bloqueios explícitos com responsável técnico, artefacto necessário e condição de desbloqueio. Não transformar uma dependência futura em bloqueio de todo o milestone quando seja possível desenvolver contra contrato.
5. **Integração contínua:** integrar frequentemente na branch de trabalho aprovada, em alterações coerentes. Resolver conflitos e incompatibilidades no momento em que aparecem; não acumular branches de longa duração nem esperar pelo M7 para descobrir incompatibilidades.
6. **Incrementos verticais:** cada entrega deve atravessar UI/API/dados quando aplicável, mesmo que use simuladores ou contratos temporários. Evitar concluir camadas isoladas sem caminho de integração.
7. **Cadência curta:** organizar o backlog em incrementos pequenos o suficiente para integrar, mas não em micro-commits ou intervenções artificiais. Cada intervenção fecha uma fatia funcional coerente.
8. **Definition of Ready:** objectivo e utilizador definidos; critérios de aceitação claros; dependências e contratos conhecidos; decisão comercial/segurança aprovada; ambiente e fixtures disponíveis.
9. **Definition of Done:** implementação integrada; migrações/documentação sincronizadas; verificações do domínio aprovadas; segurança e permissões revistas; evidência guardada; nenhum mock temporário apresentado como integração real; limitações e dependências registadas.
10. **Revisão e retrospectiva:** rever resultados e bloqueios por incremento, actualizar o backlog e melhorar o processo sem criar relatórios repetitivos nem cerimónias que não produzam decisões ou artefactos.
11. **WIP e foco:** limitar trabalho simultâneo por dependência/capacidade. Priorizar desbloqueio de interfaces e tarefas que libertem várias frentes; não abrir novas frentes quando existirem integrações quebradas que impeçam progresso.
12. **Sem falsa conclusão:** trabalho paralelo, mocks, CI verde ou componente isolado não equivalem a milestone fechado. O fecho exige todos os critérios próprios e evidência correspondente.

## 9.3. Infraestrutura comum de engenharia e validação

A infraestrutura de automação é transversal e construída incrementalmente, sem monopolizar o trabalho funcional até estar totalmente concluída:
- CI de engenharia por alteração: testes focados, TypeScript, ESLint e build.
- Fixtures determinísticas, factories, dados isolados e reset idempotente em ambientes de teste.
- Simuladores para email, Storage, pagamentos e serviços externos; contratos partilhados com testes de contrato.
- Supabase local/disposable ou ambiente isolado compatível com o plano Free; nunca executar reset destrutivo no projecto remoto de produção.
- Playwright/API orchestration, readiness, logs, traces e evidências reutilizáveis.
- Execução paralela isolada por worker, retries limitados e diagnóstico de falhas determinísticas.
- Workflow M7 para campanhas transversais e aceitação final; os workflows de domínio podem executar verificações próprias sem se tornarem gates duplicados de lançamento.

A implementação funcional pode avançar em paralelo com a maturação da infraestrutura de testes, desde que cada frente disponha de uma estratégia segura e reproduzível de validação.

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

- Durante a execução, não enviar relatórios intermédios, actualizações de progresso ou resumos parciais enquanto a intervenção estiver em curso.
- **É obrigatório apresentar ao responsável um relatório final de cada intervenção concluída**, antes de iniciar/comunicar outra intervenção. O relatório não é um pedido de aprovação para etapas internas: é um instrumento de transparência e controlo do fecho.
- O relatório deve identificar: (a) milestone e intervenção; (b) objectivo e âmbito; (c) percentagem de fecho da intervenção, calculada pelos critérios/entregáveis dessa intervenção; (d) percentagem actual do milestone; (e) entregáveis implementados, com ficheiros/áreas ou commits relevantes; (f) validações executadas e resultado, com links/IDs de CI, testes, consultas ou evidências; (g) validações ainda pendentes ou adiadas; (h) lista exacta do que falta para fechar a intervenção e o milestone, distinguindo bloqueios externos, autorização necessária e trabalho técnico ainda executável; (i) dependências e impacto no fecho.
- A percentagem da intervenção é independente da percentagem do milestone. Deve ser calculada sobre critérios explícitos e verificáveis definidos no início/execução da intervenção; não pode ser inferida do número de commits, ficheiros ou tarefas iniciadas. 100% significa que todos os critérios dessa intervenção foram implementados e validados.
- O relatório deve apresentar uma matriz legível por item, com estado (concluído, em curso, pendente, bloqueado ou adiado), evidência e impacto no fecho. Não agrupar pendências diferentes numa frase vaga.
- Apresentar sempre os sete percentuais M1–M7 e a média global, mantendo a regra de cálculo da secção 14.6. Explicar em uma frase qualquer alteração de percentual e indicar a evidência que a justifica. Não aumentar percentuais por actividade sem validação.
- Distinguir explicitamente: **implementado**, **validado em ambiente de domínio**, **validado transversalmente no M7** e **validado em produção**. Não usar uma categoria como prova da outra.
- Quando uma intervenção não puder chegar a 100% por depender de autorização ou sistema externo, reportar a percentagem real, os itens concluídos e o bloqueio exacto; continuar autonomamente todos os restantes itens seguros e independentes.
- No final, apresentar a conclusão da intervenção e, se aplicável, a única decisão que efectivamente bloqueie a continuidade. Não omitir o relatório sob pretexto de evitar mensagens de progresso.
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
- É proibido substituir execução por promessas, planos, listas de próximos passos, relatórios intermédios de progresso, pedidos para o responsável continuar a tarefa ou mensagens que apenas anunciem o que será feito depois. O relatório final obrigatório de cada intervenção, definido na secção 14.11, não é considerado relatório intermédio e nunca pode ser omitido.
- Quando uma tarefa revelar falhas de CI, TypeScript, lint, build, integração, permissões, schema ou dependências, o agente deve investigar a causa, corrigir a implementação e prosseguir autonomamente até obter o resultado pretendido, respeitando os limites de segurança, autorização e publicação desta directiva.
- Não parar após criar um commit se ainda houver trabalho necessário dentro da mesma intervenção. Não considerar a tarefa concluída enquanto alterações relacionadas permanecerem incoerentes, incompletas ou sem consolidação.
- Produzir avanço visível no repositório e no produto: código integrado, infraestrutura funcional, documentação actualizada e decisões aplicadas. Relatar apenas resultados concretos já alcançados, sem narrar trabalho futuro.
- A comunicação final deve ser curta e factual, sem secções de “próxima etapa”, “o que falta fazer a seguir” ou equivalentes. Só mencionar um bloqueio quando exista uma dependência externa ou autorização que o agente não possa resolver legitimamente; nesse caso, identificar apenas a decisão indispensável.
- Esta regra não autoriza deploy, merge, alterações destrutivas em produção, custos pagos, criação de utilizadores artificiais em produção ou qualquer acção que exija autorização independente. Todos os restantes trabalhos seguros dentro do âmbito aprovado devem ser executados sem transferir microtarefas ao responsável.


## 14.10. Modelo transversal/paralelo, distribuição de validação e fecho incremental — decisão de 21-12-2026

- Esta secção e o novo Roadmap da secção 9 substituem expressamente a decisão de 21-12-2026 que centralizava todos os testes intermédios e validações M1–M6 no M7. Essa centralização deixa de vigorar.
- A validação é distribuída pelo milestone proprietário do domínio: cada M1–M6 implementa, executa e guarda evidência das verificações unitárias, de contrato, integração e funcionais próprias. M7 mantém a responsabilidade pela integração transversal, regressão global, segurança transversal, jornadas E2E completas e aceitação final.
- O CI normal pode executar verificações de engenharia e testes automatizados relevantes para a alteração em qualquer milestone. A separação entre validação de domínio e aceitação global deve ser explícita; não duplicar suites sem razão técnica.
- Adoptar desenvolvimento transversal/paralelo inspirado em Scrum: backlog único, frentes multidisciplinares, contratos primeiro, grafo de dependências, incrementos verticais, integração contínua, WIP controlado, Definition of Ready e Definition of Done.
- UI, backend, dados, segurança e integrações podem avançar simultaneamente quando existirem contratos estáveis e fixtures/mocks tipados. Mocks são instrumentos temporários e nunca evidência de integração real concluída.
- Dependências devem ser preparadas antecipadamente por contratos, simuladores, migrações versionadas e ambientes reproduzíveis. Um bloqueio deve afectar apenas a frente dependente, não suspender todo o milestone quando existir trabalho paralelo seguro.
- Cada milestone tem critérios próprios de fecho e pode progredir independentemente dos milestones não dependentes. Não exigir que M1–M6 aguardem pelo M7 para validar o seu domínio; não declarar aceitação global antes do M7.
- M7 recebe resultados e evidências dos domínios, executa apenas a validação transversal necessária e consolida uma matriz global. Falhas devem ser atribuídas ao domínio responsável e corrigidas nesse domínio, com regressão transversal correspondente.
- A média global mantém-se como média simples de M1–M7. Percentuais só aumentam mediante evidência dos critérios do milestone; paralelismo, actividade, commits e testes não relacionados não aumentam percentuais por si só.
- Preservam-se integralmente as regras de segurança, plano Free, proibição de utilizadores fictícios em produção, ausência de fundos reais em testes, restrições de branches pagas, e autorização individual para merge/deploy e mutações de produção.


## 14.11. Relatório obrigatório de fecho por intervenção — decisão de 21-12-2026

O responsável deve conseguir compreender, sem consultar commits ou interpretar mensagens técnicas, o que foi efectivamente implementado, o que foi validado e o que ainda impede o fecho do milestone. Por isso, aplica-se obrigatoriamente o seguinte formato:

1. **Identificação:** milestone, nome da intervenção, âmbito e objectivo funcional.
2. **Percentagem da intervenção:** indicar X% e a base de cálculo. Definir critérios/entregáveis verificáveis; mostrar quantos estão concluídos e quantos permanecem. Esta percentagem é independente da percentagem do milestone. 100% exige implementação e validação de todos os critérios da intervenção.
3. **Percentagem do milestone:** apresentar o valor actual e justificar qualquer alteração com evidência concreta.
4. **Entregas realizadas:** descrever em linguagem funcional o que o utilizador/negócio já consegue fazer, com áreas/ficheiros/commits relevantes.
5. **Matriz de validação:** para cada requisito, indicar estado, tipo de validação (automatizada, contrato, integração, funcional, segurança, ambiente real), resultado e referência de evidência. Mocks não provam integração real; catálogo não prova comportamento de sessão; CI verde não prova aceitação E2E.
6. **Pendências da intervenção:** enumerar cada requisito não concluído, razão, dependência, possibilidade de execução autónoma e efeito na percentagem.
7. **Pendências do milestone:** manter lista cumulativa e actualizada dos critérios de aceitação ainda abertos, com domínio responsável, dependências, evidência esperada e estado.
8. **Bloqueios e decisões:** separar causas técnicas, externas, falta de sessão/credenciais, autorização de produção, autorização de deploy/merge e decisão de produto. Não apresentar restrições de autorização como falhas técnicas.
9. **Estado global:** apresentar sempre M1–M7 e média simples global, em coerência com a secção 14.6.
10. **Linguagem:** começar pelo resultado funcional; explicar siglas indispensáveis; não apresentar apenas commits, ficheiros ou nomes de testes. Incluir links para commits e CI quando disponíveis.

O relatório é obrigatório no final de **cada intervenção**, incluindo quando fica parcialmente concluída por bloqueio. Frentes paralelas devem ser consolidadas num único relatório da intervenção, com resultados e pendências separados. A ausência de evidência deve ser indicada como “não validado”, nunca “aprovado”. A ausência de pendência conhecida exige reconciliação com backlog, critérios de aceitação e estado real do repositório/ambiente.

Esta secção prevalece, quanto à comunicação final, sobre instruções anteriores interpretadas como proibição de relatórios de conclusão. Continuam proibidos relatórios intermédios repetitivos e narração de progresso durante a execução.


## 14.12. Transferência administrativa para M7 de validações reais pendentes — decisão de 21-12-2026

- As duas validações M2 que dependem de utilização de sessões humanas reais e ficheiros reais — (a) fluxos funcionais integrados com sessões reais e (b) upload, download e remoção de documentos reais — deixam de ser bloqueadores do avanço e fecho técnico do M2.
- Transferir formalmente estes dois critérios para o backlog de aceitação administrativa do M7, com estado **“Pendente de confirmação administrativa”**. A transferência é uma decisão de gestão de dependências e não uma aprovação técnica, funcional ou de segurança.
- No M2, registar os dois critérios como **“Implementação/validação de domínio preparada; aceitação real adiada para M7”**. Não os contar como validados, aprovados ou concluídos e não elevar percentuais por efeito da transferência.
- No M7, manter uma tarefa explícita de confirmação administrativa, que deverá organizar e registar a execução assistida dos fluxos com as contas reais existentes e operações reais de Storage, incluindo evidências, resultados, data, responsável e eventuais defeitos. Não recolher nem guardar palavras-passe ou tokens de sessão em documentação, commits ou relatórios.
- A confirmação administrativa só pode fechar cada critério após evidência observável de autenticação e autorização, isolamento entre negócios, criação/leitura/actualização relevante e encerramento de sessão para os fluxos integrados; e upload/download/remoção de ficheiro real, acesso negado a utilizador/negócio não autorizado e limpeza de objectos/metadados, conforme aplicável.
- Se as contas reais, sessões ou ambiente não estiverem disponíveis no momento da validação M7, manter o item pendente e indicar a dependência concreta; nunca substituir a confirmação por mocks, catálogo SQL ou CI.
- Esta transferência não impede o M2 de fechar os restantes critérios próprios já implementados e validados, nem impede o avanço paralelo dos M3–M6. O M7 mantém a responsabilidade de aceitação final transversal.
- Esta decisão não autoriza merge, deploy, criação de utilizadores fictícios, recolha de credenciais ou mutações adicionais de produção.


## 14.13. Fecho técnico do M2 — decisão de 21-12-2026

- Após reconciliação do âmbito M2, código, migrations/ledger remoto, catálogo Supabase, testes transaccionais e CI, o M2 fica **FECHADO a 100% no âmbito técnico e validação própria do domínio**.
- Evidência CI: M2 run 50877704703 aprovado (testes de domínio/contrato, TypeScript, ESLint e build); Engineering run 50877755922 aprovado (testes focados, TypeScript, ESLint e build).
- Evidência Supabase: ledger remoto confirma migrations M2 20261221170001, 20261221170014, 20261221170135, 20261221170328 e 20261221184643; consulta read-only confirma RLS/FORCE RLS nas tabelas operacionais, privilégios mínimos, RPCs invoker, índice de extensão pendente, auditoria e políticas Storage.
- Os dois critérios dependentes de sessões humanas e ficheiros reais continuam fora do fecho técnico M2, formalmente transferidos para M7 na secção 14.12. Permanecem **Pendente de confirmação administrativa**; não são declarados aprovados nem concluídos.
- Não resta pendência técnica própria M2 identificada. O fecho M2 permite considerar o milestone tecnicamente apto a release, mas não autoriza merge, deploy Vercel nem novas mutações de produção. O deploy continua sujeito à autorização individual explícita prevista nesta directiva.

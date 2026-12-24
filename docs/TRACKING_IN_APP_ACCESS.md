# RentFlow — Tracking integrado na aplicação (fundação)

**Estado:** especificação técnica aprovada para estruturação; integração real com prestador ainda não contratada nem activada.  
**Âmbito:** exclusivamente tracking de viaturas e comissões comerciais de parceiros GPS. Seguros, oficinas, assistência e marketplace ficam fora deste incremento.

## 1. Proposta de valor

O locador pode ligar à sua conta RentFlow um serviço de tracking que já contratou directamente a um parceiro elegível e activo. Não precisa de comprar novamente equipamento, mudar de fornecedor ou celebrar o contrato de tracking através do RentFlow.

O RentFlow cobra apenas uma **taxa própria de acesso ao tracking dentro da aplicação**. Essa taxa é distinta de qualquer preço, mensalidade, instalação ou obrigação que o locador tenha perante o prestador GPS.

O acordo comercial e técnico entre locador e prestador é celebrado e mantido offline. O RentFlow não recebe o pagamento do serviço GPS, não revende o plano do parceiro e não assume a prestação de tracking. O contrato de parceria entre o prestador e o RentFlow prevê a comissão devida por contratos GPS atribuídos à plataforma.

## 2. Elegibilidade do parceiro

- Apenas prestadores registados no catálogo global RentFlow e com estado active podem originar novas ligações.
- O catálogo é gerido por Super Admin.
- Parceiros inactivos/suspensos não podem originar novas activaçōes nem renovações.
- A suspensão de um parceiro não apaga histórico nem deve interromper silenciosamente um acesso já pago; deve gerar estado operacional e decisão administrativa explícita.
- A existência de contrato offline é declarada pelo locador e validada segundo o processo de verificação acordado com o prestador antes de disponibilizar dados reais.
- O RentFlow não deve aceitar apenas uma referência de contrato como prova de API, autorização ou direito de acesso.

## 3. Produtos de acesso in-app — nível da conta do locador

A ligação técnica é individual por viatura, mas a autorização e a cobrança são ao nível de business_id (conta do locador). Quando o parceiro entrega um feed de frota completo, o RentFlow não promete restringir tecnicamente a informação recebida a uma viatura específica.

### A. Fulltime mensal
- monthly_fulltime: acesso à frota ligada durante um mês.
- O direito pertence à conta do locador e abrange todas as viaturas disponibilizadas pelos parceiros activos e tecnicamente ligados.
- A renovação só ocorre após pagamento confirmado; não presumir cobrança automática.

### B. Fulltime anual
- annual_fulltime: acesso à frota ligada durante um ano.
- O direito pertence à conta do locador e abrange todas as viaturas disponibilizadas pelos parceiros activos e tecnicamente ligados.
- A renovação só ocorre após pagamento confirmado; não presumir cobrança automática.

**Regra de autorização:** nenhum acesso é concedido por veículo individual ou por contrato de aluguer. A aplicação verifica um entitlement mensal ou anual válido da conta e, em seguida, as permissões do utilizador dentro dessa conta. A conta pode ligar várias viaturas e, se aplicável, vários parceiros activos; todos ficam abrangidos pelo mesmo período de acesso.

## 4. Dois fluxos de receita independentes

### 4.1 Comissão do parceiro GPS → RentFlow
O acordo de comissão é celebrado offline entre RentFlow e prestador. O catálogo de parceiros deve registar os termos e permitir reconciliar:
- indicação/oportunidade atribuída ao RentFlow;
- locador e parceiro envolvidos;
- confirmação de contrato GPS celebrado;
- comissão de conversão, se negociada;
- comissão recorrente sobre mensalidades efectivamente recebidas, se negociada;
- período de atribuição, taxa/valor, moeda, vencimento, pagamento e prova de liquidação.

A comissão por contrato assinado e a recorrente podem coexistir apenas quando estiverem expressamente previstas no acordo. Não se reconhece comissão por simples clique ou lead sem conversão, salvo se o acordo definir remuneração de lead qualificado.

### 4.2 Taxa de acesso in-app do locador → RentFlow
- O Super Admin define preços separados para mensal e anual.
- O preço aplicado é guardado como snapshot no momento da compra. O produto escolhido tem de corresponder ao modo de acesso e o período activo tem início e fim explícitos.
- Esta taxa remunera apenas a consulta in-app, não o serviço GPS do prestador.
- A activação depende de pagamento confirmado e de pelo menos uma ligação de parceiro verificada e activa.
- Reutilizar o domínio financeiro RentFlow aprovado; não criar carteira paralela.
- Não activar acesso com base apenas na submissão de comprovativo.

## 6. Integração técnica

- Um adaptador independente por prestador; modelo interno de telemetria normalizado.
- Identidade do veículo RentFlow ligada à referência externa do veículo no prestador.
- Credenciais API apenas no backend/secret manager; nunca em tabelas acessíveis ao cliente ou no bundle móvel.
- Não guardar passwords de portais do prestador.
- Suportar API polling e/ou webhooks, consoante as capacidades autorizadas do parceiro.
- Registar timestamp de origem, timestamp de recepção, origem e estado de qualidade dos dados.
- A interface deve mostrar «última posição recebida» e distinguir posição actual de posição desactualizada/offline.
- Não inferir que veículo está estacionado ou seguro quando o dispositivo está sem comunicação.
- A primeira integração real depende de documentação API, credenciais de sandbox/produção, autorização contratual e confirmação de limites/custos.

## 7. Segurança, privacidade e controlo

- Isolamento multi-tenant por business_id.
- Verificação de membership e papel no servidor em todas as operações.
- Acesso de localização limitado ao locador/operadores explicitamente autorizados e à finalidade declarada.
- Durante uma locação, o acesso e a comunicação ao locatário devem respeitar contrato, informação prévia, base legal e regras de privacidade aplicáveis. Não criar tracking oculto ou vigilância indiscriminada.
- Registo auditável de activação, pagamento, consulta, suspensão, revogação e alterações de ligação. Dados de comissão e atribuição são restritos ao Super Admin; não são expostos ao locador através de leitura directa.
- Revogação do consentimento ou do contrato com o prestador deve permitir suspender a ligação.
- Política de retenção limitada e documentada para posições e trajectos; evitar guardar histórico bruto sem necessidade.

## 8. Estados do domínio

**Parceiro:** active, suspended, inactive.

**Ligação de tracking:** pending_verification, active, connection_error, suspended, revoked.

**Acesso in-app:** pending_payment, active, expired, suspended, revoked, payment_failed.

**Sincronização:** healthy, stale, offline, error, com last_synced_at e mensagem técnica sanitizada.

## 9. Fora do âmbito

- Revenda ou cobrança do serviço GPS pelo RentFlow.
- Gestão operacional do contrato GPS entre locador e prestador.
- Contratação/pagamento do serviço GPS dentro do RentFlow.
- Seguros, apólices, sinistros, oficinas e assistência.
- Compra ou instalação de hardware pelo RentFlow.
- Garantia de recuperação de viaturas.
- Integração de qualquer prestador antes da confirmação de contrato, API, credenciais e condições de acesso.

## 10. Critérios para avançar para conector real

1. Seleccionar o primeiro prestador e confirmar que é parceiro activo no RentFlow.
2. Obter acordo escrito que permita acesso e apresentação de dados no RentFlow.
3. Obter documentação API, credenciais e ambiente de testes.
4. Confirmar custo por dispositivo, chamadas, armazenamento e suporte.
5. Definir e aprovar preços de acesso in-app mensal e anual, considerando que cada entitlement cobre toda a frota ligada.
6. Assinar acordo de comissão com o prestador e definir atribuição, conversão, recorrência e reconciliação.
7. Validar cobrança, pagamento e reconciliação da taxa RentFlow.
8. Validar privacidade, consentimento, contrato de aluguer e acesso dos utilizadores.
9. Executar testes de isolamento, expiração, suspensão, revogação, dados desactualizados e falhas do parceiro.

**Decisão de produto:** estruturar agora o domínio de tracking e os dois produtos de acesso fulltime (mensal e anual); não activar conectores nem preços comerciais sem decisão posterior e acordo com o prestador.

**Fecho técnico incorporado:** os acessos são ao nível da conta, com correspondência obrigatória entre produto e modalidade; um acesso activo exige janela temporal e pagamento confirmado. O ledger de comissões separa a conversão de cada período recorrente e impede duplicação do mesmo período. Os dados de comissão ficam restritos ao Super Admin. A elegibilidade de clientes preexistentes depende de prova de atribuição e do contrato offline.

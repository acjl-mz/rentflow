# RentFlow — Tracking integrado na aplicação (fundação)

**Estado:** especificação técnica aprovada para estruturação; integração real com prestador ainda não contratada nem activada.  
**Âmbito:** exclusivamente tracking de viaturas. Seguros, oficinas, assistência, marketplace e comissões de parceiros ficam fora deste incremento.

## 1. Proposta de valor

O locador pode ligar à sua conta RentFlow um serviço de tracking que já contratou directamente a um parceiro elegível e activo. Não precisa de comprar novamente equipamento, mudar de fornecedor ou celebrar o contrato de tracking através do RentFlow.

O RentFlow cobra apenas uma **taxa própria de acesso ao tracking dentro da aplicação**. Essa taxa é distinta de qualquer preço, mensalidade, instalação ou obrigação que o locador tenha perante o prestador GPS.

O acordo comercial e técnico entre locador e prestador é celebrado e mantido offline. O RentFlow não recebe o pagamento do serviço GPS, não revende o plano do parceiro e não assume a prestação de tracking.

## 2. Elegibilidade do parceiro

- Apenas prestadores registados no catálogo global RentFlow e com estado active podem originar novas ligações.
- O catálogo é gerido por Super Admin.
- Parceiros inactivos/suspensos não podem originar novas activaçōes nem renovações.
- A suspensão de um parceiro não apaga histórico nem deve interromper silenciosamente um acesso já pago; deve gerar estado operacional e decisão administrativa explícita.
- A existência de contrato offline é declarada pelo locador e validada segundo o processo de verificação acordado com o prestador antes de disponibilizar dados reais.
- O RentFlow não deve aceitar apenas uma referência de contrato como prova de API, autorização ou direito de acesso.

## 3. Dois produtos de acesso in-app

### A. Por locação

- O locador selecciona uma viatura e um contrato de aluguer RentFlow.
- A ligação ao tracking tem de estar activa e o parceiro elegível.
- A taxa RentFlow cobre o acesso in-app apenas durante o período autorizado da locação.
- A janela deriva das datas/horas do contrato e das regras de extensão aprovadas.
- Uma extensão não aumenta automaticamente a janela paga: exige recálculo e pagamento/regularização, salvo regra comercial configurada.
- Ao terminar a locação, termina o acesso associado a esse contrato. O histórico e os registos de auditoria são preservados.

### B. Fulltime

Dois períodos de acesso à viatura, independentemente de uma locação específica:
- monthly_fulltime: 1 mês, renovável.
- annual_fulltime: 1 ano, renovável.

O acesso pertence à conta do locador e à viatura seleccionada. Pode cobrir períodos com ou sem locações. A renovação só ocorre após pagamento confirmado; não presumir cobrança automática.

## 4. Separação financeira obrigatória

Existem dois relacionamentos independentes:

1. **Contrato GPS offline:** locador ↔ prestador. Abrange equipamento, instalação, conectividade, serviço, suporte e preço do prestador.
2. **Acesso in-app:** locador ↔ RentFlow. Abrange apenas a disponibilização da informação GPS dentro do RentFlow.

O catálogo RentFlow deve permitir ao Super Admin definir o preço da taxa de acesso em MZN para cada produto. Não fixar preços neste incremento. Guardar o preço aplicado no momento da compra para preservar histórico, mesmo que o catálogo mude.

O acesso só fica activo depois de o pagamento da taxa RentFlow estar confirmado. O mecanismo de cobrança e reconciliação deve reutilizar o domínio financeiro RentFlow aprovado, sem criar uma carteira paralela. Até existir integração de pagamentos e fluxo operacional validado, a activação deve permanecer bloqueada ou em estado pendente de validação manual — nunca ser concedida apenas por submissão de comprovativo.

Não há comissão por indicação, contrato GPS ou mensalidade do parceiro neste âmbito.

## 5. Jornada do locador

1. Abre a viatura na Business Web/App.
2. Escolhe «Ligar tracking existente».
3. Selecciona um parceiro activo.
4. Declara que já possui contrato/serviço activo com esse parceiro e aceita a partilha necessária.
5. Introduz a referência exigida pelo processo de validação e identifica o veículo/conta externa.
6. Escolhe acesso «Por locação», «Fulltime mensal» ou «Fulltime anual».
7. O RentFlow apresenta claramente a taxa de acesso in-app, separada do preço do prestador.
8. Após confirmação do pagamento e validação da ligação, o tracking aparece na aplicação.
9. O locador pode consultar estado da ligação, última sincronização e localização disponibilizada pelo prestador.

Não expor localização antes de validar o contrato, a autorização, a ligação técnica e o entitlement pago.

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
- Registo auditável de activação, pagamento, consulta, suspensão, revogação e alterações de ligação.
- Revogação do consentimento ou do contrato com o prestador deve permitir suspender a ligação.
- Política de retenção limitada e documentada para posições e trajectos; evitar guardar histórico bruto sem necessidade.

## 8. Estados do domínio

**Parceiro:** active, suspended, inactive.

**Ligação de tracking:** pending_verification, active, connection_error, suspended, revoked.

**Acesso in-app:** pending_payment, active, expired, suspended, revoked, payment_failed.

**Sincronização:** healthy, stale, offline, error, com last_synced_at e mensagem técnica sanitizada.

## 9. Fora do âmbito

- Venda, indicação remunerada ou revenda do serviço GPS.
- Comissão por lead, instalação, contrato assinado ou mensalidade do prestador.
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
5. Definir e aprovar preços de acesso in-app por locação/mês/ano.
6. Validar cobrança, pagamento e reconciliação da taxa RentFlow.
7. Validar privacidade, consentimento, contrato de aluguer e acesso dos utilizadores.
8. Executar testes de isolamento, expiração, suspensão, revogação, dados desactualizados e falhas do parceiro.

**Decisão de produto:** estruturar agora o domínio de tracking e os três produtos de acesso; não activar conectores nem preços comerciais sem decisão posterior e acordo com o prestador.

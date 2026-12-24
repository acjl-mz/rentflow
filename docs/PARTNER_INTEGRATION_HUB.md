# RentFlow Partner Integration Hub — arquitectura e produto

**Estado:** proposta técnica registada em branch; ainda não implementada nem aprovada para produção.

## Objectivo
Permitir que o RentFlow disponibilize serviços de terceiros (tracking/GPS, seguros, assistência e oficinas) através de contratos internos estáveis e adaptadores por fornecedor. O utilizador interage com o RentFlow; o prestador continua responsável pelo equipamento, serviço regulado, instalação e suporte contratado.

## 1. Experiência de tracking na aplicação
A aplicação RentFlow deve apresentar:
- Última posição recebida e hora exacta da actualização.
- Estado de ligação do dispositivo e qualidade/frescura do dado.
- Histórico de trajectos, quilometragem, alertas e geofencing apenas quando suportados pelo plano e API do prestador.
- Estados explícitos: online/actualizado, atrasado, sem sinal, dispositivo inactivo, subscrição expirada e integração indisponível.
- Associação entre dispositivo, viatura, negócio, proprietário e contrato de serviço.

O RentFlow não deve alegar tempo real quando recebe dados periódicos ou atrasados. O primeiro conector será read-only: não enviar comandos de imobilização, corte de combustível ou controlo remoto.

## 2. Arquitectura lógica
1. **Partner registry:** fornecedor, país, serviços, estado, cobertura, versão do adaptador, credenciais de referência e requisitos contratuais.
2. **Tenant connection:** configuração por negócio, consentimento/autorização, credencial cifrada e escopos concedidos.
3. **Asset binding:** relação única e auditável entre viatura RentFlow, dispositivo externo e identificador do fornecedor.
4. **Provider adapters:** autenticação, rate limits, paginação, normalização, erros, webhooks e reconciliação.
5. **Canonical data:** VehicleDevice, VehiclePosition, Trip, TelematicsEvent, InsurancePolicy, InsuranceClaim, PartnerOrder e PartnerCommission.
6. **API Core:** endpoints tenant-aware para estado, posição, trajectos, apólices e pedidos comerciais.
7. **Applications:** ecrãs Web/Mobile consomem exclusivamente o Core API; não contactam fornecedores directamente.
8. **Operations:** logs sem segredos, métricas de sincronização, dead-letter/retry, alertas e auditoria.

## 3. Tracking: contrato canónico inicial
- Device: id interno, partner, external_device_id, vehicle_id, business_id, status, installed_at, last_seen_at.
- Position: device_id, latitude, longitude, speed, heading, recorded_at, received_at, source, accuracy quando fornecida.
- Trip: external_trip_id, start/end, distância, duração, posições de origem/destino quando autorizadas.
- Event: tipo, severidade, occurred_at, payload normalizado e referência externa.
- Todas as leituras têm de filtrar business_id e validar permissões; nunca aceitar business_id do cliente sem resolver membership no servidor.

## 4. Seguros
- Policy: insurer, policy_number protegido/mascarado, vehicle_id, coverage_summary, valid_from, valid_until, status, source e verified_at.
- Claim: insurer_reference, incident_id, vehicle_id, contract_id, status, dates, documents e audit trail.
- Diferenciar documento submetido pelo utilizador de confirmação API oficial da seguradora.
- Não emitir apólices, declarar cobertura ou actuar como seguradora/intermediário sem contrato e parecer regulatório apropriado.

## 5. Receita e conversão comercial
### Jornada dentro da APP
1. Proprietário abre Serviços > Tracking e compara planos/prestadores.
2. Consulta cobertura, equipamento, instalação, preço, periodicidade, condições e política de dados.
3. Selecciona viatura e envia pedido de adesão.
4. O pedido é encaminhado ao parceiro com referência RentFlow e consentimento documentado.
5. Parceiro agenda instalação/activação e actualiza estado por webhook ou portal/API.
6. RentFlow activa as funcionalidades correspondentes após confirmação.
7. A comissão é reconhecida apenas quando o evento contratualmente definido (p.ex. instalação concluída ou primeira mensalidade paga) for confirmado.

### Modelos comerciais
- Lead qualificada: comissão fixa por oportunidade aceite/concluída.
- Instalação: comissão fixa por dispositivo instalado e activado.
- Subscrição: percentagem ou valor recorrente enquanto a subscrição estiver activa e paga.
- Revenda/margem: RentFlow vende em nome próprio apenas se o contrato, facturação, suporte e responsabilidade estiverem definidos.
- Premium: funcionalidades RentFlow cobradas ao utilizador, independentes da mensalidade GPS.

### Recomendação de lançamento
Começar com **pedido e contratação assistida no RentFlow, cobrança e instalação pelo parceiro, comissão por conversão comprovada**. É mais simples para o primeiro piloto e evita que o RentFlow receba/custodie fundos de serviços externos sem enquadramento.

Evoluir para checkout e cobrança dentro da APP quando existir parceiro de pagamentos autorizado, acordo de liquidação, facturação/impostos definidos, tratamento de reembolsos/chargebacks e parecer jurídico/regulatório. Não assumir split payments, escrow ou carteira.

### Ledger comercial mínimo
PartnerOrder: order_id, partner_id, business_id, vehicle_id, service_code, origin, quoted_amount/currency, status, converted_at, activation_evidence, external_reference.
PartnerCommission: order_id, rule_id, basis, amount, currency, status (estimated/confirmed/payable/paid/reversed/disputed), confirmed_at, settled_at, reconciliation_reference.
Valores finais calculados exclusivamente no backend financeiro, com idempotência, reversões e reconciliação.

## 6. Segurança, privacidade e operação
- Segredos cifrados no backend; rotação e revogação; nunca expor tokens em mobile/web/logs.
- Webhooks autenticados, timestamp, assinatura, idempotency key e protecção replay.
- Isolamento multi-tenant e autorização baseada em membership, titularidade e papel.
- Localização tratada como dado sensível operacional: finalidade, transparência, consentimento/base legal, acesso mínimo, logs, retenção e revogação.
- Separar acesso do proprietário, operador/locador e locatário; não expor tracking ao locatário por defeito.
- Mostrar frescura do dado, não apresentar localização antiga como actual.
- Plano de falha: dados em cache identificados como antigos, indisponibilidade explícita e reprocessamento seguro.

## 7. Piloto recomendado
1. Validar acesso comercial e técnico a um prestador GPS em Moçambique (Cartrack é candidato a avaliar, não parceiro confirmado).
2. Obter sandbox, documentação, escopos, limites, cobertura e condições de uso.
3. Implementar conector read-only e associação dispositivo/viatura.
4. Validar mapa, actualização, histórico, perda de sinal, permissões e isolamento multi-tenant.
5. Testar o ciclo de lead > instalação > confirmação > comissão.
6. Só depois abrir seguros e checkout integrado.

## 8. Critérios de aceitação
- Dois negócios não conseguem consultar dispositivos/posições um do outro.
- Uma viatura só associa dispositivos autorizados e sem duplicação indevida.
- UI mostra timestamp e estado de frescura.
- Falhas, retries e webhooks duplicados não duplicam posições relevantes, ordens ou comissões.
- Acesso do locatário respeita contrato, finalidade e consentimento/base legal.
- Uma ordem não gera comissão confirmada sem evento comprovado.
- Cancelamento, reembolso e reversão são auditáveis.
- Nenhum segredo do fornecedor aparece no cliente ou nos logs.
- Testes integrados e aceitação com parceiros reais ficam consolidados no M7.

## Fora do primeiro piloto
- Imobilização remota e comandos de veículo.
- Cobrança/custódia de fundos de terceiros.
- Emissão ou validação legal de apólices sem seguradora.
- Partilha de localização com locatário sem base contratual/legal.
- Garantia de cobertura nacional/tempo real sem SLA e prova do prestador.

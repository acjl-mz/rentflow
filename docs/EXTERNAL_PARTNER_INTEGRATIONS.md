# RentFlow — arquitectura de integração com seguradoras e prestadores externos

**Estado:** proposta técnica preparada em 24-12-2026. Não representa integração activa, contrato com parceiro, autorização de tratamento de dados ou aprovação para aplicar migrations remotas.

## 1. Decisão de arquitectura recomendada

Criar uma camada própria de integrações externas, independente das interfaces Business Web, Business App e Customer App e independente de qualquer fornecedor.

O fluxo deverá ser:

`Fornecedor → adaptador específico → validação/autenticação → normalização → RentFlow Core → módulos autorizados`

Os módulos de negócio nunca devem consumir directamente o formato proprietário de uma API externa. Cada fornecedor é implementado como adaptador que converte o seu protocolo para contratos internos estáveis.

A primeira implementação deve ser **read-only**. Comandos remotos sobre veículos (imobilização, abertura, corte de ignição, etc.) ficam fora da primeira fase e exigem autorização explícita, acordo contratual, confirmação operacional, limites de segurança e trilho de auditoria reforçado.

## 2. Domínios de parceiros

### 2.1. Telemática e tracking

Capacidades normalizadas:
- Posição mais recente: latitude, longitude, precisão, velocidade, rumo, ignição e instante de observação.
- Histórico de posições e trajectos, com paginação e janelas temporais.
- Eventos: entrada/saída de geocerca, movimento não autorizado, excesso de velocidade, ignição, perda de alimentação, adulteração, bateria e alertas disponibilizados pelo fornecedor.
- Quilometragem/odómetro, horas de motor e combustível apenas quando o equipamento e o fornecedor efectivamente disponibilizam esses dados.
- Estado de ligação e instante da última comunicação.

Cada observação deve guardar origem, identificador externo, hora do dispositivo, hora de recepção, qualidade/precisão e referência à associação entre dispositivo/veículo. Não inferir quilometragem, combustível ou estado de segurança quando o sensor não fornece esse dado.

### 2.2. Seguros

Capacidades normalizadas:
- Seguradora e produto.
- Referência da apólice, certificado e documento de prova.
- Tomador, segurado e viatura abrangida.
- Coberturas, exclusões e franquias, com moeda e limites explícitos.
- Início/fim de vigência, estado comunicado pelo parceiro e data da última confirmação.
- Sinistros: referência externa, data, tipo, estado, documentos e comunicações.
- Assistência/reboque quando fornecidos como benefício da apólice.

O RentFlow deve distinguir claramente:
1. Informação declarada pelo locador.
2. Documento carregado pelo utilizador.
3. Informação recebida directamente da seguradora.
4. Estado confirmado por consulta recente ao parceiro.

A presença de uma apólice ou PDF não significa que a cobertura esteja activa ou que um sinistro seja aceite. O RentFlow não interpreta coberturas, não liquida sinistros nem substitui a seguradora/corretor.

### 2.3. Assistência e serviços automóveis

Possíveis parceiros: assistência em viagem, reboque, oficinas, manutenção, pneus, inspecção, combustível e recuperação de viaturas. O modelo deve suportar pedido, prestador, orçamento, aceitação, execução, evidências e estado, sem presumir que todos os prestadores têm API.

## 3. Modelo de ligação e multi-tenancy

- A ligação pertence a um negócio RentFlow; não é uma credencial global partilhada.
- Uma ligação guarda fornecedor, categoria, ambiente, estado, escopos autorizados, identificador externo da conta, datas de activação/última sincronização e versão do adaptador.
- Segredos OAuth/API são guardados cifrados no servidor, nunca em tabelas legíveis pelo cliente, logs, variáveis públicas ou aplicações móveis.
- Suportar OAuth 2.0 quando disponível; caso contrário, credenciais de serviço com rotação e privilégio mínimo.
- O utilizador do negócio concede a ligação e confirma o âmbito de acesso. Revogação interrompe sincronizações e impede novas consultas.
- Um fornecedor pode servir várias empresas RentFlow, mas os dados e credenciais permanecem segregados por ligação/tenant.
- Não recolher localização de uma viatura sem relação válida com o negócio e fundamento contratual/documentado.

## 4. Contrato canónico de telemetria

Campos mínimos de uma observação:
- `business_id`, `vehicle_id`, `connection_id`.
- `provider_event_id` (quando disponível) e `provider_vehicle_ref`.
- `observed_at` (instante reportado pelo dispositivo) e `received_at` (instante RentFlow).
- `latitude`, `longitude`, `accuracy_m`, `speed_kph`, `heading_deg`.
- `ignition_state` como boolean/null; `odometer_km` e `fuel_percent` opcionais.
- `event_type`, `event_payload` validado e versão do esquema.

Regras:
- Guardar timestamps em UTC; converter para timezone do negócio apenas na apresentação.
- Validar latitude/longitude, intervalos numéricos e limites do payload.
- Idempotência por fornecedor + ligação + identificador do evento; quando o fornecedor não fornece ID, usar chave derivada estável e janela documentada.
- Tolerar eventos atrasados e fora de ordem; não substituir a posição mais recente por uma observação mais antiga.
- Manter a fonte e a proveniência de cada campo; não misturar dados de dois fornecedores como se fossem uma única medição.
- Definir retenção configurável, minimização de dados e mecanismos de exportação/eliminação conforme obrigações aplicáveis.
- Não mostrar localização em tempo real ao locatário por defeito. O acesso deve ser uma capacidade explicitamente autorizada e limitada ao contrato/período.

## 5. Eventos e webhooks

Criar endpoint de entrada por fornecedor, com:
- Verificação de assinatura HMAC ou mecanismo oficial do fornecedor; TLS obrigatório.
- Verificação de timestamp/nonce e protecção contra replay, quando suportado.
- Limites de tamanho, rate limit, allowlist opcional e validação estrita do esquema.
- Persistência durável do evento recebido antes de responder sucesso.
- Deduplicação e processamento assíncrono; resposta rápida ao fornecedor.
- Fila de falhas/reprocessamento, tentativas limitadas e dead-letter.
- Auditoria sem guardar tokens, passwords ou payloads pessoais desnecessários.
- Segredos distintos por ambiente e ligação, rotação e revogação.

Não aceitar webhooks não autenticados apenas porque vêm de IP conhecido. A política exacta depende das capacidades do parceiro.

## 6. APIs internas propostas

Rotas iniciais, sempre autenticadas e tenant-aware:
- `GET/POST /api/core/integrations` — listar e iniciar ligação.
- `GET /api/core/integrations/[id]` — detalhe, capacidades e estado.
- `POST /api/core/integrations/[id]/disconnect` — revogar/desligar.
- `POST /api/core/integrations/[id]/sync` — iniciar sincronização controlada.
- `GET /api/core/vehicles/[id]/telemetry/latest` — última posição/estado permitido.
- `GET /api/core/vehicles/[id]/telemetry/trips` — trajectos dentro de janela autorizada.
- `GET/POST /api/core/vehicles/[id]/insurance-policies` — apólices e documentos, com permissões.
- `GET/POST /api/core/insurance-claims` — registo e acompanhamento de sinistros.
- `POST /api/integrations/webhooks/[provider]` — ingestão autenticada de eventos externos; não usa sessão do browser.

A API interna nunca deve expor credenciais ou devolver payloads brutos do parceiro por defeito.

## 7. Modelo de dados futuro (não aplicado)

Tabelas propostas:
- `integration_providers`: catálogo interno de fornecedores e capacidades suportadas; sem credenciais.
- `business_integrations`: ligação por negócio, estado, ambiente, escopos e referências externas.
- `integration_secrets` ou secret store externo: material cifrado/gerido pelo servidor, sem SELECT de utilizadores.
- `integration_sync_runs`: início/fim, cursor, contagens, resultado e erro sanitizado.
- `vehicle_tracking_devices`: associação entre viatura, fornecedor, ligação e referência externa, com histórico de validade.
- `vehicle_telemetry_events`: eventos normalizados, idempotentes e tenant-scoped.
- `vehicle_positions`: posições históricas particionáveis/retentivas, separadas de eventos gerais se volume o justificar.
- `vehicle_insurance_policies`: metadados de apólices e origem/nível de verificação.
- `insurance_claims`: participação e estado de sinistro, com referência do parceiro.
- `partner_webhook_inbox`: eventos recebidos, estado de processamento, deduplicação e tentativas.

Todas as tabelas de negócio terão `business_id`, chaves estrangeiras compostas para impedir referências cruzadas, RLS + FORCE RLS, privilégios mínimos e auditoria. Não conceder acesso directo a segredos, tokens ou inbox de webhooks. Operações sensíveis passam por RPC/API controlada.

**Nenhuma tabela ou migration desta proposta foi criada ou aplicada ao Supabase.** O modelo deve ser revisto contra as migrations históricas em falta e o catálogo remoto antes de qualquer alteração de schema.

## 8. Estratégia de implementação

### Fase A — fundação sem fornecedor
- Fechar contratos canónicos, permissões, auditoria, retenção e modelo de ligação.
- Criar interfaces TypeScript para adaptadores e normalizadores.
- Criar testes de contrato com fixtures sanitizadas.
- Preparar observabilidade, idempotência e segurança de webhook.
- Não activar recolha real nem guardar credenciais.

### Fase B — primeiro fornecedor de tracking
- Priorizar um fornecedor com API documentada e presença em Moçambique.
- Começar com uma única ligação de teste autorizada e uma viatura de teste.
- Importar veículos, posição, trajectos e eventos em modo read-only.
- Medir latência, qualidade, limites de API, custo, cobertura e tratamento de dados.
- Só depois disponibilizar mapas, histórico, alertas e regras de negócio.

### Fase C — seguros
- Iniciar por registo de apólice e documentos com origem claramente identificada.
- Integrar consulta de vigência e coberturas apenas se a seguradora fornecer API e autorizar a consulta.
- Integrar participação de sinistros e actualizações de estado numa segunda etapa.
- Manter sempre o estado de verificação e a data da última confirmação.

### Fase D — rede de prestadores
- Catálogo, pedidos, encaminhamento, acompanhamento e avaliação.
- API quando existir; portal operacional/manual quando não existir.
- Não criar marketplace financeiro nem assumir custódia de valores sem decisão comercial, jurídica e regulatória separada.

## 9. Primeiro candidato: Cartrack Moçambique

A Cartrack tem presença comercial em Moçambique e descreve serviços locais de localização, histórico de viagens, alertas, geocercas e monitorização de frota. O Developer Portal Cartrack documenta Fleet REST API para veículos, posições, viagens, eventos e webhooks, com credenciais emitidas pelo administrador Fleetweb e base URL por país. A documentação lista Cartrack Moçambique entre os países suportados.

Fontes públicas consultadas:
- https://developer.cartrack.com/
- https://developer.cartrack.com/docs/intro/
- https://www.cartrack.co.mz/gestao-de-frotas/
- https://www.cartrack.co.mz/recursos/perguntas-frequentes/

Isto demonstra viabilidade técnica potencial, não confirma que a conta de qualquer cliente RentFlow tenha API habilitada, que a API tenha custo zero ou que a Cartrack aceite o modelo de integração proposto. É necessário confirmar endpoints/escopos, limites, preços, SLA, base URL de Moçambique, webhooks disponíveis e autorização para partilha dos dados.

## 10. Critérios de aceitação antes de produção

- Duas empresas independentes não conseguem consultar ligações, veículos, posições, apólices ou sinistros uma da outra.
- Credenciais não aparecem em browser, app móvel, logs, erros ou respostas.
- Eventos repetidos não duplicam estado; eventos atrasados não fazem regredir a posição mais recente.
- Revogação corta acesso e sincronização.
- Webhooks sem assinatura válida, expirados ou repetidos são recusados/neutralizados.
- Falhas e limites do fornecedor não bloqueiam o núcleo RentFlow.
- Dados apresentados incluem origem, instante de observação e estado de actualização.
- Consentimento, finalidade, acesso, retenção e eliminação estão documentados.
- Testes de integração com fornecedores reais só usam contas e veículos autorizados.
- Aceitação transversal, testes reais e segurança integrada ficam no M7.

## 11. Limites desta intervenção

Esta branch prepara a arquitectura e a especificação. Não inclui credenciais, chamadas a fornecedores, recolha de localização real, alterações ao schema remoto, deploy, preview, merge ou activação de parceiros. O trabalho deve continuar em branches/PRs e respeitar a directiva de não executar deploy ou merge sem autorização explícita.

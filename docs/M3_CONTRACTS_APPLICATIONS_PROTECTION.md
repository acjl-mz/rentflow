# M3 — Contratos, aplicações e protecção: plano de execução e contratos de domínio

**Estado:** M3.1 em implementação; criação de contratos e emissão versionada implementadas na branch de trabalho. Modelos configuráveis, confirmação do locatário, entregas/devoluções e protecção permanecem por implementar.  
**Milestone:** M3.  
**Branch:** `feat/m7-super-admin-and-business-web`.

## 1. Objectivo

Entregar os percursos documentais e de mobilidade que ligam uma reserva M2 a um contrato consultável pelo locador e locatário, com entrega/devolução e evidências, sem duplicar identidade, tenancy, clientes, viaturas ou reservas do Core/M2.

## 2. Fatias de entrega

| Fatia | Resultado | Dependências |
|---|---|---|
| M3.1 — Contratos | Contrato associado a negócio, reserva, viatura e cliente; geração a partir de modelo | Core + M2 |
| M3.2 — Modelos e versões | Modelos configuráveis, identidade visual, versões imutáveis e arquivo | M3.1 |
| M3.3 — Percurso do locatário | Link seguro, consulta e confirmação do contrato, histórico | Auth/identidade + M3.1 |
| M3.4 — Entrega | Checklist, quilometragem, combustível, acessórios, estado, fotografias e confirmação das partes | Contrato + Storage |
| M3.5 — Devolução | Registo equivalente, comparação com entrega e divergências | M3.4 |
| M3.6 — Protecção | Garantia opcional, registo de ocorrências, evidências e QR de consulta | Contrato + entregas/devoluções |

## 3. Modelo de domínio proposto

### Contract
- Identificador, negócio e reserva de origem.
- Cliente/locatário, viatura e período contratado.
- Estado de ciclo de vida, datas de emissão, disponibilização e confirmação.
- Referência à versão documental emitida.
- Snapshot dos dados e condições que não podem mudar retroactivamente.

### ContractTemplate
- Negócio proprietário, nome, estado e configuração visual.
- Conteúdo/estrutura versionada; não guardar segredos nem HTML executável arbitrário.
- Um modelo alterado não modifica contratos já emitidos.

### ContractVersion
- Contrato, número de versão, snapshot documental, hash, autor e data.
- Imutável após emissão; correcções produzem nova versão com trilho de auditoria.
- A confirmação do locatário referencia exactamente uma versão/hash.

### Handover / Return
- Contrato, tipo de evento, data/hora, quilometragem, combustível, acessórios, estado e notas.
- Participantes/confirmadores e timestamps.
- Evidências anexadas com metadados e Storage privado.
- Registo de divergências e trilho de auditoria.

### ProtectionCase
- Contrato/negócio, categoria, descrição, estado, datas e responsável.
- Evidências e histórico de alterações.
- Não inferir cobertura de seguro nem prometer decisão de seguradora.

## 4. Regras invariantes

1. Todos os objectos são tenant-scoped e usam chaves/foreign keys compostas para impedir referências cruzadas entre negócios.
2. Um contrato é criado a partir de uma reserva elegível; alterações posteriores da reserva não reescrevem o snapshot contratual.
3. Versões emitidas são imutáveis. Uma nova emissão gera nova versão e auditoria.
4. Uma confirmação do locatário identifica a versão exacta; abrir/visualizar não equivale a aceitar.
5. Links externos devem ser aleatórios, expirados/revogáveis, de uso limitado quando aplicável e armazenados apenas como hash; não concedem acesso a outros dados do negócio.
6. Evidências usam Storage privado, validação MIME/assinatura, limite configurado, autorização por negócio e URLs temporários.
7. Entrega e devolução são eventos distintos, preservados historicamente; não sobrescrever evidências da entrega ao registar devolução.
8. Garantias/cauções são opcionais e definidas pelo locador; não implementar custódia ou processamento de fundos neste milestone.
9. QR serve para consulta limitada/validável e não prova propriedade nem substitui documentos oficiais.
10. Toda a operação relevante é auditável; privilégios directos permanecem mínimos e RLS é obrigatório.

## 5. Contratos de interface e integração

- M3 consome IDs e contexto de negócio fornecidos pelo Core/M2; não cria tabelas paralelas de clientes, viaturas ou reservas.
- APIs devem validar sessão no servidor, membership/role e pertença de cada referência ao mesmo negócio.
- Uploads devem passar pelo Storage privado existente ou por bucket M3 separado se a classificação documental exigir isolamento; a decisão será registada antes da migration.
- Os contratos de API devem definir payloads, erros, idempotência, paginação e limites antes de dividir implementação entre UI, backend e DB.
- Business App e Customer App partilham os mesmos serviços e regras; a primeira fatia deve ser responsiva/PWA até existir decisão explícita sobre aplicações nativas.

## 6. Decisões que exigem confirmação antes de serem codificadas

| Decisão | Porquê | Regra provisória |
|---|---|---|
| Modalidade de confirmação/assinatura e validade jurídica | Não presumir equivalência legal de checkbox, OTP ou assinatura electrónica | Guardar confirmação de versão e evidência técnica; não rotular como assinatura legal sem validação |
| Campos obrigatórios do contrato e cláusulas padrão | Exigem conteúdo comercial/jurídico aprovado | Modelo configurável; sem cláusulas legais inventadas |
| Política de retenção e eliminação de documentos | Impacto legal e operacional | Preservar auditoria; não apagar automaticamente |
| Quem pode confirmar entrega/devolução em nome de cada parte | Define responsabilidades e prova | Participantes autenticados ou convite seguro; confirmar matriz de papéis antes da implementação |
| Valor, bloqueio e devolução de caução | Decisão comercial por reserva | Opcional; apenas registo documental, sem movimentação financeira em M3 |

## 7. Critérios de aceitação M3

- Contrato gerado com snapshot coerente com a reserva e o negócio.
- Modelo e versão com identidade visual e histórico imutável.
- Locatário acede por sessão ou convite seguro e confirma versão específica.
- Entrega e devolução guardam checklists, evidências e confirmações sem sobrescrever histórico.
- Ocorrências e garantias opcionais são rastreáveis.
- Isolamento tenant, RLS, least privilege e auditoria verificados.
- Testes unitários, API/DB, integração de domínio e regressão aprovados.
- E2E com sessões reais, aceitação jurídica e validação transversal ficam registadas segundo as gates aplicáveis; não são substituídas por mocks.

## 8. Estado e pendências

- [x] Âmbito de M3 decomposto em fatias verticais.
- [x] Entidades e invariantes de domínio definidos para orientar contratos API/DB.
- [x] Dependências com Core, M2 e Storage identificadas.
- [x] Decisões que não podem ser presumidas explicitadas.
- [ ] Confirmar modalidade de confirmação/assinatura e texto jurídico.
- [ ] Confirmar modelo de contrato e campos/cláusulas obrigatórios.
- [ ] Confirmar matriz de participantes na entrega/devolução.
- [ ] Definir política de retenção documental.
- [x] M3.1 — schema inicial, APIs autenticadas, interface Business Web e testes de contrato automatizados adicionados à branch; CI ainda em execução/não confirmado.
- [ ] M3.2 — modelos configuráveis, identidade visual e histórico de modelos.
- [ ] M3.3 — link seguro e consulta/aceitação do locatário (a modalidade jurídica continua por confirmar).
- [ ] M3.4/M3.5 — entrega/devolução e evidências.
- [ ] M3.6 — ocorrências, garantia opcional e QR.

**M3.1 — primeira fatia funcional:** código implementado na branch de trabalho, sujeito a CI e validação de schema. A criação de rascunho e emissão de versão não constitui assinatura nem aceitação jurídica. **M3 global permanece parcial**; não declarar o milestone fechado enquanto as fatias M3.2–M3.6 e as validações próprias não estiverem concluídas.

## 9. Regra de avanço paralelo

As fatias M3.1/M3.2 podem avançar em paralelo depois de estabilizados os contratos de domínio e os pontos de decisão. M3.3 depende da versão emitida e do mecanismo de convite; M3.4/M3.5 dependem do contrato e do modelo de evidências; M3.6 depende da estrutura de contrato/ocorrências. Integração e testes de domínio acompanham cada fatia, sem esperar pelo M7.

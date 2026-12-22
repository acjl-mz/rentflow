# M3 — Contratos, aplicações e protecção

**Estado do código:** M3.1–M3.7 com implementação técnica integrada na branch de trabalho; CI de domínio e engenharia aprovados no commit `3fbe2b1`. A API de pedidos de revisão foi reforçada com validação UUID comum, respostas HTTP distintas para ligação inválida, conflito de revisão e dados inválidos, e cabeçalhos privados sem cache. Migrations M3 não aplicadas à base de dados de produção.

## Comportamentos implementados

- Contrato criado a partir de reserva, com snapshot de viatura, locatário, período e valores.
- Modelos de contrato pertencentes ao negócio, com versões publicadas imutáveis e hash SHA-256.
- Emissão a partir de uma versão específica do modelo. Campos suportados: `{{contract_number}}`, `{{customer_name}}`, `{{vehicle}}`, `{{vehicle_registration}}`, `{{start_at}}`, `{{end_at}}`, `{{total_amount}}`, `{{currency_code}}`.
- Ligação temporária para consulta do locatário: token aleatório, hash SHA-256 em repouso, expiração e revogação das ligações activas do contrato.
- Registo pelo locador de entrega e devolução, com quilometragem, combustível, checklist e observações.
- Pedido de revisão pelo locatário através da ligação temporária. O prazo de resposta do locador é de 48 horas a partir do pedido. O endpoint distingue ligações inválidas/expiradas (404), pedido já aberto (409), dados inválidos (422) e falhas internas (500), sem expor detalhes SQL; as respostas não são armazenáveis em cache.
- A resposta final é guardada como revisão separada. O registo inicial e as evidências originais não são substituídos.
- Após expirar o prazo, o estado efectivo é apresentado como expirado e reconciliado quando ocorre nova operação; não existe aceitação automática.
- Upload privado de evidências PDF/JPEG/PNG até 10 MB, validação de assinatura do ficheiro, hash SHA-256 e acesso pelo locatário a URLs assinados de curta duração, emitidos apenas após validação da ligação activa e do ID da evidência.
- Registo de incidentes e configuração opcional de garantia/caução. O módulo não movimenta fundos.

## Segurança e limites

- Tabelas M3 com RLS e FORCE RLS, privilégios directos revogados e leitura apenas por membros do negócio.
- RPCs de escrita verificam sessão e papel de negócio; referências usam negócio/contrato.
- O portal público recebe apenas os dados do contrato associado ao token, não dados gerais do negócio. O caminho interno do Storage nunca é devolvido ao browser; a API valida token, evidência, contrato, expiração e revogação antes de emitir um URL assinado de curta duração.
- O conteúdo dos modelos é texto, não HTML executável.
- A emissão, consulta ou visualização do contrato não é apresentada como assinatura ou aceitação jurídica.
- A aplicação não define cláusulas legais obrigatórias, política de retenção, cobertura de seguro ou enquadramento jurídico da caução.
- O QR de verificação não foi activado: depende da decisão de âmbito formal e de regras de divulgação limitadas.

## Critérios ainda sem validação

- Execução SQL efectiva da migration M3 num ambiente de domínio reconciliado; CI estático não substitui execução PostgreSQL.
- Aplicação controlada das migrations num ambiente de domínio reconciliado; nenhuma alteração de schema de produção está autorizada por esta integração.
- Testes com sessões reais do locador e locatário, incluindo isolamento multi-tenant.
- Confirmação de notificações externas ao locatário; o fluxo gera link consultável, mas o envio por email/SMS/WhatsApp não foi activado sem canal aprovado.
- Política de retenção/eliminação documental e validação jurídica de modelos, confirmação e caução.
- Agendamento periódico global da expiração: migration M3.7 versionada para activar `pg_cron` e executar `private.expire_rental_inspection_reviews()` a cada cinco minutos. Continua por aplicar ao projecto remoto até autorização própria e validação PostgreSQL; a expiração nunca equivale a aceitação automática.

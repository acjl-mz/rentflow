# M3 — Contratos, aplicações e protecção

**Estado do código:** M3.1–M3.7 implementados na branch `feat/m7-super-admin-and-business-web`. Último commit validado: `088e787af76842f4cf12e389045e9891e7ee9319`. O workflow M3 `51183657461` terminou com SUCCESS: testes M3, TypeScript, ESLint e build de produção aprovados. O workflow de engenharia `51183657643` também terminou com SUCCESS.

**Estado da base de dados remota:** as sete migrations M3 constam do histórico do projecto Supabase `rentflow` (estado ACTIVE_HEALTHY). As onze tabelas M3 existem com RLS e FORCE RLS; os papéis `anon` e `authenticated` só têm SELECT directo nas tabelas M3. O bucket `rentflow-vehicle-documents` está privado, limitado a 10 MB e a PDF/JPEG/PNG. O job `rentflow-expire-inspection-reviews` está activo a cada cinco minutos e já tem duas execuções bem-sucedidas. O teste de contrato da base de dados em `supabase/tests/rentflow_m3_database_contract.sql` foi executado directamente no PostgreSQL remoto e passou. Não foram reaplicadas migrations nem alterado o schema nesta validação.

## Comportamentos implementados

- Contrato criado a partir de reserva, com snapshot de viatura, locatário, período e valores.
- Modelos de contrato pertencentes ao negócio, com versões publicadas imutáveis e hash SHA-256.
- Emissão a partir de uma versão específica do modelo. Campos suportados: `{{contract_number}}`, `{{customer_name}}`, `{{vehicle}}`, `{{vehicle_registration}}`, `{{start_at}}`, `{{end_at}}`, `{{total_amount}}`, `{{currency_code}}`.
- Ligação temporária para consulta do locatário: token aleatório, hash SHA-256 em repouso, expiração e revogação das ligações activas do contrato.
- Registo pelo locador de entrega e devolução, com quilometragem, combustível, checklist e observações.
- Pedido de revisão pelo locatário através da ligação temporária. O prazo de resposta do locador é de 48 horas a partir do pedido. O endpoint distingue ligações inválidas/expiradas (404), pedido já aberto (409), dados inválidos (422) e falhas internas (500), sem expor detalhes SQL; as respostas não são armazenáveis em cache.
- A resposta final é guardada como revisão separada. O registo inicial e as evidências originais não são substituídos.
- A expiração automática marca a revisão como expirada, preserva o registo original e não equivale a aceitação automática.
- Upload privado de evidências PDF/JPEG/PNG até 10 MB, validação de assinatura do ficheiro, hash SHA-256 e acesso pelo locatário a URLs assinados de curta duração, emitidos apenas após validação da ligação activa e do ID da evidência.
- Registo de incidentes e configuração opcional de garantia/caução. O módulo não movimenta fundos.
- Portal web do locatário com consulta do contrato, evidências e histórico de revisões. O acesso por ligação segura não exige instalação da aplicação.

## Segurança e limites

- Tabelas M3 com RLS e FORCE RLS, sem privilégios directos de escrita para `anon` ou `authenticated`; as escritas passam por RPCs controladas.
- RPCs de escrita verificam sessão e papel de negócio; referências usam negócio/contrato.
- O portal público recebe apenas os dados do contrato associado ao token, não dados gerais do negócio. O caminho interno do Storage nunca é devolvido ao browser; a API valida token, evidência, contrato, expiração e revogação antes de emitir um URL assinado de curta duração.
- O conteúdo dos modelos é texto, não HTML executável.
- A emissão, consulta ou visualização do contrato não é apresentada como assinatura ou aceitação jurídica.
- O QR de verificação não foi activado.
- A configuração da garantia/caução não movimenta, recebe nem devolve fundos.

## Critérios ainda pendentes de aceitação

- **Sessões reais e fluxo ponta a ponta:** existem três utilizadores Auth e duas memberships de locador, mas não existem viaturas, clientes, reservas, documentos, contratos ou inspecções. Não é possível comprovar o fluxo com dados operacionais reais sem criar dados fictícios; a validação ponta a ponta fica pendente até existir uma reserva real e um locatário real associado.
- **Aplicações móveis:** o portal web seguro do locatário está implementado; as aplicações móveis nativas Business App e Customer App não estão entregues nesta branch.
- **Notificações externas:** a API cria e devolve a ligação segura, mas ainda não a envia por email/SMS/WhatsApp. O canal e o prestador não estão aprovados/configurados; não foi inventada uma integração nem armazenada qualquer credencial.
- **Validação jurídica em Moçambique:** pendente de revisão formal por profissional jurídico. Devem ser aprovados os modelos e cláusulas, a forma de aceitação/assinatura, a distinção entre caução reembolsável e adiantamento, regras de retenção/eliminação documental, responsabilidade por danos e enquadramento de seguro. Até essa validação, a aplicação não declara validade jurídica nem automatiza retenção/devolução de garantias.
- **QR e regras de divulgação:** continuam dependentes de decisão formal sobre âmbito e dados que podem ser divulgados.

## Evidência e limites da validação

- CI M3: run `51183657461`, commit `088e787`, SUCCESS.
- CI engenharia: run `51183657643`, commit `088e787`, SUCCESS.
- PostgreSQL remoto: sete migrations M3 registadas; onze tabelas com RLS/FORCE RLS; bucket privado; duas execuções cron bem-sucedidas; asserções SQL M3 executadas e aprovadas; ficheiro de teste reproduzível adicionado ao repositório.
- A validação SQL e CI não substituem o teste de autenticação por sessões reais, a validação jurídica nem o teste de envio externo.
- M3 permanece na branch de trabalho. Não foi feito merge para `main` nem deploy.

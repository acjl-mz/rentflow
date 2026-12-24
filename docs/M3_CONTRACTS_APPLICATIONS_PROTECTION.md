# M3 — Contratos, aplicações e protecção

**Estado do código:** M3.1–M3.7 implementados na branch `feat/m7-super-admin-and-business-web`. O CI anterior no commit `088e787` passou para M3, TypeScript, ESLint e build. O CI documental mais recente no commit `b9dda88` também passou.

**Estado da base de dados remota:** sete migrations M3 constam do histórico do projecto Supabase `rentflow` (ACTIVE_HEALTHY). Onze tabelas M3 existem com RLS e FORCE RLS; `anon` e `authenticated` só têm SELECT directo nas tabelas M3. O bucket `rentflow-vehicle-documents` é privado, limitado a 10 MB e PDF/JPEG/PNG. O job `rentflow-expire-inspection-reviews` está activo de cinco em cinco minutos e tem execuções bem-sucedidas. As asserções SQL M3 foram executadas directamente no PostgreSQL remoto e passaram. Não foram reaplicadas migrations nem alterado o schema nesta revisão.

## Comportamentos implementados

- Contrato criado a partir de reserva, com snapshot de viatura, locatário, período e valores.
- Modelos pertencentes ao negócio, versões publicadas imutáveis e hash SHA-256.
- Emissão a partir de uma versão específica do modelo.
- Ligação temporária do locatário com token aleatório, hash SHA-256 em repouso, expiração e revogação.
- Registo pelo locador de entrega e devolução, com quilometragem, combustível, checklist e observações.
- Pedido de revisão pelo locatário; prazo operacional de resposta do locador de 48 horas.
- Resposta final guardada como revisão separada; registo inicial e evidências originais preservados.
- Expiração automática sem aceitação automática.
- Evidências privadas PDF/JPEG/PNG até 10 MB, validação de assinatura do ficheiro, hash SHA-256 e URLs assinados de curta duração.
- Registo de incidentes e configuração opcional de garantia/caução. O módulo não movimenta fundos.
- Portal web do locatário com consulta do contrato, evidências e histórico de revisões.

## Segurança e limites

- Tabelas M3 com RLS e FORCE RLS, sem privilégios directos de escrita para `anon` ou `authenticated`; escritas passam por RPCs controladas.
- RPCs verificam sessão e papel de negócio.
- Portal público recebe apenas dados associados ao token; Storage paths não são expostos.
- Modelos são texto, não HTML executável.
- Emissão, consulta ou visualização não são apresentadas como assinatura ou aceitação jurídica.
- QR: migration, RPCs, endpoints, página pública, controlos de emissão/revogação, gerador SVG local vendorizado (licença MIT), exportação e estilos de impressão implementados na branch. O workflow M3 passou com TypeScript, ESLint e build no commit `24094f65`; o workflow de engenharia desse commit falhou num teste de permissões não relacionado com QR, cuja asserção foi corrigida. O commit `136ed1a` está em nova validação CI. Migration QR não aplicada ao Supabase.
- Garantia/caução não recebe, movimenta nem devolve fundos.

## Pendências e decisões actualizadas em 23-12-2026

### Adiadas por decisão do responsável
- **Sessões reais e fluxo ponta a ponta:** existem actualmente 3 utilizadores Auth, 2 memberships de utilizadores e 2 negócios no projecto remoto. O fluxo operacional com viaturas, clientes, reservas, contratos e inspecções reais fica adiado para M7. A existência de utilizadores não será confundida com validação de ponta a ponta.
- **Notificações externas:** envio por email/SMS/WhatsApp fica adiado. A API continua a criar e devolver o link seguro; não foi escolhida uma transportadora nem armazenada credencial.

### Trabalho M3 em curso
- **Aplicações móveis:** base React Native + Expo implementada para Business App e Customer App. A Business App já autentica via Supabase, carrega memberships activas, permite seleccionar o negócio e consulta um resumo operacional sujeito a RLS. A Customer App já aceita token/link HTTPS da origem configurada e deep link `rentflow-customer://rental/<token>`, consulta contrato/inspecções/histórico, abre evidências privadas, permite pedir revisão e submeter fotografias adicionais por endpoint token-scoped com validação de assinatura, limite de 4 MB, hash SHA-256 e Storage privado. O token temporário permanece apenas em memória. CI M3 foi ampliado para validar TypeScript móvel e exportar as variantes Android. Ainda pendentes: funcionalidades operacionais completas da Business App, captura/upload nativo pelo locador, builds instaláveis, testes em dispositivos e aceitação real M7. Detalhe em `docs/M3_MOBILE_APPS_ARCHITECTURE.md`.
- **QR:** implementação técnica na branch inclui emissão/revogação, verificação pública, gerador SVG local e exportação imprimível. Rate limiting partilhado, testes de dispositivo, validação integrada e aplicação da migration continuam pendentes. Âmbito e segurança em `docs/M3_QR_VERIFICATION_SPEC.md`.
- **Validação jurídica:** pesquisa normativa e matriz preliminar concluídas em `docs/M3_LEGAL_REVIEW_MOZAMBIQUE.md`. A aprovação formal continua dependente de profissional jurídico habilitado em Moçambique.

## Evidência e limites

- PostgreSQL remoto: sete migrations M3 registadas; onze tabelas com RLS/FORCE RLS; bucket privado; scheduler activo; teste SQL M3 aprovado.
- CI M3 no commit `24094f65`: SUCCESS, incluindo testes M3, TypeScript, ESLint e build. CI M2 no mesmo commit: SUCCESS. Engineering nesse commit falhou apenas no teste de permissões de papéis de leitura; a asserção foi corrigida no commit `136ed1a`, com CI M3/M2/Engineering em execução na última consulta.
- CI documental no commit `b9dda88`: SUCCESS.
- Sessões reais e envio externo estão expressamente adiados; não são bloqueios para o trabalho técnico actual, mas permanecem critérios de aceitação M7.
- M3 continua na branch de trabalho. Não foi feito merge para `main` nem deploy.

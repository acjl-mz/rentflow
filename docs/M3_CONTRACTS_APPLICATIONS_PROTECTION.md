# M3 — Contratos, aplicações e protecção

**Estado do código em 25-12-2026:** contratos/modelos, APIs Core Bearer, Business App e Customer App estão implementados na branch de integração M3. Os workflows Engineering, M2 e M3 passaram no commit b33fcc7; o workflow M3 incluiu TypeScript móvel e exportações Android Business/Customer. Isto valida o código e os contratos automatizados, não a execução real contra o schema remoto.

**Estado da base de dados remota (consulta read-only em 25-12-2026):** o projecto rentflow está ACTIVE_HEALTHY e contém as migrations M3 até 20261222100000_m3_schedule_inspection_review_expiry. As três migrations seguintes existentes na branch — QR (20261223120000), upload de evidências do locatário (20261224100000) e ciclo de estado de ocorrências (20261224120000) — ainda não constam do histórico remoto; a consulta ao catálogo confirmou que os respectivos objectos/RPCs não existem. Não foram aplicadas migrations remotas. A divergência histórica de oito migrations Core remotas sem ficheiros-fonte na branch continua documentada em docs/SUPABASE_HISTORICAL_RECONCILIATION.md; por isso, não executar db reset local nem assumir uma cadeia reproduzível até recuperar fontes autênticas ou aprovar baseline próprio.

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

## Estado e pendências actualizados em 25-12-2026

### Implementado e validado por CI
- **Contratos e modelos:** criação a partir de reserva, versões publicadas imutáveis, emissão por versão e ligações temporárias tokenizadas com expiração/revogação.
- **Core API:** contexto comum SSR/Bearer; a API valida access token, membership activa, negócio seleccionado e papel/permissões no servidor.
- **Business App:** clientes e viaturas (registo/consulta/edição), reservas e transições, extensões, selecção de modelos e emissão de contratos, ocorrências, inspecções, revisões, evidências e gestão de ligações do locatário.
- **Customer App/portal:** acesso por ligação temporária, contrato, inspecções, evidências, pedido/histórico de revisão e submissão de fotografias.
- **CI de domínio:** Engineering, M2 e M3 aprovados no commit b33fcc7; M3 inclui TypeScript móvel e exportações Android Business e Customer.

### Pendente de integração/validação de domínio
- **Migration QR 20261223120000:** código, RPCs, endpoint e interface existem na branch; migration não aplicada ao remoto, pelo que emissão/revogação/verificação não estão validadas contra a base real.
- **Migration de upload Customer 20261224100000:** endpoint token-scoped e validação de ficheiro implementados; colunas/RPCs necessárias ainda não existem no remoto.
- **Migration de estado de ocorrências 20261224120000:** RPC e endpoint implementados; função ainda não existe no remoto. A validação também passou a rejeitar estado SQL NULL.
- **Contrato SQL M3:** asserções foram ampliadas para verificar QR, upload Customer, RPCs e grants; ainda não foram executadas porque os objectos das três migrations acima estão ausentes.
- **QR rate limiting:** limitação distribuída por IP/token ainda não implementada. Não afirmar protecção contra abuso.
- **Reprodutibilidade local:** oito migrations Core antigas constam do histórico remoto sem ficheiros-fonte na branch. Não criar migrations históricas artificiais nem aplicar reset local até existir baseline autêntico e aprovado.
- **Revisão jurídica:** pesquisa e matriz preliminar concluídas; parecer formal por profissional habilitado em Moçambique permanece pendente. Até lá, não apresentar modelos como legalmente aprovados nem movimentar cauções.
- **Builds instaláveis, testes físicos, sessões reais e aceitação transversal:** permanecem no âmbito M7/lançamento, não são confundidos com os exports Android do CI.

### Decisões e limites preservados
- O locador regista a inspecção inicial; o locatário pode pedir revisão. O locador dispõe de 48 horas desde o pedido para responder; o original e o histórico são preservados e a expiração não aceita automaticamente.
- Garantias/cauções são apenas registadas; o módulo não recebe, retém, movimenta nem devolve fundos.
- QR verifica apenas registo RentFlow, nunca propriedade, licenciamento, seguro ou regularidade oficial.
- Sessões reais e aceitação E2E transversal permanecem M7.
- Nenhuma migration remota, merge, deploy, preview ou build Vercel foi executada nesta intervenção.
## Evidência e limites

- CI no commit b33fcc7: Engineering Checks SUCCESS; M2 Domain Validation SUCCESS; M3 Contract Domain Validation SUCCESS, incluindo exportações Android Business e Customer.
- Consulta Supabase read-only em 25-12-2026: migrations remotas terminam em 20261222100000; rental_contract_certificates, rental_inspection_evidence.customer_access_link_id, public.update_rental_incident_status e RPCs de upload Customer/QR estão ausentes.
- Os workflows verdes validam testes de código, TypeScript, ESLint, build Web e exports Android; não substituem a aplicação/validação das três migrations pendentes nem a aceitação M7.
- O projecto Supabase continua ACTIVE_HEALTHY. A única issue de segurança devolvida pelo advisor foi a protecção nativa contra passwords comprometidas desactivada, já aceite/documentada e fora do âmbito a alterar.
- PR #5 permanece Draft e aberta; PR #6 GPS independente.

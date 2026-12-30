# RentFlow — pacote de aceitação de produção
## Versão 1.0 | ambiente principal | Web

> **Estado:** plano de execução e evidência. Não representa aprovação comercial, legal ou fiscal. Não autoriza pagamentos reais, alteração de percentagens, deploy ou utilização de dados pessoais de clientes sem controlo.

## Regras de execução
- Supabase principal: `dgkegqtthjvnlnfmkamu`. Não criar branches pagos.
- Não executar deploy, preview, build de Vercel ou merge sem autorização específica.
- Não mudar a regra de distribuição global 80/20 já registada.
- Dados de teste devem ter marcador inequívoco e nunca ser confundidos com operações comerciais.
- Não confirmar pagamentos por SQL nem inventar referências bancárias. Usar sandbox oficial do PSP ou comprovativo de teste identificado como tal, seguido da revisão pelo papel financeiro.
- Não usar a conta Outlook de Lucas Mota como back-office. É cliente/inquilino.
- Preservar registos originais e histórico de revisão.

## A. Contrato oficial
1. Submeter `docs/legal/CONTRATO-ALUGUER-VEICULO-MOZAMBIQUE-RASCUNHO.md` a advogado habilitado em Moçambique e contabilista/fiscalista.
2. Registar parecer, identidade profissional, data, versão e hash do documento aprovado.
3. Resolver todos os pontos bloqueantes no documento.
4. Apenas Super Admin autenticado pode publicar versão global, por RPC auditado.
5. Criar contrato a partir de versão publicada e confirmar `template_version_id`, snapshot imutável, hash, número e documento final.
6. Verificar que alterações posteriores ao modelo não alteram contratos emitidos.

## B. Storage — comprovativo de teste
1. Criar ficheiro sintético com marca d'água “TESTE — SEM VALOR FINANCEIRO”, sem dados bancários ou pessoais reais.
2. Carregar através do fluxo autenticado da aplicação, no bucket privado `rentflow-payment-proofs`.
3. Confirmar metadados: bucket, path, MIME, tamanho, SHA-256, actor e ligação à transacção.
4. Confirmar download com papel autorizado; confirmar que utilizador sem vínculo não consegue ler.
5. Confirmar que URL assinada expira e que objecto não é público.
6. Reconciliar o hash do objecto com o hash registado na tabela de provas.
7. Remover apenas ficheiros de teste por fluxo auditado; conservar evidência da execução.

## C. Revisão de inspecção
1. Cliente acede ao portal por token válido e solicita revisão de uma inspecção de teste.
2. Locador entra numa sessão autenticada independente e vê apenas a sua empresa.
3. Locador regista resposta fundamentada, evidências e decisão.
4. Confirmar actor, timestamp, prazo de 48 horas, estado e revisão append-only.
5. Confirmar que auto original, contestação e resposta permanecem consultáveis.
6. Confirmar que cliente recebe a decisão e não pode editar a resposta do locador.

## D. Pagamento, distribuição e ledger
1. Criar cobrança de teste separada, marcada `TEST_ONLY`.
2. Preferir sandbox do prestador de pagamentos com callback assinado e referência de sandbox. Se não existir sandbox, limitar-se a validar rejeição/pendente e não fabricar uma liquidação.
3. Confirmar assinatura/autenticidade do callback, idempotência e reconciliação.
4. Só após confirmação verificável, executar o RPC oficial de liquidação.
5. Confirmar duas parcelas calculadas pela regra global vigente: 80% locador e 20% plataforma; moeda MZN; arredondamento determinístico.
6. Confirmar ledger balanceado, source_id, settlement_id, distribution_id e chaves idempotentes.
7. Repetir callback: não pode duplicar distribuição nem lançamentos.
8. Testar reversão por fluxo oficial: gerar entradas compensatórias, nunca apagar entradas originais.
9. Verificar que pagamento pendente/rejeitado não gera distribuição nem ledger de liquidação.

## E. Papéis e isolamento
Executar com sessões reais e separadas, não apenas JWT simulado:
- Super Admin: configurações globais, auditoria e publicação de modelos; não recebe papel de locador por defeito.
- Locador/owner: apenas dados da própria empresa e operações permitidas.
- Cliente Lucas Mota: apenas portal e dados associados aos seus contratos; não é membro do back-office.
- Segundo locador: validar isolamento cruzado A/B em UI e API.
Registar hora, utilizador, papel, empresa, browser, passos, resultado esperado/real e evidência. Não guardar tokens, cookies ou passwords nos relatórios.

## F. Auditoria legal/fiscal
Obter parecer escrito para:
- Licenciamento e requisitos de aluguer de veículos sem condutor.
- IVA e documentos fiscais do aluguer, caução, danos e encargos.
- Tratamento da comissão da plataforma e regra 80/20.
- Recebimento/liquidação de valores por conta do locador e eventual enquadramento regulatório de pagamentos.
- Retenções na fonte e obrigações de IRPC/IRPS conforme a natureza e residência das partes.
- Protecção de dados, bases de licitude, prazos de conservação, direitos, segurança e partilha com prestadores.
- Assinatura electrónica, prova de aceitação, arquivo e foro.
Não configurar taxas fiscais no produto por analogia ou por uma taxa genérica sem validação por operação e sujeito passivo.

## G. Inspecção E2E de produção
- Confirmar URL, commit, estado do deployment e variáveis de ambiente sem expor segredos.
- Testar login/logout, refresh, recuperação, permissões e revogação de sessões.
- Testar fluxo completo reserva → contrato → entrega → portal cliente → contestação → resposta → cobrança → comprovativo → confirmação → distribuição → ledger → reconciliação/reversão.
- Testar falhas de rede, repetição de pedidos, idempotência, expiração de token, acesso revogado e isolamento.
- Validar UI desktop e dispositivos físicos; capturar evidência sem dados sensíveis.
- Nenhuma etapa é aceite só por CI; guardar evidência observável.

## Registo de evidências
| ID | Área | Actor/role | Evidência | Resultado | Estado |
|---|---|---|---|---|---|
| RF-ACC-01 | Contrato | Super Admin | parecer + versão publicada + hash | pendente | BLOCKED |
| RF-ACC-02 | Storage | Locador/Finance | objecto + hash + download autorizado/negado | pendente | BLOCKED |
| RF-ACC-03 | Inspecção | Cliente + locador | revisão + resposta + histórico | pedido aberto existente | BLOCKED |
| RF-ACC-04 | Pagamento | Finance | callback sandbox validado | sem callback real/sandbox | BLOCKED |
| RF-ACC-05 | 80/20 + ledger | Finance | distribuição + diário balanceado | pendente | BLOCKED |
| RF-ACC-06 | Papéis | 3 sessões reais | evidência de cada sessão | pendente | BLOCKED |
| RF-ACC-07 | Legal/fiscal | advogado + fiscalista | parecer assinado | pendente | BLOCKED |
| RF-ACC-08 | Produção E2E | QA | relatório e evidências | pendente | BLOCKED |

## Critério de encerramento
A aceitação Web só fecha quando todos os itens bloqueantes forem aprovados, os registos de evidência estiverem anexados, não existirem regressões críticas e a versão publicada corresponder ao commit e à migração validados. A publicação é uma autorização separada.

# M3 — Especificação de verificação QR do RentFlow

**Estado em 25-12-2026:** migration QR aplicada com sucesso no Supabase remoto. Tabela e RPCs de emissão/revogação/verificação existem; grants confirmados, incluindo acesso público apenas à verificação. O contrato SQL M3 passou. A implementação do rate limiting distribuído está preparada nesta branch; depende da aplicação da migration incremental 20261225070000 no ambiente remoto e da validação pós-aplicação. Jornada funcional real e revisão jurídica formal continuam pendentes.
**Finalidade:** permitir a terceiros verificar se um registo/certificado foi emitido pelo RentFlow e se continua activo.  
**Não é:** certificado de propriedade, registo automóvel, alvará, seguro, atestado policial, prova de inexistência de ónus ou assinatura electrónica do contrato.

## 1. Princípios

1. O QR aponta exclusivamente para um endereço HTTPS do domínio oficial RentFlow.
2. O QR transporta um token aleatório opaco, não um UUID sequencial nem dados pessoais.
3. A base de dados guarda apenas o hash SHA-256 do token.
4. A verificação pública devolve o mínimo de informação necessário.
5. O titular/locador pode revogar o certificado; a consulta passa a mostrar “revogado”.
6. A emissão e a revogação são auditadas e limitadas a utilizadores autorizados do negócio.
7. A verificação não pode ser usada para inferir propriedade legal nem conformidade perante autoridades.

## 2. Dados públicos permitidos

Resposta recomendada:
- Estado: válido, revogado ou não encontrado.
- Código público aleatório do certificado.
- Data de emissão.
- Nome público do operador/negócio, apenas quando configurado como informação pública.
- Impressão digital abreviada do documento (hash parcial), se houver documento associado.
- Aviso: “Verificação de um registo emitido pelo RentFlow. Não constitui prova oficial de propriedade, licenciamento, seguro ou inexistência de ónus.”

Nunca devolver:
- Nome, telefone, email, NUIT ou documento de identificação do locatário.
- Número completo de documento pessoal.
- Morada, data de nascimento ou assinatura.
- Fotografias, evidências, Storage paths ou URLs assinados.
- Valor, condições financeiras ou datas completas do aluguer.
- Dados internos de reserva, contrato ou negócio.

## 3. Ciclo de vida

1. Utilizador autorizado solicita emissão a partir de contrato emitido.
2. Backend gera token aleatório de alta entropia e código de certificado.
3. Backend guarda o hash do token, relação contrato/negócio, data, autor e estado.
4. Backend constrói URL público de verificação.
5. Interface gera localmente um SVG QR com biblioteca vendorizada e licença MIT; o ficheiro pode ser descarregado e impresso.
6. Consulta pública valida o token através de RPC de leitura protegida por limites distribuídos por IP e token; o armazenamento conserva apenas buckets hash e contagens.
7. Utilizador autorizado pode revogar; não se apaga o histórico.
8. Reemissão gera novo token e revoga o anterior, mantendo a trilha.

## 4. Segurança

- Token com 256 bits de entropia, codificado como 64 caracteres hexadecimais minúsculos (32 bytes aleatórios).
- Hash SHA-256 em repouso; token original não é persistido.
- Comparação por hash no servidor; respostas indistinguíveis para token inválido/inexistente.
- Rate limiting distribuído por IP (60 pedidos/minuto) e token (10 pedidos/minuto), com contadores atómicos no Postgres e buckets hash. A protecção só fica activa depois da migration incremental 20261225070000 ser aplicada no ambiente.
- Respostas com `Cache-Control: no-store`, `Referrer-Policy: no-referrer` e sem indexação.
- Sem endpoints públicos de pesquisa por matrícula, nome, número de contrato ou UUID.
- RPC pública sem privilégios de escrita; tabela com RLS/FORCE RLS e escrita por RPC autenticada.
- Revogação imediata e auditada.
- Não reutilizar o token de acesso temporário do portal do locatário como token de QR.

## 5. Integração no M3

- Secção “Verificação QR” no detalhe do contrato emitido.
- Acções: emitir, visualizar, imprimir, revogar e reemitir.
- Página pública `/verify/[token]` com estados claros.
- QR não aparece em contratos em rascunho ou anulados.
- O código QR deve apontar para o domínio de produção apenas após domínio e deployment aprovados; em ambientes de teste usa o host do ambiente.
- O certificado deve manter referência ao hash da versão emitida, não a um conteúdo mutável.

## 6. Critérios de aceitação

- Token não previsível e nunca armazenado em claro.
- QR válido abre a página pública e mostra apenas dados permitidos.
- QR revogado/inválido não revela dados do contrato.
- Contrato anulado ou certificado revogado nunca aparece como válido.
- Rotação/reemissão invalida o token anterior.
- Testes cobrem autorização de emissão/revogação, isolamento por negócio, enumeração, cache e ausência de PII.
- O texto de verificação inclui sempre o aviso de não equivalência a certificação oficial.

## 7. Dependências

- Aprovação do texto público e nome do emissor.
- Definição do domínio canónico RentFlow para URLs definitivos.
- Gerador QR local implementado no frontend, sem enviar tokens a serviços QR de terceiros.
- Migration e RPCs próprias aplicadas incrementalmente, sem alterar as migrations M3 anteriores. A emissão valida a origem canónica antes de criar o certificado, evitando registos activos sem URL devolvido.
- Revisão jurídica do texto e do âmbito de divulgação.

**Decisão de segurança:** QR confirma apenas a autenticidade e o estado de um registo RentFlow. Não afirma nem sugere propriedade ou regularidade oficial da viatura.

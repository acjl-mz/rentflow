# RentFlow — memorando preliminar de enquadramento legal e fiscal (Moçambique)
## Versão 0.1 | 29 de Dezembro de 2026

> **Classificação: PRELIMINAR — NÃO É PARECER JURÍDICO, FISCAL OU REGULATÓRIO.**
>
> Este memorando organiza fontes públicas consultadas e decisões que têm de ser confirmadas por advogado e contabilista/fiscalista habilitados em Moçambique. Não autoriza operação comercial nem parametrização automática de impostos.

## 1. Licenciamento do operador rent-a-car

- O portal oficial do Ministério dos Transportes e Logística apresenta serviços de Alvará para empresas, incluindo a actividade Rent-a-Car: https://balcaovirtual.mtl.gov.mz/
- O Ministério publicou procedimentos de licenciamento para aluguer sem condutor, que referem, entre outros, inspecção dos veículos, apólice de seguro, vistoria das instalações, modelo de contrato e tabela de preços: https://www.mtc.gov.mz/attachments/article/160/procedimentosparalicenciamento.pdf
- O Boletim da República, I Série, n.º 250, 24.º suplemento de 2025, contém disposições sobre transporte de aluguer com/sem condutor, licença e frota. Cópia consultada: https://www.yaoinformatica.co.mz/Conselho_provincial/BR_250_I_SERIE_24.%C3%82%C2%BA%20SUPLEMENTO_2025.pdf

**Decisão exigida:** advogado deve confirmar o diploma vigente e a transição entre procedimentos antigos e o regulamento de 2025; confirmar se cada locador RentFlow possui alvará, licença individual dos veículos, inspecção, seguro e frota conforme aplicável. A plataforma não deve presumir que a viatura cadastrada está licenciada para rent-a-car.

## 2. IVA e tributação da operação

- A Lei n.º 10/2025, de 29 de Dezembro, alterou o Código do IVA, incluindo regras expressas para bens e serviços digitais. Texto legal consultado: https://miramar.co.mz/wp-content/uploads/2026/01/Tax_Update_Key_Amendments_to_Mozambican_Tax_Legislation_1767376440.pdf
- O portal da AT consultado apresenta taxa geral de 17%: https://www.at.gov.mz/servicos/impostos
- Fontes profissionais sobre as alterações de 2026 reportam taxa de 16% para o conjunto específico de serviços digitais previsto nas alterações, não devendo ser confundida com a taxa geral aplicável a outras operações: https://www.ey.com/pt_mz/technical/tax-alerts/alteracoes-ao-regulamento-do-codigo-do-iva e https://www.dlapiperafrica.com/pt/mozambique/insights/2026/Changes-to-the-Value-Added-Tax-Code-

**Decisão exigida:** o contabilista deve confirmar a taxa e o regime aplicável ao aluguer de viaturas, à comissão/serviço RentFlow, a cauções, indemnizações, multas reembolsadas, cancelamentos e serviços de terceiros. Não codificar 16% ou 17% como taxa universal. A taxa do serviço digital e a taxa do aluguer podem ter enquadramentos distintos.

## 3. Intermediação digital e retenção nos pagamentos

- O comunicado da AT divulgado em 4 de Dezembro de 2026 descreve obrigações para entidades que intervêm no processamento, facilitação, liquidação, compensação, intermediação ou pagamento de operações tributáveis digitais. Cobertura do comunicado: https://miramar.co.mz/miramar-news/economia/autoridade-tributaria-regula-retencao-de-impostos-sobre-bens-e-servicos-digitais-em-mocambique-04-12-2026-100927
- A EY descreve obrigações de retenção/liquidação por entidades que intervêm nessas operações e recomenda análise casuística: https://www.ey.com/pt_mz/technical/tax-alerts/alteracoes-ao-regulamento-do-codigo-do-iva
- A Lei n.º 10/2025 e os Decretos n.º 70, 72 e 73/2026 devem ser lidos na versão oficial e em conjunto com os regulamentos aplicáveis.

**Decisão exigida:** obter parecer sobre se RentFlow é mero fornecedor SaaS, intermediário digital, agente de cobrança, representante do locador ou entidade que recebe/liquida valores. Identificar quem é o fornecedor legal do aluguer, quem recebe o pagamento, quem emite factura/recibo, quem retém e entrega imposto, e se o PSP/banco tem obrigação própria. Não assumir que a regra de distribuição 80/20 equivale ao tratamento fiscal.

## 4. Modelo de fundos e regra 80/20

A configuração técnica existente é 80% locador / 20% plataforma, em MZN. Esta percentagem é uma regra de distribuição interna e não determina:
- titularidade dos fundos antes do settlement;
- se o valor de 20% é comissão, prestação de serviço ou outra receita;
- se o valor é calculado sobre preço bruto, base tributável ou valor líquido de impostos;
- quem suporta estornos, chargebacks, cauções e reembolsos;
- o documento fiscal emitido por cada parte;
- retenções na fonte e reconhecimento contabilístico.

**Decisão exigida:** aprovar um contrato de intermediação/serviços entre plataforma e locador, política de liquidação, mapa de contas, facturação e reconciliação. Até lá, não alterar a regra global nem executar pagamentos reais.

## 5. Protecção de dados e cibersegurança

- O INTIC comunicou em Dezembro de 2026 que a proposta de Lei de Protecção de Dados Pessoais permanecia em apreciação na Assembleia da República, enquanto as Leis n.º 13/2026 (Segurança Cibernética) e n.º 14/2026 (Crimes Cibernéticos) estavam em vigor: https://intic.gov.mz/mocambique-prepara-adesao-a-convencao-de-budapeste-para-reforcar-o-combate-aos-crimes-ciberneticos/
- Isto não dispensa a observância de deveres de privacidade, confidencialidade, segurança, contratos, direitos de personalidade e obrigações sectoriais já aplicáveis.

**Decisão exigida:** advogado deve confirmar o estado legislativo na data de lançamento, bases legais de tratamento, avisos de privacidade, direitos dos titulares, prazos de conservação, transferências internacionais, contratos com subprocessadores e procedimento de incidentes. A RentFlow deve manter acesso mínimo, buckets privados, trilho de auditoria e revogação.

## 6. Assinatura e arquivo electrónico

A aceitação de contratos electrónicos, prova de identidade, integridade, assinatura, timestamp e arquivo deve ser confirmada à luz da legislação moçambicana aplicável e dos serviços de certificação reconhecidos. Não presumir que clicar num botão ou abrir um link tokenizado equivale a assinatura qualificada.

## 7. Documentos necessários para parecer final

1. Certidão comercial, NUIT, alvará/licença e documentos da frota de cada locador piloto.
2. Apólices, inspecções, modelo de contrato, tabela de preços e regras de caução.
3. Diagrama real do fluxo de fundos: cliente → PSP/banco → plataforma/locador → liquidação.
4. Contrato PSP, taxas, titularidade das contas, política de chargeback e prazos de settlement.
5. Contrato de intermediação RentFlow–locador e política de comissão.
6. Amostras de factura/recibo e lançamentos contabilísticos propostos.
7. Aviso de privacidade, mapa de dados, fornecedores cloud/PSP e retenção.
8. Regras de cancelamento, reembolso, danos, multas, cauções e resolução de litígios.

## 8. Conclusão preliminar

A RentFlow pode preparar tecnicamente os campos, documentos, auditoria e trilhos de prova descritos. **Não há base para declarar conformidade legal/fiscal integral sem a confirmação documental de cada locador e parecer formal sobre o papel da plataforma no fluxo de pagamento e intermediação.** A publicação do modelo contratual permanece bloqueada até aprovação profissional e validação do regime de licenciamento vigente.

# RentFlow — plano transversal de experiência e interfaces

**Data:** 25-12-2026  
**Branch de consolidação actual:** `feat/m4-payments-distribution`  
**Objectivo:** alinhar as experiências Super Admin, Business Web/Business App e Customer Web/Customer App com o modelo de negócio e os requisitos dos milestones, sem antecipar capacidades de backend não implementadas.

## Princípios de produto

1. RentFlow é um ecossistema único com experiências e permissões distintas; não são três produtos isolados.
2. O ecrã deve reflectir a tarefa do utilizador, o estado real do domínio e a próxima acção permitida.
3. A interface nunca substitui a autorização do servidor, RLS, validação transaccional ou isolamento multi-tenant.
4. Usar linguagem de negócio, datas e moeda localizadas (`pt-MZ`, moeda do negócio), estados traduzidos e identificadores humanos. UUIDs e payloads técnicos não são conteúdo de interface.
5. Estados vazios orientam a primeira acção; estados pendentes distinguem espera, revisão, falha e conclusão. Não apresentar sucesso optimista quando o servidor não confirmou.
6. Componentes e tokens partilhados devem manter identidade visual, responsividade, acessibilidade, foco visível e comportamento consistente em Web e Mobile.
7. Funcionalidade não implementada, integração externa pendente e dependência jurídica devem ser explicitamente identificadas; não criar botões que prometam operações inexistentes.

## Matriz de experiência por milestone

| Milestone | Utilizador / jornada | Requisitos de negócio que a UI deve servir | Critérios transversais de interface |
|---|---|---|---|
| M1 — Core | Utilizador, membro de negócio | Autenticação, recuperação de acesso, perfil, criação e selecção de negócio, memberships, isolamento | Onboarding orientado; contexto do negócio sempre visível; papel legível; formulários validados; erro recuperável; nunca expor dados de outro tenant |
| M2 — Operações | Owner/admin/manager/operations | Frota, documentos da viatura, clientes, reservas, disponibilidade, extensões e histórico | Dashboard com métricas reais; calendário e filtros; estados traduzidos; preço/período claros; decisões de extensão com histórico; acções segundo permissões; evitar alterar manualmente estado de viatura que pertence ao ciclo de reserva |
| M3 — Contratos e protecção | Locador e locatário | Modelos/versionamento, emissão, link temporário, entrega/devolução, checklist, evidências, incidentes e revisão | Documento legível e versionado; snapshot não substitui documento; relatório original preservado; pedido de revisão visível; prazo operacional de 48h explicado sem sugerir aceitação automática; QR com limites claros; cauções sem movimentação |
| M4 — Pagamentos e distribuição | Locatário, financeiro, locador | Cobranças, comprovativos, revisão manual, regras e ledger de distribuição | Distinguir cobrado/confirmado/pendente/em aberto; pagamento directo ao locador; comprovativo não confirma; comissão e parcela do locador claramente identificadas; distribuição não significa transferência |
| M5 — Carteira contabilística e liquidação | Locador e papéis financeiros autorizados | Painel financeiro, ledger, beneficiários, estados de liquidação, falhas, reprocessamento, reversões e reconciliação; execução apenas em sandbox até aprovações externas. O modelo operacional posterior determina pagamento directo ao locador, sem custódia/transferência pelo RentFlow. | Mostrar valor calculado/a liquidar/em processamento/liquidado/falhado, beneficiário, referência, origem, reconciliação e trilho de auditoria; nunca simular fundos disponíveis nem executar B2C real sem aprovação expressa. |
| M6 — Microgestão, BI e comercialização | Proprietário e gestão do negócio | Despesas, rentabilidade por viatura, relatórios, BI, licenciamento, planos, serviços premium, funcionalidades incluídas e limites comerciais aprovados. | Separar indicadores operacionais, financeiros e comerciais; filtros por período; origem e actualização dos dados; métricas accionáveis; preços/limites apenas quando aprovados; não simular previsões nem dados inexistentes. |
| M7 — Super Admin e aceitação integrada | Super administrador, suporte/governação e todos os perfis | Governação global, gestão de negócios/utilizadores, suporte, auditoria, segurança e E2E integrado, segundo escopo aprovado | Navegação global separada do tenant; privilégios globais explícitos; visão de estado e auditoria; nunca inferir super admin a partir de metadata editável; testes multi-tenant e de dispositivos |

## Implementações transversais já preparadas nesta branch

- **M1:** validação defensiva dos registos de negócio no onboarding e fallback para nomes vazios.
- **M2:** estados da frota traduzidos, resumo de disponíveis/alugadas/manutenção/inactivas e orientação quando a frota está vazia.
- **M3:** checklist de inspecção legível no portal do locatário; estados de revisão traduzidos; remoção do fallback que imprimia snapshot interno em JSON; arquivo contratual mostra contexto humano da reserva quando disponível.
- **M4:** saldos por cobrança e resumo financeiro consolidado; reserva de valores em comprovativos pendentes; limite de submissão no portal; linguagem comercial para comissão e parcela do locador.
- **Shell Business:** navegação usa a matriz comum de permissões e adapta-se a ecrãs estreitos.

Estas alterações são melhorias de interface e testes de regressão; **não reabrem nem reaceitam formalmente M1, M2 ou M3**.

## Lacunas que exigem auditoria antes de implementar

1. Usar `docs/RENTFLOW_MASTER_DIRECTIVE.md` (secções 3.7–3.10, 4, 6, 7 e 9) como fonte funcional de M5/M6. A decisão posterior de pagamento directo ao locador prevalece sobre o fluxo anterior de fundos via ALINVEST; M5 regista e reconcilia valores, mas não movimenta fundos reais.
2. Inventariar todas as páginas e componentes M2/M3/M7 nas respectivas branches e comparar os seus contratos de API, papéis e estados com a branch de consolidação.
3. Rever a experiência Super Admin: o ecrã actualmente identificado é essencialmente informativo/placeholder; não inventar acções de governação sem APIs, auditoria e autorização implementadas.
4. Rever reserva, extensões, documentos da frota, incidentes, templates, perfil, autenticação e notificações com o mesmo padrão de loading/empty/error/success, acessibilidade e responsividade.
5. Fazer validação visual real em larguras mobile/tablet/desktop e E2E autenticado por papel e tenant.

## Regras de controlo

- Não misturar alterações de branches de milestones sem comparação de ancestry, contratos e dependências.
- Desenvolvimento apenas em branches/PRs; sem merge ou deploy sem autorização explícita.
- Não criar branches pagas do Supabase, não executar reset, não fabricar migrations históricas e não aplicar migrations remotas sem autorização própria.
- M7 mantém aceitação integrada, sessões reais multi-tenant, regressão transversal e validação em dispositivos.
- Parecer jurídico formal em Moçambique permanece externo; interface não pode apresentar modelos, assinatura, QR, caução ou liquidação como juridicamente aprovados sem essa validação.

## Estado

Este documento é uma matriz de alinhamento e plano de execução. Não representa fecho de milestone, aprovação visual final ou aceitação E2E.

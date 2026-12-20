# RentFlow — M2 Implementation Status

**Milestone:** M2 — Business Web e gestão operacional  
**Branch:** `feat/m2-business-web-operations`  
**Base:** `3a0e1e02a216ebdbaeee2456b9f09ae996a933e1`  
**Estado inicial:** 0% — iniciado, implementação funcional por executar.

## Âmbito M2

M2 implementa a experiência RentFlow Business Web e os domínios operacionais iniciais:
- Dashboard operacional alimentado por dados reais do negócio activo.
- Gestão de frota e estados operacionais.
- Registo e arquivo documental de viaturas.
- Gestão de clientes.
- Reservas e calendário.
- Disponibilidade, conflitos de período e extensões.
- Fluxos operacionais e histórico/auditoria.

**Fora do M2:** os 40% transferidos do M1 pertencem integralmente ao M7: autenticação real, recuperação de palavra-passe, perfil/workspace com sessão real, super administrador e testes multi-tenant com sessões independentes. Não contar esses itens como trabalho ou progresso M2.

## Ledger único de execução

| ID | Entrega | Estado | Evidência | Próxima acção |
|---|---|---|---|---|
| M2-01 | Reconciliar arquitectura e schema actual com os domínios M2 | Em curso | Branch criada a partir do fecho documental do M1; schema actual contém apenas identidade, negócios, memberships, settings e auditoria | Mapear entidades, relações, estados, constraints e políticas RLS |
| M2-02 | Modelo de dados de frota e documentos | Por iniciar | Nenhuma tabela M2 validada | Desenhar migration incremental e políticas tenant-aware |
| M2-03 | API de frota e documentos | Por iniciar | Nenhum endpoint M2 implementado | Implementar validação server-side e autorização por negócio |
| M2-04 | Interface de frota e documentos | Por iniciar | Existe apenas estrutura de workspace e estilos/protótipo | Construir lista, detalhe, criação/edição e estados vazios |
| M2-05 | Modelo/API/interface de clientes | Por iniciar | Nenhum módulo M2 validado | Definir dados mínimos e protecção de dados pessoais |
| M2-06 | Modelo/API/interface de reservas e calendário | Por iniciar | Nenhum módulo M2 validado | Definir estados, regras de período e prevenção de conflitos |
| M2-07 | Disponibilidade e extensões | Por iniciar | Nenhum fluxo M2 validado | Definir cálculo de disponibilidade e regras de extensão |
| M2-08 | Dashboard operacional real | Por iniciar | Nenhuma métrica operacional persistida | Ligar indicadores apenas a dados reais |
| M2-09 | Auditoria e testes de integração | Por iniciar | Audit events do Core existem; cobertura M2 inexistente | Testar isolamento por business_id, permissões, fluxos e regressões |
| M2-10 | Validação M2 e critérios de fecho | Por iniciar | Sem execução | CI, E2E, TypeScript, ESLint, build e validação funcional |

## Regras técnicas

- Não alterar `main`; trabalhar nesta branch.
- Não aplicar migrations nem alterar Auth/schema remoto sem autorização expressa. Preparar migrations incrementais versionadas e validar localmente/CI.
- Todas as operações de negócio devem validar a membership activa e o papel no servidor; não confiar em IDs enviados pelo cliente.
- RLS em todas as tabelas expostas; queries e mutations sempre limitadas ao negócio activo e à autorização do utilizador.
- Não criar dados operacionais fictícios para preencher dashboards. Estados vazios devem ser honestos.
- Não declarar entregas concluídas sem evidência de testes e integração.
- Não criar deploy adicional. A publicação de M1 aguarda CI e build Preview final READY e segue a autorização pontual já dada.
- Preservar o plano Supabase Free e as exclusões de autenticação/palavras-passe já aprovadas.

## Estado percentual

M2: **0%**. A criação da branch e deste ledger é preparação de execução, não conclusão funcional.

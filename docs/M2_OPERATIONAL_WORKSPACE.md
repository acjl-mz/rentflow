# M2 — continuação da gestão operacional
**Data:** 21 de Dezembro de 2026  
**Branch:** `feat/m7-super-admin-and-business-web`

## Entregas desta intervenção
- Calendário com filtro por viatura ou frota completa; contagem de reservas pendentes/confirmadas por dia e consulta dos registos associados.
- Resumo diário de viaturas operacionalmente disponíveis, distinguindo estado operacional de disponibilidade real por reserva.
- Agenda com pesquisa por matrícula, marca, modelo e cliente; filtro por estado; rótulos de estado em português; acções de confirmação, cancelamento e conclusão.
- Dashboard com contagens tenant-scoped, distribuição do estado operacional da frota e próximas reservas pendentes/confirmadas.
- Indicadores não apresentam total contratado como receita recebida, nem confundem o estado operacional da viatura com a disponibilidade calculada pelo calendário.
- A interface continua a usar as APIs autenticadas e o contexto de negócio activo; não foi introduzida escrita directa a partir do browser nem cálculo financeiro definitivo no cliente.

## Estado M2
- Dashboard: primeira camada operacional implementada; métricas e próximas reservas.
- Frota: CRUD existente; documentação de viaturas ainda por implementar.
- Clientes: CRUD existente.
- Reservas e calendário: criação, transições, conflito temporal e filtros operacionais.
- Extensões: por implementar; requer modelo de dados e regras explícitas para extensão contratual, preço incremental e prevenção de conflitos.
- Entregas/devoluções: por implementar; requer registo de checklist, quilometragem, combustível, evidências e confirmação das partes.
- Documentação: arquivo de documentos da viatura por implementar; requer Storage privado, metadados, políticas RLS e ciclo de vida documental.

## Restrições
- Nenhum schema remoto ou Storage de produção foi alterado nesta intervenção.
- Não foram executados testes de aceitação intermédios; estes permanecem centralizados em M7.
- Não houve merge nem deploy.

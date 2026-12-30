# Instruções obrigatórias para agentes — RentFlow

## Directiva primária
Antes de qualquer prompt, sessão, tarefa, alteração de código, revisão, teste, decisão técnica ou documentação, consultar integralmente `docs/RENTFLOW_MASTER_DIRECTIVE.md`. Consultar novamente em cada novo prompt, sem excepção. Esta directiva é a fonte primária de verdade do projecto.

## Protocolo de execução
1. No início de cada nova sessão, ler integralmente a directiva e este ficheiro; em cada novo prompt, reconsultar a directiva vigente.
2. Após a consulta, avançar directamente para a próxima intervenção técnica compatível. Não apresentar relatórios, resumos ou diagnósticos introdutórios.
3. Não inventar preços, comissões, limites, integrações, estados, requisitos ou decisões comerciais não aprovadas.
4. Preservar o Modelo B de distribuição e liquidação, distinguindo cobrança, distribuição e liquidação.
5. Manter Business Web, Business App e Customer App integradas no mesmo RentFlow Core, dados, autenticação e regras de negócio.
6. Implementar regras financeiras no backend; nunca confiar às interfaces os cálculos ou valores financeiros definitivos.
7. Respeitar multi-tenant, isolamento por negócio, RLS, segurança por defeito, auditoria e protecção documental.
8. Tratar dependências regulatórias, jurídicas e de prestadores como pendentes até validação formal. Não activar fluxos de fundos reais sem as aprovações previstas na directiva.
9. Não executar micro-intervenções nem alterações fragmentadas. Agrupar o trabalho em intervenções robustas, extensas e transversais, executadas end-to-end, cobrindo desenho, implementação, documentação, testes, segurança e validação.
10. Não enviar relatórios intermédios ou progresso parcial durante a execução. No final de cada intervenção, apresentar o relatório obrigatório de fecho definido na secção 14.11 da directiva primária, incluindo percentagem própria da intervenção, percentagem do milestone, entregas, evidências de validação, pendências exactas para fechar intervenção/milestone e percentuais M1–M7/global.

## Proibição de deploy sem autorização individual
- Regra normal: só propor/executar deploy quando o milestone estiver a 100% (implementação, integração, testes e validação concluídos). Não propor nem executar por iniciativa própria deploy de milestone incompleto.
- Excepção: uma ordem expressa e inequívoca do responsável pode autorizar deploy de milestone ainda incompleto; essa excepção não altera a directiva.
- Em qualquer cenário, cada deploy exige autorização prévia, explícita e inequívoca. Aprovação de código, commits, intervenção ou testes não é autorização de deploy.
- Cada autorização explícita permite apenas um deploy que alcance sucesso/READY. Depois desse sucesso, a autorização fica consumida e qualquer novo deploy exige nova autorização explícita.
- Se o deploy falhar antes de sucesso, não se presume autorização para nova tentativa; pedir nova autorização antes de repetir, salvo autorização adicional expressa.
- Uma autorização pontual nunca revoga, suspende ou altera esta directiva, nem autoriza deploys futuros. Só uma decisão expressa destinada especificamente a alterar esta regra pode fazê-lo.
- Não modificar as configurações da conta/projecto Vercel para bloquear a integração Git ou auto-deploy; cumprir a autorização individual sem impor limitações técnicas.
- Não alterar configurações Vercel para bloquear integração Git, auto-deploy ou deploy hooks. O agente deve respeitar a autorização individual sem impor limitações técnicas à conta.
- Alterações e commits no GitHub, testes locais e validações sem publicação são permitidos.

## Hierarquia e conflitos
- A directiva prevalece sobre suposições, padrões automáticos e instruções antigas não formalizadas.
- Uma instrução posterior explícita do responsável pode alterar uma decisão; registar a substituição na directiva antes ou juntamente com a implementação.
- Se uma decisão essencial estiver em falta ou houver conflito material, parar apenas a parte afectada e pedir a clarificação estritamente necessária.

## Continuidade
Em cada nova sessão, consultar as directivas e avançar logo para a próxima intervenção pendente, sem relatórios iniciais e sem pedir ao responsável para repetir decisões documentadas. Manter este ficheiro sincronizado com a directiva primária.


## Reclassificação formal do M1 — 20-12-2026

Por decisão expressa do responsável, o M1 foi reespecificado e fechado a 100% no âmbito técnico/estrutural revisto. Não declarar como concluídos os itens transferidos:
- M7: todos os 40% transferidos do M1 — login real/sessão/logout; recuperação e redefinição de palavra-passe; perfil, negócio e negócio activo com sessão real; modelo e atribuição segura de super administrador; testes multi-tenant com sessões independentes e contas reais.
- M2: inicia sem receber pendências do M1.
M2 deve avançar com o âmbito próprio de Business Web e gestão operacional. M7 deve concluir as entregas transferidas do M1 e validar isolamento multi-tenant. A transferência não equivale a conclusão funcional, não altera o estado das entregas pendentes e não autoriza merge ou deploy.
O estado e a média global devem seguir `docs/M1_ACCEPTANCE_STATUS.md` e a directiva principal.

## Estado e validação do projecto

- Em cada comunicação de conclusão, apresentar o percentual de fecho global e os percentuais individuais de M1 a M7. O cálculo global é a média simples dos sete milestones, salvo decisão formal diferente.
- Percentuais representam fecho funcional comprovado; não contar trabalho iniciado, validações pendentes ou testes adiados como concluídos.
- Os testes funcionais multi-tenant com utilizadores reais ficam adiados até existirem pelo menos duas contas registadas no RentFlow. Não criar utilizadores fictícios nem declarar o isolamento aprovado antes desses testes.
- O adiamento dos testes multi-tenant não impede a continuação dos restantes trabalhos do M1, mas mantém esse critério de aceitação pendente.


## Âmbito de autenticação — decisões do responsável
- Confirmação de email excluída do âmbito actual; não a tratar como bloqueio de M1.
- Não implementar nem contabilizar políticas locais de palavra-passe forte ou bloqueio local de palavras-passe comuns.
- Manter Supabase no plano Free; não propor upgrade pago para protecção nativa contra palavras-passe comprometidas.
- Não recolher credenciais. Atribuição de super administrador requer fonte global de autoridade validada no servidor.


## Validação distribuída e desenvolvimento paralelo — decisão de 21-12-2026

A centralização integral dos testes M1–M6 no M7 está revogada. Aplicar a secção 9 e a decisão 14.10 da directiva primária:
- Cada milestone executa e mantém evidência dos testes unitários, de contrato, integração e funcionais do seu domínio.
- M7 concentra integração transversal, regressão global, segurança transversal, E2E completas e aceitação final.
- Desenvolver em frentes paralelas UI, backend, dados/RLS, integrações e automação quando os contratos estiverem definidos; usar fixtures e simuladores tipados para desbloquear dependências, sem os confundir com integrações reais.
- Manter backlog único, grafo de dependências, incrementos verticais, integração contínua, WIP controlado e Definition of Ready/Done.
- Não esperar pelo M7 para validar o domínio; não declarar aceitação global antes do M7.
- Preservar todas as restrições de segurança, produção, plano Free, branches pagas, merge e deploy.

## Execução integral e comunicação orientada a resultados — decisão de 21-12-2026

- Executar cada intervenção de ponta a ponta e produzir avanço visível no código/produto; não substituir execução por planos, promessas, relatórios intermédios ou listas de próximos passos.
- Resolver directamente falhas de CI, TypeScript, lint, build, integração e dependências que estejam dentro do âmbito e possam ser corrigidas com segurança. Continuar até concluir a unidade funcional, não parar num commit intermédio.
- Não transferir ao responsável tarefas internas de engenharia, diagnóstico, validação ou consolidação. Só pedir uma decisão quando uma autorização ou dependência externa for realmente indispensável.
- A comunicação final deve limitar-se aos resultados concretos alcançados. Não incluir “próxima etapa”, “o que falta fazer a seguir” ou mensagens equivalentes.
- Esta regra não altera as autorizações individuais de deploy, merge, custos pagos ou mutações em produção definidas na directiva principal.


## Modelo transversal/paralelo e validação distribuída — decisão de 21-12-2026

- Aplicar o Roadmap e modelo de execução da secção 9 de `docs/RENTFLOW_MASTER_DIRECTIVE.md`; este substitui a centralização anterior de todos os testes M1–M6 no M7.
- Cada milestone valida o seu próprio domínio com testes unitários, de contrato, integração e funcionais, guardando evidências. M7 concentra integração transversal, regressão global, segurança transversal, E2E completas e aceitação final.
- Trabalhar em paralelo por frentes UI, backend, dados/RLS, integrações e automação quando existirem contratos estáveis, fixtures tipadas e dependências explícitas. Usar mocks apenas para desbloquear desenvolvimento; não os contar como integração real concluída.
- Manter backlog único, grafo de dependências, Definition of Ready/Done, incrementos verticais, integração frequente e WIP controlado. Bloqueios devem ser isolados à frente dependente sempre que haja trabalho paralelo seguro.
- Não esperar pela conclusão de todas as camadas nem pelo M7 para integrar e validar o domínio. Não declarar fecho de milestone sem critérios próprios e evidências; não declarar aceitação global antes do M7.
- Preservar proibição de deploy/merge sem autorização, mutações de produção sem autorização, branches Supabase pagas e utilizadores fictícios em produção.


## Relatório obrigatório por intervenção — decisão de 21-12-2026

- Apresentar no fim de cada intervenção um relatório claro, funcional e verificável; não basta comunicar commits ou percentagem global.
- Indicar percentagem de fecho da intervenção e base de cálculo, separada da percentagem do milestone.
- Identificar milestone, objectivo, entregas funcionais, áreas/ficheiros/commits e evidências (CI, testes, contratos, integração, validação funcional/segurança).
- Distinguir implementado, validado em ambiente de domínio, validado transversalmente no M7 e validado em produção. Não confundir CI verde, mocks ou inspecção de catálogo com validação E2E real.
- Enumerar exactamente o que falta para fechar intervenção e milestone, com estado, razão, dependência, evidência necessária e possibilidade de execução autónoma.
- Separar bloqueios técnicos, externos e de autorização. Continuar o trabalho seguro independente.
- Apresentar sempre M1–M7 e média global, justificando alterações com evidências.
- O relatório final não é relatório intermédio e não pode ser omitido por causa das regras contra actualizações repetitivas durante a execução.
- Manter este ficheiro sincronizado com a directiva primária.


## Transferência administrativa de validações reais pendentes para M7 — decisão de 21-12-2026

- Transferir para M7, como **“Pendente de confirmação administrativa”**, as duas validações M2 dependentes de testes reais: (1) fluxos funcionais integrados com sessões reais; (2) upload, download e remoção de documentos reais.
- A transferência remove estes itens como bloqueadores do avanço/fecho técnico do M2, mas não significa aprovação, validação ou conclusão. Não aumentar percentuais do M2 por mera transferência.
- M2 deve registar que a implementação e a preparação de validação de domínio estão concluídas quando houver evidência; M7 deve executar/organizar a confirmação administrativa com as contas reais existentes, ficheiros reais e evidências registadas.
- A confirmação M7 exige evidência de sessões autenticadas, permissões e isolamento entre negócios, fluxos operacionais completos e operações reais de Storage, incluindo negação de acesso não autorizado. Mocks, CI e inspecção de catálogo não substituem esta prova.
- Não recolher/guardar passwords ou tokens; não criar utilizadores fictícios; se as contas/sessões/ambiente não estiverem disponíveis, manter o item pendente e documentar a dependência.
- Esta transferência não impede o avanço de M2 nos restantes critérios nem o desenvolvimento paralelo de M3–M6. Não altera as regras de autorização individual para mutações de produção, merge ou deploy.
- Manter o registo cumulativo no backlog/relatório M7 e sincronizar este ficheiro com a directiva primária.


## Fecho técnico M2 — decisão de 21-12-2026

M2 está fechado a 100% no âmbito técnico e validação própria. Evidência: CI M2 run 50877704703 e Engineering run 50877755922 aprovados; migrations e catálogo remoto confirmados. Os dois testes reais transferidos permanecem no M7 como pendentes de confirmação administrativa e não bloqueiam o fecho M2. Não inferir autorização de merge ou deploy: cada release exige autorização individual explícita.


## Critérios de aceitação ajustados — decisão do utilizador de 30-12-2026

### Protecção contra palavras-passe comprometidas
- A protecção nativa do Supabase Auth será activada pelo utilizador apenas depois da configuração e validação final do sistema.
- Enquanto aguarda essa activação, o estado desactivado é uma decisão expressa e não constitui bloqueio de desenvolvimento, milestone ou aceitação técnica.
- Não alterar a configuração nem voltar a reportá-la como bloqueio.

### Storage e documentos
- A ausência de documentos reais de clientes/negócios no Storage remoto não bloqueia desenvolvimento nem aceitação técnica.
- Validar upload, leitura/download, metadados, integridade/hash, permissões, isolamento multi-tenant, expiração e remoção com fixtures sintéticas, não sensíveis e identificadas como teste.
- Preferir Supabase local isolado/descartável e evidências Playwright/CI. Não exigir documentos reais nem inserir fixtures no Storage de produção.
- Garantir estado vazio correcto na aplicação. Distinguir validação técnica de Storage com fixtures da existência de documentos reais de produção.

### Pagamentos simulados
- Aceitar testes determinísticos e repetíveis com adaptador simulado para validar cobrança, eventos, transições, taxas, distribuição 80/20, ledger e reconciliação.
- Identificar inequivocamente ambiente e origem simulados (provider simulated, referências SIM-/E2E-, fixtures e logs próprios), usando o contrato do adaptador de fornecedor sem misturar eventos reais e simulados.
- Eventos simulados podem validar lógica interna em ambiente de teste, mas nunca ser apresentados como confirmação de M-Pesa ou de outro fornecedor real.
- Não usar credenciais reais, iniciar pagamentos reais ou gravar confirmações sintéticas na base de dados de produção.

### Exclusões de intervenção do assistente
- Parecer jurídico formal e parecer fiscal formal estão expressamente fora das intervenções solicitadas ao assistente. Não os reabrir como bloqueios, tarefas técnicas ou pendências nos relatórios.
- Esta exclusão não permite inferir aprovações externas; apenas impede que estes itens sejam repetidos como bloqueios do desenvolvimento pelo assistente.

### Comunicação e percentagens
- Não repetir decisões tomadas como bloqueios. Separar critérios técnicos, decisões diferidas e evidências de teste.
- Recalcular percentagens com base nos critérios técnicos e nas evidências, sem descontar progresso por documentos reais ausentes, pela activação futura da protecção Auth ou pela falta de transacção real do fornecedor quando o fluxo simulado aprovado estiver implementado e validado.

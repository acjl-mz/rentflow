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
10. Não enviar relatórios intermédios, progresso parcial ou pedidos de aprovação para etapas internas. Concluir a intervenção antes de comunicar; no final, apresentar apenas conclusão concisa e pedido de aprovação da próxima intervenção, quando aplicável.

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


## Centralização de testes no M7 — decisão de 21-12-2026

Todas as actividades de testes intermédios, validação funcional, integração, regressão, segurança e aceitação dos M1–M6 ficam transferidas para o M7. M1–M6 concentram-se na construção das funcionalidades e infraestruturas dos respectivos âmbitos. Verificações técnicas locais indispensáveis ao desenvolvimento podem ser executadas, mas não são gates de aceitação nem campanhas de teste do milestone. Não repetir suites E2E ou relatórios de validação em cada módulo.

O foco imediato é construir a infraestrutura E2E comum: ambiente isolado e reproduzível, seed/reset idempotente, tenants e sessões de teste seguros, fixtures tipadas, simuladores de dependências externas, Supabase local/disposable sem tocar em produção, Playwright/API orchestration, health/readiness checks, logs/traces, isolamento por worker e matriz de cobertura. Após a infraestrutura estar estável, desenvolver os módulos; executar a campanha integrada completa no M7.

Não criar utilizadores fictícios em produção, não recolher credenciais humanas, não usar serviços financeiros reais nos testes e não deixar dependências externas indisponíveis bloquearem os cenários que possam correr com simuladores.

## Plataforma E2E centralizada — M7 (21-12-2026)
- Infraestrutura base no repositório: fixtures isoladas, UUID determinístico, reset, simuladores de email/Storage/pagamentos, guardas de host, readiness e evidências Playwright.
- Campanhas E2E e aceitação integrada são exclusivas do workflow M7; M1–M6 não têm gates E2E próprios. CI normal é apenas engenharia.
- Supabase local opcional e não ligado a remoto. Não aplicar migrations enquanto as oito históricas em falta não forem reconciliadas. Não reconstruir conteúdos por suposição.
- Não declarar estabilização antes de CI verde e execução M7 verde. Auth real e multi-tenant com sessões independentes continuam pendentes.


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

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


## Reporte obrigatório de progresso
- Em cada comunicação de estado ou conclusão, apresentar a percentagem global de fecho do RentFlow e as percentagens individuais de M1, M2, M3, M4, M5, M6 e M7.
- Basear os valores em evidência verificável de implementação e validação; não contar planeamento ou trabalho não testado como concluído.
- Usar critérios ponderados e consistentes que cubram requisitos, implementação, integração, testes, segurança, documentação e validação, conforme aplicável. O progresso global é a agregação dos milestones; enquanto não houver pesos aprovados, usar ponderação igual e declarar essa convenção.
- Distinguir execução de validação. Só declarar um milestone a 100% quando todos os critérios aplicáveis estiverem concluídos e validados. Não inventar percentagens quando faltarem evidências; assinalar a dimensão como não avaliada.
- Actualizar os percentuais após cada intervenção concluída e manter a directiva e este ficheiro sincronizados.

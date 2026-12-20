# RentFlow M1 — Reconciliação do histórico de migrations

**Data da verificação:** 20 de Dezembro de 2026  
**Projecto Supabase:** `dgkegqtthjvnlnfmkamu`  
**Branch:** `feat/m1-auth-core-hardening`

## Estado observado

- O histórico remoto do Supabase contém 14 versões aplicadas.
- O repositório contém seis ficheiros SQL em `supabase/migrations/`.
- Oito versões remotas não têm ficheiro SQL correspondente nesta branch.
- Os nomes e a ordem no histórico remoto não permitem reconstruir com segurança o conteúdo exacto das migrations ausentes.
- Por decisão expressa do responsável do projecto, as oito migrations históricas **não serão recuperadas, reconstruídas ou repostas**.
- A divergência está aceite como limitação documental não bloqueante para o desenvolvimento incremental.
- Não foi executada qualquer migration nesta revisão e o histórico remoto não foi alterado.

## Tratamento obrigatório

1. Não recuperar, reconstruir ou inventar os oito ficheiros históricos.
2. Não inserir versões históricas artificiais na tabela de histórico.
3. Não executar novamente migrations já aplicadas.
4. Não executar `migration repair` nem alterar o histórico remoto para ocultar a divergência.
5. Qualquer alteração futura à base de dados deve ser uma nova migration incremental, baseada no schema remoto actual, validada em ambiente apropriado e sem reescrever o histórico.

## Estado

**Limitação documental aceite — não bloqueante.** A ausência dos oito ficheiros não deve voltar a ser tratada como tarefa de recuperação. O desenvolvimento prossegue sobre o estado remoto actual, com alterações exclusivamente incrementais.

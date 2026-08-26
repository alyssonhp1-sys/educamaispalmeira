# Manual do Gestor Escolar — Educa+ Palmeira

Versão acadêmica / demonstração. Linguagem simples para o dia a dia da direção.

## Acesso

1. Abra o endereço informado pela Secretaria (na demo local: `http://127.0.0.1:5000`).
2. **Usuário:** código INEP da escola (na demo da Sol Nascente: `88000001`).
3. **Senha:** a senha pessoal. Na base de demonstração: `demo1234`.
4. No primeiro acesso de uma conta nova, o sistema pede uma senha com no mínimo 6 caracteres.

Use o ícone de engrenagem para trocar a senha. O ícone vermelho encerra a sessão.

## Funções principais

- Ver o resumo da escola (alunos ativos, sem turma, turmas).
- **Matricular** aluno (ficha com responsável — mãe e/ou pai).
- **Editar** dados do aluno.
- **Enturmar** quem está ativo e sem turma.
- **Inativar** matrícula (o cadastro e o CPF permanecem; não use isso no lugar de “transferido” no diário).
- Criar turmas, vincular professor à turma/disciplina.
- Abrir o diário em consulta (o lançamento de nota é do professor).
- Emitir **boletim**, **declaração**, **parecer** (infantil), **ficha** e **relatório** da turma.
- **Encerrar** o ano de uma turma: alunos saem da turma e ficam disponíveis para rematrícula.

## Fluxo de uso

1. Matricular o aluno (turma opcional).
2. Se ficou sem turma, use **Enturmar**.
3. Confira professores e disciplinas da turma.
4. Peça ao professor o lançamento no diário.
5. Na aba **Documentos** ou na lista de alunos, emita o papel que a família pediu.
6. No fim do ano letivo daquela turma, **Encerrar** e, no ano seguinte, enturmar de novo.

## Cuidados

- CPF não pode se repetir na rede.
- Só há vaga se a turma tiver capacidade e ainda não estiver cheia.
- Não é possível enturmar aluno já vinculado a outra turma: encerre o ano ou resolva a situação atual antes.
- Boletim e declaração exigem aluno **com turma**. Quem está aguardando rematrícula precisa ser enturmado de novo.
- Encerrar a turma **não apaga** o aluno.
- Documentos abrem em HTML; use o botão **Imprimir** do próprio documento (ou do navegador) quando for o caso.
- Frequência no sistema é o **total de faltas do bimestre**, lançado pelo professor — não há chamada diária nesta versão.

# Roteiro de demonstração — Educa+ Palmeira

Duração prevista: **8 a 10 minutos**.

Base: `instance/educamais_demo.db` (ver README). Abra [http://127.0.0.1:5000](http://127.0.0.1:5000).

Use somente dados fictícios. Não cadastre CPF real. Não exclua escolas nem a turma **5º Ano A Demo** (ela concentra notas e planejamentos). Para encerramento, use o **Pré II Demo**.

---

## Antes de começar (30 s, fora da fala)

1. `python scripts/gerar_dados_demo.py --destino instance/educamais_demo.db --confirmar` (acrescente `--substituir` se o arquivo já existir)
2. `$env:EDUCAMAIS_DATABASE_URI = "sqlite:///instance/educamais_demo.db"`
3. `python app.py`
4. Navegador em `http://127.0.0.1:5000`

---

## 1. Login do dirigente (≈ 45 s)

- **Usuário:** `admin`  
- **Senha:** `admin123`
- Clique em **Entrar**.

**Explicar:** autenticação com senha armazenada em hash e perfis distintos (RF01 / RNF02).

**Não mostrar:** tentativas repetidas de senha errada (lockout de 5 minutos).

---

## 2. Dashboard municipal (≈ 1 min)

- Tela inicial: painel da rede, totais de escolas, alunos, turmas e alunos em risco.
- Role até **Configurações Acadêmicas**.
- Mostre a **média mínima** vigente (6,0 na demo). Não precisa alterar na banca; se alterar, confirme a senha `admin123` e avise que o cálculo de todos os boletins passa a usar o novo corte (RF06).

**Explicar:** a Secretaria parametriza o critério de aprovação sem mudar código.

---

## 3. Escola e monitoramento (≈ 45 s)

- Na tabela **Escolas da rede**, localize **EMEF Demo Sol Nascente** (INEP `88000001`).
- Clique no ícone de olho (monitorar).
- Abra uma turma (por exemplo 5º Ano A) em modo leitura e volte.

**Explicar:** o dirigente acompanha a rede inteira; não lança nota (RF01, monitoramento municipal).

---

## 4. Gestor: aluno e cadastro (≈ 1 min)

- Sair (ícone vermelho) e entrar como gestor:
  - **Usuário:** `88000001`  
  - **Senha:** `demo1234`
- Dashboard da **EMEF Demo Sol Nascente**.
- Aba **Alunos**. Mostre **Carla Sem Turma Demo** em “Aguardando enturmação”.
- Clique em **Matricular Aluno**, preencha nome, um CPF fictício (ex.: `88000000000`) e o nome da mãe; turma pode ficar “Aguardando enturmação”. Salve.

**Explicar:** só o gestor cadastra aluno; CPF é único; responsável é obrigatório (RF02).

- Em um aluno existente (ex.: Ana), clique **Editar**, altere um campo (endereço) e salve.

---

## 5. Turma e enturmação (≈ 45 s)

- Ainda em Alunos, em **Carla Sem Turma Demo**, clique **Enturmar** → **5º Ano A Demo** → confirmar.

**Explicar:** enturmação é da direção, em turma ativa da própria escola (RF03).

- Aba **Em Curso**: abra o **5º Ano A Demo** (Abrir diário) só para mostrar a turma; volte.

---

## 6. Professores / alocação (≈ 20 s)

- Aba **Professores**: cite Maria e João já vinculados.
- Não precisa criar professor novo (primeiro acesso pediria senha `123456`).

**Explicar:** o professor só vê as turmas/disciplinas em que está alocado.

---

## 7. Professor: notas e faltas (≈ 1 min 30 s)

- Sair e entrar:
  - **Usuário:** `88011111111` (Maria Demo)  
  - **Senha:** `demo1234`
- Aba **Turmas, notas e faltas**.
- Em Português — 5º Ano A Demo, clique **Notas**.
- Selecione a disciplina **Português** (se o seletor não vier preenchido).
- Mostre a grade: N1/N2, MB, recuperações e situação calculada.
- Lance um valor simples (ex.: N1 do 1º bimestre de um aluno que ainda não tenha nota de Português) e **Salvar notas**.
- Clique na aba **Frequência**, mostre faltas **bimestrais**, salve se quiser.

**Explicar:** cálculo automático no servidor (RF05). Frequência **diária** do RF04 ficou fora desta versão; o que existe é o total de faltas no bimestre.

**Não abrir:** chamada diária (não existe).

---

## 8. Planejamento e coordenador (≈ 1 min 30 s)

Ainda como Maria:

- Aba **Planejamentos e feedback**.
- Mostre o plano **devolvido** com o recado da coordenação e, se der tempo, o campo **Corrigir e reenviar**.
- Aponte o plano pendente já enviado.

Sair e entrar como coordenadora:

- **Usuário:** `coord.sol.demo`  
- **Senha:** `demo1234`

- No topo: alunos em risco (Bruno em recuperação) e pendências de diário (RF08).
- Em **Planejamentos recebidos**, no item **pendente**:
  1. **Devolver** → escreva um feedback curto → enviar; **ou**
  2. **Aprovar** o plano pendente (se ainda estiver em análise).
- Já existe um plano aprovado do João para citar.

**Explicar:** coordenação avalia o plano com feedback obrigatório na devolução; não lança nota.

---

## 9. Boletim e documentos (≈ 1 min)

Sair e voltar ao gestor `88000001` / `demo1234`.

- Aba **Alunos** → **Ana Aprovada Demo** → **Boletim** (nova aba). Mostre médias e situação. Use **IMPRIMIR** só se quiser; o diálogo não abre sozinho.
- **Declaração** no mesmo aluno.
- Aba **Documentos**: turma **5º Ano A Demo**, disciplina **Matemática**, **Abrir relatório**.

**Explicar:** documentos oficiais da escola (RF07), em HTML para impressão (não é PDF nativo).

**Não emitir documento de aluno sem turma** (a interface avisa; a aba Alunos só oferece boletim/declaração se houver turma).

---

## 10. Encerramento e rematrícula (≈ 45 s)

Aba **Em Curso** → card **Pré II Demo** (não o 5º ano) → **Encerrar** → confirmar.

- Aba **Histórico**: a turma concluída aparece.
- Aba **Alunos**: **Elena Infantil Demo** fica sem turma (registro preservado).
- **Enturmar** de novo em outra turma infantil, se ainda houver ativa; senão explique que o aluno permanece na escola, apto à rematrícula.

**Explicar:** encerrar o ano não apaga o aluno nem o CPF; a rematrícula é uma nova enturmação (ciclo de vida do aluno).

---

## Mapa rápido requisito × cena

| Cena | Requisito |
| --- | --- |
| Login e troca de perfil | RF01, RNF02 |
| Dashboard municipal e média mínima | RF06, dashboard da Secretaria |
| Monitorar escola | RF01 (visão municipal) |
| Cadastrar / editar aluno | RF02 |
| Enturmar | RF03 |
| Notas e situação | RF04 (notas), RF05 |
| Faltas bimestrais | RF04 (parcial; diária não entregue) |
| Coordenação: risco e planos | RF08 + fluxo de planejamento |
| Boletim / declaração / relatório | RF07 |
| Encerrar e enturmar de novo | ciclo do aluno (preservação) |

## O que não demonstrar

- Frequência dia a dia
- PDF gerado pelo servidor
- Pesos de prova
- Portal dos pais, Censo, financeiro
- Exclusão de escola ou da turma 5º Ano A Demo
- Cinco senhas erradas seguidas

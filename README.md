# Educa+ Palmeira

Sistema web de gestão e monitoramento escolar da rede municipal de **Palmeira do Piauí**.

Centraliza cadastro escolar, diário de classe (registro de aula, frequência diária, notas e pareceres), calendário letivo, carga horária, documentos imprimíveis e o acompanhamento pedagógico da Secretaria e das escolas — com papéis, permissões e isolamento por unidade.

Esta é uma **versão acadêmica/demonstrável** desenvolvida no Projeto Integrador do curso de Tecnologia em Sistemas para Internet da UESPI. Trata-se de um **MVP funcional acadêmico** (backend, banco, autenticação, regras de negócio e suíte de testes), não de um produto comercial nem de um ambiente pronto para produção.

## Visão geral

O sistema atende a Secretaria Municipal e as escolas da rede. Cada perfil vê apenas o que a autorização permite: a Secretaria opera a rede; o gestor opera a própria escola; o coordenador valida o diário da escola; o professor registra aula, frequência e avaliações somente nas alocações em que está vinculado.

O fluxo operacional principal do professor é o **diário de classe** (`RegistroAula`): conteúdo (ou experiências, na Educação Infantil), metodologia, observação, quantidade de aulas e chamada P/F na mesma operação. A coordenação valida ou invalida esses registros; somente aulas **validadas** entram no cumprimento de carga e no total oficial de faltas.

O cálculo de médias e da situação acadêmica é feito no backend (`src/notas.py`). A interface React exibe e envia lançamentos; não é a fonte oficial do resultado.

## Principais funcionalidades

- Login com senha em hash Bcrypt, primeiro acesso obrigatório e troca da senha inicial
- Cadastro de escolas (INEP, oferta de Educação Infantil e/ou Ensino Fundamental)
- Cadastro de gestores, coordenadores, professores, disciplinas, turmas e alunos
- Enturmação, inativação de aluno (preserva CPF, notas e histórico) e transferência no diário
- Encerramento de turma: o aluno permanece na escola, sem turma, apto à rematrícula; um resumo anual é gravado em `HistoricoAnual`
- Diário de classe com registro de aula, frequência diária P/F e histórico
- Validação e invalidação de aulas pelo coordenador da escola (motivo obrigatório na invalidação)
- Notas do Ensino Fundamental (N1/N2, recuperações, prova final, médias e situação)
- Parecer descritivo por eixo na Educação Infantil
- Calendário letivo da rede (ano, períodos/bimestres, dias letivos, feriados, recessos, reposições)
- Carga horária prevista, grade semanal e acompanhamento do cumprimento
- Painéis de acompanhamento pedagógico da escola e da rede (gráficos e totais)
- Documentos HTML para impressão (boletim, declarações, ficha de matrícula, parecer, ficha de rendimento)
- Média mínima de aprovação parametrizável pela Secretaria

O envio de **planejamento pedagógico** (com feedback da coordenação) permanece no backend e em telas acessíveis por compatibilidade. Não é o fluxo principal do professor: a navegação padrão aponta para o diário de classe.

## Perfis e permissões

A autorização combina **papel** (ACL) com **escopo**. Gestor e coordenador ficam restritos à própria escola. O professor fica restrito às turmas/disciplinas da sua alocação. Dirigente e secretaria enxergam a rede.

| Papel | Escopo | Atua principalmente em |
| --- | --- | --- |
| Dirigente / Secretaria | Rede | Escolas, gestores, coordenadores, professores, média mínima, calendário letivo, matriz de cargas, monitoramento e acompanhamento da rede |
| Gestor escolar | Própria escola | Alunos, turmas, enturmação, alocação, carga/jornada, documentos administrativos, encerramento de turma |
| Coordenador pedagógico | Própria escola | Validação do diário, consulta ao calendário, indicadores da escola, parecer da Educação Infantil, relatório de turma |
| Professor | Alocações | Registro de aula e frequência, notas ou pareceres, ficha de rendimento da própria disciplina, parecer da Educação Infantil (turma alocada) |

Regras relevantes confirmadas no backend (`src/authz.py`):

- Somente o professor alocado lança notas, pareceres, aula e frequência; turma encerrada fica somente leitura.
- Coordenador **não** lança notas nem edita conteúdo/frequência já registrados; valida ou invalida a aula.
- Gestor **não** lança notas.
- Contas novas (escola, professor, coordenador, gestor gerado pela Secretaria) entram em primeiro acesso com senha temporária `123456` e devem defini-la no primeiro login (mínimo de 6 caracteres).
- Após cinco tentativas de senha incorreta, o login daquela conta é bloqueado temporariamente (cerca de 5 minutos, em memória no processo do servidor).

### Documentos: quem emite o quê

| Documento | Quem pode emitir |
| --- | --- |
| Boletim individual (Ensino Fundamental) | Dirigente/secretaria e gestor da escola do aluno |
| Declaração de matrícula e declaração de conclusão | Dirigente/secretaria e gestor da escola do aluno |
| Comprovante / ficha de matrícula | Dirigente/secretaria e gestor da escola do aluno |
| Parecer descritivo (Educação Infantil) | Dirigente/secretaria; gestor e coordenador da escola; professor **somente** se estiver alocado na turma infantil e o aluno estiver ativo |
| Relatório / ficha de rendimento da turma-disciplina | Quem pode consultar o diário (inclui o professor alocado naquela disciplina) |

O professor **não** emite boletim nem declarações. Aluno sem turma não recebe esses documentos até ser enturmado de novo.

## Diário de classe e frequência

O professor, na alocação, registra uma aula com:

- data;
- bimestre/período (pode ser sugerido pelo calendário a partir da data);
- quantidade de aulas (maior que zero);
- conteúdo ministrado (no Fundamental) ou experiências/atividades (na Educação Infantil);
- metodologia/estratégias;
- observação (opcional);
- frequência de todos os alunos ativos da turma (**P** presente / **F** falta) na mesma operação.

O registro nasce com status **pendente**. O coordenador da escola **valida** ou **invalida**. A invalidação exige motivo; o registro permanece no histórico. Conteúdo e chamada não são editáveis pela coordenação.

Impacto da validação:

- no acompanhamento de carga, contam as aulas **validadas** (pendentes e invalidadas não entram no percentual de cumprimento);
- no total oficial de faltas do boletim/relatório, faltas ligadas a `RegistroAula` só entram depois que a aula está **validada**.

### Frequência: mecanismo atual e legado

A frequência diária **está implementada**. Cada aluno recebe P ou F no `RegistroFrequencia` vinculado ao `RegistroAula`.

Há ainda o `RegistroFalta` bimestral (quantidade por bimestre e disciplina), preservado por compatibilidade. A chamada **não apaga** esses totais.

Prioridade no total oficial (`src/frequencia.py`):

1. Se existir fonte diária naquele bimestre (`RegistroFrequencia`, inclusive chamada antiga sem `registro_aula_id`), o total do bimestre vem dessa fonte — **sem misturar** com `RegistroFalta`.
2. Se não houver chamada/aula naquele bimestre, usa-se `RegistroFalta.quantidade` (legado).
3. O total anual do boletim é a soma dos totais bimestrais.

Aluno inativo ou fora da turma não entra na chamada.

## Calendário letivo e carga horária

### Calendário

A Secretaria configura o **ano letivo** (`AnoLetivo`): datas de início e fim, se está ativo, períodos/bimestres (`PeriodoLetivo`) e cada dia (`DiaCalendario`).

Tipos de dia: `LETIVO`, `FERIADO`, `RECESSO`, `NAO_LETIVO`, `REPOSICAO`. Contam como letivos apenas `LETIVO` e `REPOSICAO`.

A geração inicial preenche segunda a sexta como `LETIVO` e sábado/domingo como `NAO_LETIVO`. **Não é o calendário oficial pronto**: é uma base que a Secretaria ajusta (feriados, recessos, sábados letivos, reposições). Dias já configurados não são sobrescritos. Alterar o calendário **não apaga** registros de aula.

Permissões: somente dirigente/secretaria **altera** o calendário. Gestor, coordenador e professor **consultam**.

### Carga horária e grade (Ensino Fundamental)

Na alocação o gestor (ou a Secretaria) informa:

- carga horária prevista no ano (quantidade de aulas);
- aulas semanais;
- duração da aula em minutos;
- grade semanal mínima (`HorarioAlocacao`): dia da semana (0 = segunda … 6 = domingo) e quantidade de aulas naquele dia.

Não há horário de relógio (início/fim da aula).

O backend calcula, até uma data de referência:

- aulas previstas até a data (dias letivos/reposição × grade);
- aulas lançadas, validadas, pendentes e invalidadas;
- **percentual de cumprimento até a data:** aulas validadas ÷ aulas previstas até aquela data;
- **progresso anual:** aulas validadas ÷ carga horária prevista do ano.

Se não houver calendário ou grade, o cumprimento até a data não é calculado. Se a carga anual não estiver informada, o progresso anual também fica indefinido.

## Educação Infantil

A Educação Infantil **não** usa o modelo disciplinar do Fundamental.

Na turma podem ser configurados:

- tipo de jornada (`PARCIAL` ou `INTEGRAL`);
- carga horária diária;
- carga horária anual.

O `RegistroAula` **não exige disciplina**. O professor informa experiências/atividades, estratégias/metodologia, quantidade de aulas e frequência P/F. A avaliação do aluno é o **parecer descritivo** por eixo e bimestre (não há média numérica).

O indicador operacional da etapa compara dias letivos até a data com dias que já têm registro **validado**, e pode estimar carga prevista até hoje (dias letivos × carga diária), quando esses dados existem.

## Acompanhamento pedagógico

- **Gestor:** painel da própria escola — totais de carga, previstas até hoje, validadas, percentual até a data, tabela por professor/turma/disciplina, gráfico de barras e bloco específico da Educação Infantil.
- **Secretaria:** visão da rede (por escola), gráfico comparativo e monitoramento de uma unidade (`/monitorar/:id`), com o mesmo recorte de cumprimento.
- **Coordenador:** registros de aula da escola (pendentes/validadas/invalidadas), alunos em atenção (situação já calculada pelo motor de notas) e pendências de diário de notas/parecer. Não acessa o painel gerencial de carga da rede/escola.
- **Professor:** não acessa o acompanhamento gerencial; vê o próprio histórico de aulas e o cumprimento da alocação no diário.

Sem calendário configurado, o sistema informa que o cumprimento até a data não pode ser calculado e, quando houver carga prevista, o progresso anual usa apenas aulas validadas sobre essa carga.

## Arquitetura

- **Backend:** Flask, SQLAlchemy, Flask-Login, Flask-Bcrypt. API JSON e páginas HTML de documentos.
- **Frontend:** SPA React com Vite. Após `npm run build`, o Flask serve `frontend/dist`. Não é necessário manter o Vite em execução para usar o sistema.
- **Banco:** SQLite (`instance/educamais.db` por padrão). Adequado à versão acadêmica/demonstrável; não é a recomendação para um eventual ambiente comercial.
- **Segurança:** autenticação de sessão, senha apenas em hash Bcrypt, ACL por papel, isolamento por escola e por alocação do professor.
- **Cálculo acadêmico:** o backend é a fonte oficial (`src/notas.py` e `src/frequencia.py`). `frontend/src/notas.js` é espelho de apresentação.

Templates HTML antigos em `src/templates/` (dashboards legado) não são a interface corrente; a SPA React é o que o Flask entrega após o build. Os documentos de impressão continuam como templates HTML.

Na primeira inicialização de uma base vazia o sistema cria o usuário `admin` (demonstração) e as disciplinas padrão, sem redefinir senha já existente.

## Tecnologias

| Camada | Tecnologias |
| --- | --- |
| Backend | Python, Flask 3.0.3, Flask-SQLAlchemy 3.1.1, Flask-Login 0.6.3, Flask-Bcrypt 1.0.1 |
| Frontend | React 18, React Router 6, Vite 5 |
| Banco | SQLite |
| Testes | `unittest` (biblioteca padrão) |

## Requisitos

- Python 3.10 ou superior
- Node.js 18 ou superior (somente para instalar dependências e gerar o build do frontend)
- Navegador atual (Chrome, Edge ou Firefox)

## Instalação

Na raiz do projeto:

```bash
python -m venv venv
```

Ative o ambiente virtual:

- Windows (PowerShell): `.\venv\Scripts\Activate.ps1`
- Windows (CMD): `venv\Scripts\activate.bat`
- Linux/macOS: `source venv/bin/activate`

```bash
pip install -r requirements.txt
```

## Build do frontend

```bash
cd frontend
npm install
npm run build
cd ..
```

`npm run build` gera `frontend/dist`. Sem esse passo o Flask responde **503** na interface (a API continua existindo, mas a SPA não é servida).

## Banco de dados

Por padrão:

`instance/educamais.db`

Caminhos relativos em `EDUCAMAIS_DATABASE_URI` são resolvidos a partir da **raiz do repositório**.

Para apontar a base de demonstração, defina a variável **antes** de `python app.py`, na raiz do projeto:

PowerShell:

```powershell
$env:EDUCAMAIS_DATABASE_URI = "sqlite:///instance/educamais_demo.db"
```

CMD:

```bat
set EDUCAMAIS_DATABASE_URI=sqlite:///instance/educamais_demo.db
```

Linux/macOS:

```bash
export EDUCAMAIS_DATABASE_URI=sqlite:///instance/educamais_demo.db
```

Variáveis de ambiente suportadas:

| Variável | Função |
| --- | --- |
| `EDUCAMAIS_DATABASE_URI` | URI do banco (padrão: SQLite em `instance/educamais.db`) |
| `EDUCAMAIS_DEBUG` | `1`, `true`, `yes` ou `on` liga o modo debug do Flask |
| `EDUCAMAIS_PORT` | Porta HTTP (padrão `5000`) |

## Inicialização

```bash
python app.py
```

Acesse [http://127.0.0.1:5000](http://127.0.0.1:5000).

O servidor sobe com **debug desligado**. Não é necessário o Vite.

Para recarregamento automático em desenvolvimento local:

PowerShell:

```powershell
$env:EDUCAMAIS_DEBUG = "1"
python app.py
```

CMD:

```bat
set EDUCAMAIS_DEBUG=1
python app.py
```

Linux/macOS:

```bash
export EDUCAMAIS_DEBUG=1
python app.py
```

## Dados de demonstração

O script **não** roda na inicialização e **não** grava no banco padrão sem confirmação explícita.

Na raiz do projeto:

```bash
python scripts/gerar_dados_demo.py --destino instance/educamais_demo.db --confirmar
```

Se o arquivo já existir:

```bash
python scripts/gerar_dados_demo.py --destino instance/educamais_demo.db --confirmar --substituir
```

Depois aponte `EDUCAMAIS_DATABASE_URI` para essa base e execute `python app.py` (comandos na seção [Banco de dados](#banco-de-dados)).

Não use `--permitir-banco-padrao` sobre uma base real.

O script cria duas escolas fictícias, gestores, coordenadores, professores, turmas (incluindo Educação Infantil), alunos, notas, alguns totais de falta bimestrais, um parecer e planejamentos de exemplo. **Não** pré-carrega calendário letivo nem registros de aula; esses fluxos podem ser demonstrados após configuração na interface.

Roteiro de banca: `documentacao/ROTEIRO_DEMONSTRACAO.md`.

## Credenciais fictícias da demo

Senha dos perfis de escola e docentes: `demo1234`

| Papel | Usuário | Senha |
| --- | --- | --- |
| Dirigente municipal | `admin` | `admin123` |
| Gestor (EMEF Demo Sol Nascente) | `88000001` | `demo1234` |
| Gestora (EMEF Demo Lua Clara) | `88000002` | `demo1234` |
| Coordenadora (Sol) | `coord.sol.demo` | `demo1234` |
| Coordenador (Lua) | `coord.lua.demo` | `demo1234` |
| Professora Maria (Português/História/Infantil) | `88011111111` | `demo1234` |
| Professor João (Matemática) | `88022222222` | `demo1234` |
| Professor Carlos (Lua) | `88033333333` | `demo1234` |

Contas novas criadas pela interface entram em primeiro acesso com senha temporária `123456`. Nenhuma senha real ou dado pessoal deve ser usado neste projeto.

## Testes

Na raiz, com o venv ativo:

```bash
python -m unittest discover -s tests
```

Os testes usam arquivos SQLite temporários. Eles **não** gravam em `instance/educamais.db` nem em `educamais_demo.db`.

Suíte confirmada nesta atualização do README: **198 testes**, todos passando.

## Documentação

- `documentacao/ROTEIRO_DEMONSTRACAO.md` — apresentação de 8–10 minutos
- `documentacao/MANUAL_GESTOR.md` — uso pelo gestor escolar
- `documentacao/MANUAL_PROFESSOR.md` — uso pelo professor
- `documentacao/Projeto Integrador I - EDUCA+ PALMEIRA.pdf` — documento acadêmico do projeto

Em caso de divergência, o comportamento implementado no código (e descrito neste README) prevalece.

## Limitações conhecidas

- **Documentos são HTML imprimível**, não PDF nativo. Use Imprimir do navegador (Salvar como PDF, se quiser um arquivo).
- **Pesos de avaliação não foram implementados:** a média mínima da rede é o critério parametrizado; não há fórmula de pesos por instrumento.
- **Histórico de encerramento** grava um resumo em `HistoricoAnual` (JSON com notas/faltas ou pareceres). Não há tabela de enturmações nem histórico completo de matrículas.
- **Grade semanal** registra dia da semana e quantidade de aulas, sem horário exato de relógio.
- **SQLite** atende à versão acadêmica/demo; não há PostgreSQL, Docker nem deploy em nuvem nesta entrega.
- Ícones (Font Awesome) e a fonte Inter carregam de CDN; a apresentação precisa de internet para esses recursos.
- Sem portal dos responsáveis, aplicativo mobile, integração com o Censo Escolar, módulo financeiro, merenda, assinatura digital ou outras integrações externas.
- O planejamento pedagógico antigo permanece por compatibilidade e não aparece na navegação principal.

## Contexto acadêmico

Trabalho do **Projeto Integrador** do curso de Tecnologia em Sistemas para Internet da Universidade Estadual do Piauí (UESPI), aplicado à rede municipal de Palmeira do Piauí.

O objetivo acadêmico é demonstrar um sistema web com autenticação, regras de autorização, persistência, cálculo acadêmico no servidor, diário operacional e acompanhamento da Secretaria — em escala de MVP, adequado a banca e demonstração local.

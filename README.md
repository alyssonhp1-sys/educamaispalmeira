# Educa+ Palmeira

Sistema web de gestão e monitoramento escolar da rede municipal de **Palmeira do Piauí**.

Objetivo: centralizar matrícula, enturmação, diário de classe (notas e faltas bimestrais), planejamento pedagógico, documentos escolares e o acompanhamento da Secretaria Municipal — com papéis e permissões distintos.

Esta é uma versão acadêmica/demonstrável do Projeto Integrador (UESPI). Não é um produto comercial nem um ambiente de produção.

## Arquitetura atual

- **Backend:** Flask + Flask-Login + Flask-Bcrypt + SQLAlchemy
- **Frontend:** SPA React (Vite). Após `npm run build`, o Flask serve `frontend/dist` (não é necessário o Vite em execução)
- **Banco:** SQLite (`instance/educamais.db` por padrão)
- **Documentos:** páginas HTML para impressão (boletim, declaração, parecer, ficha, relatório de turma)
- **Autorização:** ACL por papel (dirigente/secretaria, gestor escolar, coordenador, professor)

O React não calcula média oficial: o motor de notas vive no backend (`src/notas.py`). A interface apenas exibe e envia lançamentos.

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

Frontend:

```bash
cd frontend
npm install
npm run build
cd ..
```

`npm run build` gera `frontend/dist`. Sem esse passo o Flask responde 503 na interface.

## Banco de dados (opcional)

Por padrão o sistema usa:

`instance/educamais.db`

Para apontar outra base (por exemplo a de demonstração):

```powershell
$env:EDUCAMAIS_DATABASE_URI = "sqlite:///instance/educamais_demo.db"
```

```bat
set EDUCAMAIS_DATABASE_URI=sqlite:///instance/educamais_demo.db
```

A variável precisa estar definida **antes** de `python app.py`. Execute os comandos na raiz do repositório.

## Inicialização

```bash
python app.py
```

Acesse [http://127.0.0.1:5000](http://127.0.0.1:5000).

O servidor de demonstração sobe com **debug desligado**. Não é necessário o Vite.

Para recarregamento automático em desenvolvimento local:

```powershell
$env:EDUCAMAIS_DEBUG = "1"
python app.py
```

Opcional: `EDUCAMAIS_PORT` (padrão `5000`).

## Dados de demonstração

O script **não** roda na inicialização e **não** grava no banco padrão sem confirmação explícita.

```bash
python scripts/gerar_dados_demo.py --destino instance/educamais_demo.db --confirmar
```

Se o arquivo já existir:

```bash
python scripts/gerar_dados_demo.py --destino instance/educamais_demo.db --confirmar --substituir
```

Depois:

```powershell
$env:EDUCAMAIS_DATABASE_URI = "sqlite:///instance/educamais_demo.db"
python app.py
```

Não use `--permitir-banco-padrao` sobre uma base real.

Detalhes do roteiro de banca: `documentacao/ROTEIRO_DEMONSTRACAO.md`.

### Credenciais fictícias da demo

Senha dos perfis de escola/docentes: `demo1234`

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

Contas novas criadas pela interface (escola, professor, coordenador) entram em primeiro acesso com senha temporária `123456` e devem defini-la no primeiro login. Nenhuma senha real ou dado pessoal deve ser usado neste projeto.

## Papéis de usuário

- **Dirigente / Secretaria:** escolas da rede, servidores, média mínima de aprovação, monitoramento
- **Gestor escolar:** alunos, turmas, enturmação, documentos, encerramento do ano da turma
- **Coordenador pedagógico:** planejamentos (aprovar/devolver com feedback), indicadores da escola, consulta ao diário
- **Professor:** diário das alocações (notas e faltas bimestrais), envio de planejamento

## Principais funcionalidades

- Login e primeiro acesso com senha pessoal
- Cadastro/edição/inativação de aluno (CPF único) e enturmação
- Diário do Ensino Fundamental com cálculo automático de médias e situação
- Faltas lançadas por bimestre e disciplina
- Parecer descritivo na Educação Infantil
- Planejamento de aula com feedback da coordenação
- Boletim, declaração, parecer, ficha de matrícula e relatório de turma (HTML para impressão)
- Encerramento de turma com preservação do aluno (fica sem turma, apto à rematrícula)
- Média mínima parametrizável pela Secretaria

## Testes

Na raiz, com o venv ativo:

```bash
python -m unittest discover -s tests
```

Os testes usam arquivos SQLite temporários. Eles **não** gravam em `instance/educamais.db` nem em `educamais_demo.db`.

## Documentação

- `documentacao/ROTEIRO_DEMONSTRACAO.md` — apresentação de 8–10 minutos
- `documentacao/MANUAL_GESTOR.md` — uso pelo gestor escolar
- `documentacao/MANUAL_PROFESSOR.md` — uso pelo professor

## Limitações conhecidas

- **Frequência diária (RF04) não está implementada.** O sistema registra faltas **bimestrais** por disciplina.
- **Documentos são HTML imprimível**, não PDF nativo. Use Imprimir do navegador (Salvar como PDF, se quiser um arquivo).
- **Pesos de avaliação não foram implementados:** o Projeto Integrador não define fórmula de pesos; a média mínima é o critério parametrizado.
- **Histórico acadêmico de encerramento** grava um resumo em `HistoricoAnual` (JSON). Não há tabela `TB_ENTURMACAO` nem histórico completo de matrículas.
- **SQLite** é adequado à versão acadêmica/demo; não há PostgreSQL, Docker nem deploy em nuvem nesta entrega.
- Ícones e fontes da interface carregam de CDN (é preciso internet na apresentação).
- Sem portal dos pais, aplicativo mobile, Censo Escolar, financeiro, merenda, assinatura digital ou integração comercial.

Templates HTML antigos em `src/templates/` (dashboards legado) não são a interface atual; a SPA React é o que o Flask serve após o build.

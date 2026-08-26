"""Gera dados FICTÍCIOS para demonstração da banca do Educa+ Palmeira.

NÃO é executado na inicialização do sistema.
NÃO altera o banco padrão (instance/educamais.db) sem flags explícitas.

Procedimento (na raiz do projeto):

  python scripts/gerar_dados_demo.py --destino instance/educamais_demo.db --confirmar

  PowerShell:
    $env:EDUCAMAIS_DATABASE_URI = "sqlite:///instance/educamais_demo.db"
    python app.py

  CMD:
    set EDUCAMAIS_DATABASE_URI=sqlite:///instance/educamais_demo.db
    python app.py

Se o arquivo de destino já existir, acrescente --substituir.
Nunca use o banco padrão sem --permitir-banco-padrao.
"""
from __future__ import annotations

import argparse
import os
import sys
from datetime import date
from pathlib import Path

_RAIZ = Path(__file__).resolve().parent.parent
if str(_RAIZ) not in sys.path:
    sys.path.insert(0, str(_RAIZ))

SENHA_DEMO = "demo1234"
INEP_SOL = "88000001"
INEP_LUA = "88000002"


def banco_padrao():
    from src.config import Config
    return Path(Config.ROOT_DIR, "instance", "educamais.db").resolve()


def validar_destino(destino, confirmar, substituir, permitir_padrao):
    path = Path(destino).resolve()
    padrao = banco_padrao()
    if not confirmar:
        return None, "Recusa: informe --confirmar. Este comando nunca roda sozinho sobre um banco existente."
    if path == padrao and not permitir_padrao:
        return None, (
            "Recusa: o destino é o banco padrão (instance/educamais.db). "
            "Use outro arquivo (ex.: instance/educamais_demo.db) ou --permitir-banco-padrao."
        )
    if path.exists() and not substituir:
        return None, f"Recusa: o arquivo já existe ({path}). Passe --substituir para apagá-lo e gerar de novo."
    return path, None


def _disc(nome):
    from src.models import Disciplina
    d = Disciplina.query.filter_by(nome=nome).first()
    if not d:
        raise RuntimeError("Disciplina ausente: %s" % nome)
    return d


def _notas_ano(aluno_id, disciplina_id, n1, n2):
    from src import db
    from src.models import RegistroNota
    pares = ((11, n1), (12, n2), (21, n1), (22, n2), (31, n1), (32, n2), (41, n1), (42, n2))
    for bim, val in pares:
        db.session.add(RegistroNota(
            aluno_id=aluno_id, disciplina_id=disciplina_id,
            bimestre=bim, valor=val, tipo="bimestral",
        ))


def _faltas(aluno_id, disciplina_id, qtd=(2, 1, 3, 0)):
    from src import db
    from src.models import RegistroFalta
    for bim, n in enumerate(qtd, start=1):
        db.session.add(RegistroFalta(
            aluno_id=aluno_id, disciplina_id=disciplina_id,
            bimestre=bim, quantidade=n,
        ))


def popular_dados_demo():
    """Preenche a base atual (já com admin/disciplinas). Dados claramente fictícios."""
    from src import db
    from src.models import (
        Alocacao, Aluno, Escola, Planejamento, Professor, RelatorioDescritivo,
        Turma, Usuario,
    )
    from src.passwords import hash_senha
    from src.notas import garantir_configuracao_padrao

    if Escola.query.filter_by(inep=INEP_SOL).first():
        raise RuntimeError("Esta base já contém os dados de demonstração (INEP %s)." % INEP_SOL)

    garantir_configuracao_padrao()
    senha = hash_senha(SENHA_DEMO)
    mat = _disc("Matemática")
    port = _disc("Português")
    hist = _disc("História")

    sol = Escola(
        nome="EMEF Demo Sol Nascente", inep=INEP_SOL,
        oferta_infantil=True, oferta_fundamental=True,
    )
    lua = Escola(
        nome="EMEF Demo Lua Clara", inep=INEP_LUA,
        oferta_infantil=True, oferta_fundamental=True,
    )
    db.session.add_all([sol, lua])
    db.session.flush()

    diretor_sol = Usuario(
        login=INEP_SOL, nome="André Demo (Gestor)", papel="gestor_escolar",
        escola_id=sol.id, primeiro_acesso=False, senha_hash=senha,
    )
    diretor_lua = Usuario(
        login=INEP_LUA, nome="Beatriz Demo (Gestora)", papel="gestor_escolar",
        escola_id=lua.id, primeiro_acesso=False, senha_hash=senha,
    )
    coord_sol = Usuario(
        login="coord.sol.demo", nome="Cibele Demo (Coordenadora)",
        papel="coordenador_pedagogico", escola_id=sol.id,
        primeiro_acesso=False, senha_hash=senha,
    )
    coord_lua = Usuario(
        login="coord.lua.demo", nome="Paulo Demo (Coordenador)",
        papel="coordenador_pedagogico", escola_id=lua.id,
        primeiro_acesso=False, senha_hash=senha,
    )
    u_maria = Usuario(
        login="88011111111", nome="Maria Demo", papel="professor",
        escola_id=sol.id, primeiro_acesso=False, senha_hash=senha,
    )
    u_joao = Usuario(
        login="88022222222", nome="João Demo", papel="professor",
        escola_id=sol.id, primeiro_acesso=False, senha_hash=senha,
    )
    u_carlos = Usuario(
        login="88033333333", nome="Carlos Demo", papel="professor",
        escola_id=lua.id, primeiro_acesso=False, senha_hash=senha,
    )
    db.session.add_all([diretor_sol, diretor_lua, coord_sol, coord_lua, u_maria, u_joao, u_carlos])
    db.session.flush()

    maria = Professor(nome="Maria Demo", cpf="88011111111", escola_id=sol.id, usuario_id=u_maria.id)
    joao = Professor(nome="João Demo", cpf="88022222222", escola_id=sol.id, usuario_id=u_joao.id)
    carlos = Professor(nome="Carlos Demo", cpf="88033333333", escola_id=lua.id, usuario_id=u_carlos.id)
    db.session.add_all([maria, joao, carlos])
    db.session.flush()

    t5 = Turma(nome="5º Ano A Demo", ano_letivo=2026, status="ativa", etapa_ensino="fundamental", escola_id=sol.id, capacidade=30)
    tpre = Turma(nome="Pré II Demo", ano_letivo=2026, status="ativa", etapa_ensino="infantil", escola_id=sol.id, capacidade=20)
    tlua = Turma(nome="6º Ano A Demo", ano_letivo=2026, status="ativa", etapa_ensino="fundamental", escola_id=lua.id, capacidade=30)
    db.session.add_all([t5, tpre, tlua])
    db.session.flush()

    db.session.add_all([
        Alocacao(professor_id=maria.id, turma_id=t5.id, disciplina_id=port.id),
        Alocacao(professor_id=maria.id, turma_id=t5.id, disciplina_id=hist.id),
        Alocacao(professor_id=joao.id, turma_id=t5.id, disciplina_id=mat.id),
        Alocacao(professor_id=maria.id, turma_id=tpre.id, disciplina_id=None),
        Alocacao(professor_id=carlos.id, turma_id=tlua.id, disciplina_id=mat.id),
    ])

    ana = Aluno(
        nome="Ana Aprovada Demo", cpf="88044444444", situacao="ativo",
        turma_id=t5.id, escola_id=sol.id, nome_mae="Mãe Ana Demo",
        data_nascimento=date(2015, 3, 12), endereco="Rua das Palmeiras, 10 — Demo",
    )
    bruno = Aluno(
        nome="Bruno Recuperação Demo", cpf="88055555555", situacao="ativo",
        turma_id=t5.id, escola_id=sol.id, nome_mae="Mãe Bruno Demo",
        data_nascimento=date(2015, 7, 4),
    )
    diego = Aluno(
        nome="Diego Cursando Demo", cpf="88066666666", situacao="ativo",
        turma_id=t5.id, escola_id=sol.id, nome_mae="Mãe Diego Demo",
    )
    carla = Aluno(
        nome="Carla Sem Turma Demo", cpf="88077777777", situacao="ativo",
        turma_id=None, escola_id=sol.id, nome_mae="Mãe Carla Demo",
    )
    elena = Aluno(
        nome="Elena Infantil Demo", cpf="88088888888", situacao="ativo",
        turma_id=tpre.id, escola_id=sol.id, nome_mae="Mãe Elena Demo",
    )
    fabio = Aluno(
        nome="Fábio Lua Demo", cpf="88099999999", situacao="ativo",
        turma_id=tlua.id, escola_id=lua.id, nome_mae="Mãe Fábio Demo",
    )
    db.session.add_all([ana, bruno, diego, carla, elena, fabio])
    db.session.flush()

    _notas_ano(ana.id, mat.id, 8.0, 8.0)
    _notas_ano(bruno.id, mat.id, 4.0, 4.0)
    _faltas(bruno.id, mat.id, (4, 3, 2, 1))
    from src.models import RegistroNota
    db.session.add(RegistroNota(aluno_id=diego.id, disciplina_id=mat.id, bimestre=11, valor=6.0, tipo="bimestral"))
    db.session.add(RegistroNota(aluno_id=diego.id, disciplina_id=mat.id, bimestre=12, valor=7.0, tipo="bimestral"))
    _notas_ano(fabio.id, mat.id, 7.0, 7.0)

    db.session.add(RelatorioDescritivo(
        eixo="Eu, o outro e o nós", bimestre=1, avaliacao="Em Desenvolvimento",
        observacao="Participa das rodas de conversa (dado fictício de demonstração).",
        aluno_id=elena.id,
    ))

    db.session.add_all([
        Planejamento(
            professor_id=maria.id, turma_id=t5.id,
            conteudo="Plano pendente Demo: leitura e produção de texto no 5º ano (fictício).",
            status="pendente",
        ),
        Planejamento(
            professor_id=joao.id, turma_id=t5.id,
            conteudo="Plano aprovado Demo: operações com números decimais (fictício).",
            status="aprovado",
            feedback_coordenacao="Plano alinhado à BNCC. Seguir com os exercícios propostos.",
        ),
        Planejamento(
            professor_id=maria.id, turma_id=t5.id,
            conteudo="Plano devolvido Demo: precisa detalhar a avaliação (fictício).",
            status="revisar",
            feedback_coordenacao="Inclua os critérios de avaliação da semana e reenvie.",
        ),
    ])
    db.session.commit()

    return {
        "senha": SENHA_DEMO,
        "dirigente": {"login": "admin", "senha": "admin123"},
        "gestores": [
            {"login": INEP_SOL, "nome": diretor_sol.nome, "escola": sol.nome},
            {"login": INEP_LUA, "nome": diretor_lua.nome, "escola": lua.nome},
        ],
        "coordenadores": [
            {"login": "coord.sol.demo", "nome": coord_sol.nome},
            {"login": "coord.lua.demo", "nome": coord_lua.nome},
        ],
        "professores": [
            {"login": "88011111111", "nome": maria.nome},
            {"login": "88022222222", "nome": joao.nome},
            {"login": "88033333333", "nome": carlos.nome},
        ],
        "escolas": 2,
    }


def gerar_arquivo(destino, confirmar, substituir=False, permitir_padrao=False):
    path, erro = validar_destino(destino, confirmar, substituir, permitir_padrao)
    if erro:
        return None, erro
    if path.exists():
        path.unlink()
    path.parent.mkdir(parents=True, exist_ok=True)
    uri = "sqlite:///" + path.as_posix()
    from src.config import Config
    Config.SQLALCHEMY_DATABASE_URI = uri
    os.environ["EDUCAMAIS_DATABASE_URI"] = uri
    from src import create_app
    app = create_app()
    with app.app_context():
        credenciais = popular_dados_demo()
    credenciais["arquivo"] = str(path)
    credenciais["uri"] = uri
    return credenciais, None


def main(argv=None):
    parser = argparse.ArgumentParser(
        description="Gera uma base FICTÍCIA de demonstração. Não executa sozinho sobre o banco real.",
    )
    parser.add_argument(
        "--destino",
        default=str(Path("instance") / "educamais_demo.db"),
        help="Arquivo SQLite de destino (padrão: instance/educamais_demo.db)",
    )
    parser.add_argument("--confirmar", action="store_true", help="Obrigatório. Confirma a geração.")
    parser.add_argument("--substituir", action="store_true", help="Apaga o arquivo de destino se já existir.")
    parser.add_argument(
        "--permitir-banco-padrao",
        action="store_true",
        help="Permite gravar em instance/educamais.db (use só se tiver certeza).",
    )
    args = parser.parse_args(argv)
    credenciais, erro = gerar_arquivo(
        args.destino, args.confirmar, args.substituir, args.permitir_banco_padrao,
    )
    if erro:
        print(erro, file=sys.stderr)
        return 2
    print("Base de demonstração criada em:", credenciais["arquivo"])
    print("URI:", credenciais["uri"])
    print("Senha dos perfis de escola/docentes (fictícia):", credenciais["senha"])
    print("Dirigente municipal: admin / admin123")
    for g in credenciais["gestores"]:
        print("Gestor:", g["login"], "/", credenciais["senha"], "-", g["nome"])
    for c in credenciais["coordenadores"]:
        print("Coordenador:", c["login"], "/", credenciais["senha"], "-", c["nome"])
    for p in credenciais["professores"]:
        print("Professor:", p["login"], "/", credenciais["senha"], "-", p["nome"])
    print("Para usar esta base: defina EDUCAMAIS_DATABASE_URI e rode python app.py")
    return 0


if __name__ == "__main__":
    sys.exit(main())

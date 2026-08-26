from flask import Blueprint, render_template, redirect, url_for
from flask_login import login_required, current_user
from src import db
from src import authz
from src.http import err
from src.models import Aluno, Turma, Disciplina, Alocacao, RelatorioDescritivo
from src.notas import calcular_notas_aluno
from datetime import datetime

main_bp = Blueprint('main', __name__)

def get_data_pt():
    meses = {1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril', 5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto', 9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro'}
    hoje = datetime.now()
    return f"{hoje.day} de {meses[hoje.month]} de {hoje.year}"


def _aluno_para_documento(aluno_id, tipo):
    aluno = db.session.get(Aluno, aluno_id)
    if not aluno:
        return None, err("Aluno não encontrado", 404)
    if not aluno.turma:
        return None, err("Este aluno está sem turma. Enturme o aluno antes de emitir o documento.", 400)
    if not aluno.turma.escola:
        return None, err("A escola vinculada a este aluno não foi encontrada.", 404)
    if tipo in ("boletim", "declaracao", "comprovante"):
        if not authz.pode_emitir_documento_administrativo(current_user, aluno):
            return None, authz.recusa()
    elif tipo == "parecer":
        if not authz.pode_emitir_parecer(current_user, aluno):
            return None, authz.recusa()
    elif not authz.pode_ver_aluno(current_user, aluno):
        return None, authz.recusa()
    return aluno, None


# --- DOCUMENTOS (impressão) ---

@main_bp.route('/documentos/declaracao/<tipo>/<int:aluno_id>')
@login_required
def ver_declaracao(tipo, aluno_id):
    aluno, falha = _aluno_para_documento(aluno_id, "declaracao")
    if falha:
        return falha
    titulo = "DECLARAÇÃO DE MATRÍCULA" if tipo == 'cursando' else "DECLARAÇÃO DE CONCLUSÃO"
    return render_template('doc_declaracao.html', aluno=aluno, titulo=titulo, tipo=tipo, data_hoje=get_data_pt())

# ROTA INTELIGENTE DE BOLETIM/PARECER
@main_bp.route('/documentos/boletim/<int:aluno_id>')
@login_required
def ver_boletim(aluno_id):
    aluno, falha = _aluno_para_documento(aluno_id, "boletim")
    if falha:
        return falha

    # 1. Se for Infantil, manda para o Parecer Descritivo
    if aluno.turma.etapa_ensino == 'infantil':
        return redirect(url_for('main.ver_parecer', aluno_id=aluno_id))

    # 2. Se for Fundamental, gera o Boletim Numérico
    disciplinas = Disciplina.query.all()
    boletim = []
    if aluno.turma.etapa_ensino == 'fundamental':
        for disc in disciplinas:
            dados = calcular_notas_aluno(aluno.id, disc.id)
            tem_dados = any(v is not None for v in [dados['mb1'], dados['mb2'], dados['mb3'], dados['mb4']])
            if tem_dados or dados['situacao'] not in ['CURSANDO', 'TRANSFERIDO']:
                dados['disciplina'] = disc.nome
                boletim.append(dados)
    return render_template('doc_boletim.html', aluno=aluno, boletim=boletim, data_hoje=get_data_pt())

# NOVA ROTA: PARECER DESCRITIVO
@main_bp.route('/documentos/parecer/<int:aluno_id>')
@login_required
def ver_parecer(aluno_id):
    aluno, falha = _aluno_para_documento(aluno_id, "parecer")
    if falha:
        return falha
    rels = RelatorioDescritivo.query.filter_by(aluno_id=aluno.id).order_by(RelatorioDescritivo.bimestre, RelatorioDescritivo.eixo).all()

    pareceres_por_bimestre = {1: [], 2: [], 3: [], 4: []}
    for r in rels:
        if r.bimestre in pareceres_por_bimestre:
            pareceres_por_bimestre[r.bimestre].append(r)

    return render_template('doc_parecer.html', aluno=aluno, pareceres=pareceres_por_bimestre, data_hoje=get_data_pt())

@main_bp.route('/relatorio/turma/<int:turma_id>/disciplina/<int:disciplina_id>')
@login_required
def relatorio_turma(turma_id, disciplina_id):
    turma = db.session.get(Turma, turma_id)
    if not turma:
        return err("Turma não encontrada", 404)
    disciplina = db.session.get(Disciplina, disciplina_id)
    if not disciplina:
        return err("Disciplina não encontrada", 404)
    escola = turma.escola
    if not escola:
        return err("A escola desta turma não foi encontrada.", 404)
    if not authz.pode_relatorio(current_user, turma, disciplina_id):
        return authz.recusa()
    alocacao = Alocacao.query.filter_by(turma_id=turma_id, disciplina_id=disciplina_id).first()
    nome_professor = alocacao.professor.nome if alocacao and alocacao.professor else "Não Atribuído"
    dados_alunos = []
    if turma.etapa_ensino == 'fundamental':
        for aluno in turma.alunos:
            dados = calcular_notas_aluno(aluno.id, disciplina_id)
            dados['nome'] = aluno.nome
            dados['cpf'] = aluno.cpf
            dados_alunos.append(dados)
    return render_template('relatorio_impressao.html', escola=escola, turma=turma, disciplina=disciplina, professor=nome_professor, alunos=dados_alunos, data_emissao=get_data_pt())

@main_bp.route('/documentos/comprovante-matricula/<int:aluno_id>')
@login_required
def comprovante_matricula(aluno_id):
    aluno, falha = _aluno_para_documento(aluno_id, "comprovante")
    if falha:
        return falha
    return render_template('doc_matricula.html', aluno=aluno, data_hoje=get_data_pt())
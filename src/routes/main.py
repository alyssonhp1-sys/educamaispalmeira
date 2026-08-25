from flask import Blueprint, render_template, redirect, url_for
from flask_login import login_required, current_user
from src import db
from src.models import Aluno, Turma, Disciplina, Alocacao, RelatorioDescritivo
from src.notas import calcular_notas_aluno
from datetime import datetime

main_bp = Blueprint('main', __name__)

def get_data_pt():
    meses = {1: 'Janeiro', 2: 'Fevereiro', 3: 'Março', 4: 'Abril', 5: 'Maio', 6: 'Junho', 7: 'Julho', 8: 'Agosto', 9: 'Setembro', 10: 'Outubro', 11: 'Novembro', 12: 'Dezembro'}
    hoje = datetime.now()
    return f"{hoje.day} de {meses[hoje.month]} de {hoje.year}"

# --- DOCUMENTOS (impressão) ---

@main_bp.route('/documentos/declaracao/<tipo>/<int:aluno_id>')
@login_required
def ver_declaracao(tipo, aluno_id):
    aluno = db.session.get(Aluno, aluno_id)
    titulo = "DECLARAÇÃO DE MATRÍCULA" if tipo == 'cursando' else "DECLARAÇÃO DE CONCLUSÃO"
    return render_template('doc_declaracao.html', aluno=aluno, titulo=titulo, tipo=tipo, data_hoje=get_data_pt())

# ROTA INTELIGENTE DE BOLETIM/PARECER
@main_bp.route('/documentos/boletim/<int:aluno_id>')
@login_required
def ver_boletim(aluno_id):
    aluno = db.session.get(Aluno, aluno_id)
    
    # 1. Se for Infantil, manda para o Parecer Descritivo
    if aluno.turma and aluno.turma.etapa_ensino == 'infantil':
        return redirect(url_for('main.ver_parecer', aluno_id=aluno_id))

    # 2. Se for Fundamental, gera o Boletim Numérico
    disciplinas = Disciplina.query.all()
    boletim = []
    if aluno.turma and aluno.turma.etapa_ensino == 'fundamental':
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
    aluno = db.session.get(Aluno, aluno_id)
    # Busca pareceres ordenados
    rels = RelatorioDescritivo.query.filter_by(aluno_id=aluno.id).order_by(RelatorioDescritivo.bimestre, RelatorioDescritivo.eixo).all()
    
    # Organiza por bimestre para o template
    pareceres_por_bimestre = {1: [], 2: [], 3: [], 4: []}
    for r in rels:
        pareceres_por_bimestre[r.bimestre].append(r)
        
    return render_template('doc_parecer.html', aluno=aluno, pareceres=pareceres_por_bimestre, data_hoje=get_data_pt())

@main_bp.route('/relatorio/turma/<int:turma_id>/disciplina/<int:disciplina_id>')
@login_required
def relatorio_turma(turma_id, disciplina_id):
    turma = db.session.get(Turma, turma_id)
    disciplina = db.session.get(Disciplina, disciplina_id)
    escola = turma.escola
    alocacao = Alocacao.query.filter_by(turma_id=turma_id, disciplina_id=disciplina_id).first()
    nome_professor = alocacao.professor.nome if alocacao else "Não Atribuído"
    dados_alunos = []
    if turma.etapa_ensino == 'fundamental':
        for aluno in turma.alunos:
            dados = calcular_notas_aluno(aluno.id, disciplina_id)
            dados['nome'] = aluno.nome; dados['cpf'] = aluno.cpf
            dados_alunos.append(dados)
    return render_template('relatorio_impressao.html', escola=escola, turma=turma, disciplina=disciplina, professor=nome_professor, alunos=dados_alunos, data_emissao=get_data_pt())

@main_bp.route('/documentos/comprovante-matricula/<int:aluno_id>')
@login_required
def comprovante_matricula(aluno_id):
    aluno = db.session.get(Aluno, aluno_id)
    return render_template('doc_matricula.html', aluno=aluno, data_hoje=get_data_pt())
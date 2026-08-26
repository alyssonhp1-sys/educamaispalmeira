"""Chamada diária e agregação de faltas.

Compatibilidade com RegistroFalta (não destrutiva):
- RegistroFrequencia é a fonte detalhada (um lançamento por aluno/turma/disciplina/data).
- RegistroFalta permanece intacto: a chamada NUNCA apaga nem reescreve faltas bimestrais.
- Novos lançamentos via RegistroAula: só a frequência de aulas VALIDADAS entra no total.
- Chamada legada (sem registro_aula_id) continua contando como antes.
- Se houver fonte diária no bimestre, não se mistura com RegistroFalta.
- Se não houver chamada/aula naquele bimestre, usa-se RegistroFalta.quantidade (legado).
- O total anual do boletim/relatório é a soma desses totais bimestrais.
- O cálculo de médias/notas em src.notas permanece inalterado.
"""
from sqlalchemy.orm import joinedload

from src.alunos import aluno_esta_ativo, parse_data
from src.models import Alocacao, RegistroFalta, RegistroFrequencia

PRESENTE = "PRESENTE"
FALTA = "FALTA"
SITUACOES = frozenset({PRESENTE, FALTA})


def disciplina_armazenada(turma, disciplina_id):
    if turma is not None and turma.etapa_ensino == "infantil":
        return None
    if disciplina_id in (None, 0):
        return None
    return int(disciplina_id)


def normalizar_situacao(valor):
    texto = str(valor or "").strip().upper()
    if texto in SITUACOES:
        return texto
    return None


def normalizar_bimestre(valor):
    try:
        bim = int(valor)
    except (TypeError, ValueError):
        return None
    if bim < 1 or bim > 4:
        return None
    return bim


def alunos_ativos_da_turma(turma):
    return [a for a in turma.alunos if aluno_esta_ativo(a)]


def query_chamada(turma_id, disciplina_id, data=None, aluno_id=None):
    q = RegistroFrequencia.query.filter_by(turma_id=turma_id)
    if disciplina_id is None:
        q = q.filter(RegistroFrequencia.disciplina_id.is_(None))
    else:
        q = q.filter_by(disciplina_id=disciplina_id)
    if data is not None:
        q = q.filter_by(data=data)
    if aluno_id is not None:
        q = q.filter_by(aluno_id=aluno_id)
    return q


def registro_do_dia(aluno_id, turma_id, disciplina_id, data):
    return query_chamada(turma_id, disciplina_id, data=data, aluno_id=aluno_id).first()


def alocacao_do_professor(professor_id, turma, disciplina_id):
    q = Alocacao.query.filter_by(professor_id=professor_id, turma_id=turma.id)
    if turma.etapa_ensino != "infantil" and disciplina_id not in (None, 0):
        q = q.filter_by(disciplina_id=disciplina_id)
    return q.first()


def faltas_por_bimestre(aluno_id, disciplina_id):
    """Totais oficiais por bimestre: chamada/aula quando houver, senão RegistroFalta."""
    q_dia = RegistroFrequencia.query.filter_by(aluno_id=aluno_id)
    if disciplina_id in (None, 0):
        q_dia = q_dia.filter(RegistroFrequencia.disciplina_id.is_(None))
    else:
        q_dia = q_dia.filter_by(disciplina_id=disciplina_id)

    por_chamada = {}
    fonte_diaria = set()
    for reg in q_dia.options(joinedload(RegistroFrequencia.registro_aula)).all():
        bim = reg.bimestre
        if reg.registro_aula_id:
            aula = reg.registro_aula
            if aula is None:
                continue
            fonte_diaria.add(bim)
            por_chamada.setdefault(bim, 0)
            if (aula.status or "").lower() != "validada":
                continue
            if (reg.situacao or "").upper() == FALTA:
                por_chamada[bim] += 1
            continue
        fonte_diaria.add(bim)
        por_chamada.setdefault(bim, 0)
        if (reg.situacao or "").upper() == FALTA:
            por_chamada[bim] += 1

    q_leg = RegistroFalta.query.filter_by(aluno_id=aluno_id)
    if disciplina_id in (None, 0):
        q_leg = q_leg.filter(RegistroFalta.disciplina_id.is_(None))
    else:
        q_leg = q_leg.filter_by(disciplina_id=disciplina_id)
    por_legado = {f.bimestre: (f.quantidade or 0) for f in q_leg.all()}

    resultado = {}
    for bim in set(fonte_diaria) | set(por_legado):
        if bim in fonte_diaria:
            resultado[bim] = por_chamada.get(bim, 0)
        else:
            resultado[bim] = por_legado.get(bim, 0)
    return resultado


def total_faltas_efetivas(aluno_id, disciplina_id):
    return sum(faltas_por_bimestre(aluno_id, disciplina_id).values())


def parse_data_chamada(bruto):
    return parse_data(bruto)

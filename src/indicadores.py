"""Indicadores pedagógicos simples a partir do modelo atual.

Não há algoritmo sofisticado: risco = situação já calculada pelo motor de notas;
pendência de diário = alocação ativa sem nenhum lançamento.
"""
from src.alunos import SITUACOES_ATIVAS
from src.models import (
    Aluno,
    Alocacao,
    Disciplina,
    Escola,
    Planejamento,
    Professor,
    RegistroNota,
    RelatorioDescritivo,
    Turma,
)
from src.notas import calcular_notas_aluno, media_minima_vigente

SITUACOES_RISCO = frozenset({"EM RECUPERAÇÃO", "REPROVADO"})


def _cadastral_acompanhavel(aluno):
    sit = (aluno.situacao or "").lower()
    return sit in SITUACOES_ATIVAS


def listar_alunos_em_risco(escola_id=None, limite=40):
    q = Turma.query.filter_by(status="ativa", etapa_ensino="fundamental")
    if escola_id:
        q = q.filter_by(escola_id=escola_id)
    disciplinas = Disciplina.query.all()
    visto = set()
    itens = []
    for turma in q.order_by(Turma.nome).all():
        for aluno in turma.alunos:
            if aluno.id in visto or not _cadastral_acompanhavel(aluno):
                continue
            for disc in disciplinas:
                resumo = calcular_notas_aluno(aluno.id, disc.id)
                if resumo["situacao"] not in SITUACOES_RISCO:
                    continue
                visto.add(aluno.id)
                itens.append({
                    "id": aluno.id,
                    "nome": aluno.nome,
                    "turmaId": turma.id,
                    "turmaNome": turma.nome,
                    "disciplinaNome": disc.nome,
                    "situacao": resumo["situacao"],
                    "ma": resumo["ma"],
                })
                break
            if limite and len(itens) >= limite:
                return itens
    return itens


def listar_diarios_pendentes(escola_id=None, limite=40):
    q = Alocacao.query.join(Turma).filter(Turma.status == "ativa")
    if escola_id:
        q = q.filter(Turma.escola_id == escola_id)
    itens = []
    for aloc in q.all():
        turma = aloc.turma
        if not turma:
            continue
        alunos = [a for a in turma.alunos if _cadastral_acompanhavel(a)]
        if not alunos:
            continue
        ids = [a.id for a in alunos]
        if turma.etapa_ensino == "infantil":
            n = RelatorioDescritivo.query.filter(RelatorioDescritivo.aluno_id.in_(ids)).count()
            tipo = "parecer"
            disc_nome = "Educação Infantil"
        else:
            if not aloc.disciplina_id:
                continue
            n = RegistroNota.query.filter(
                RegistroNota.aluno_id.in_(ids),
                RegistroNota.disciplina_id == aloc.disciplina_id,
            ).count()
            tipo = "notas"
            disc_nome = aloc.disciplina.nome if aloc.disciplina else None
        if n:
            continue
        itens.append({
            "turmaId": turma.id,
            "turmaNome": turma.nome,
            "disciplinaNome": disc_nome,
            "professorNome": aloc.professor.nome if aloc.professor else None,
            "tipo": tipo,
        })
        if limite and len(itens) >= limite:
            break
    return itens


def _alunos_sem_turma_ativos():
    return Aluno.query.filter(
        Aluno.turma_id.is_(None),
        Aluno.situacao.in_(tuple(SITUACOES_ATIVAS)),
    ).count()


def resumo_rede():
    risco = listar_alunos_em_risco(limite=500)
    return {
        "totalEscolas": Escola.query.count(),
        "totalAlunos": Aluno.query.count(),
        "alunosAtivos": Aluno.query.filter(Aluno.situacao.in_(tuple(SITUACOES_ATIVAS))).count(),
        "alunosInativos": Aluno.query.filter_by(situacao="inativo").count(),
        "alunosSemTurma": _alunos_sem_turma_ativos(),
        "totalProfessores": Professor.query.count(),
        "turmasAtivas": Turma.query.filter_by(status="ativa").count(),
        "planejamentosPendentes": Planejamento.query.filter_by(status="pendente", arquivado=False).count(),
        "alunosEmRisco": len(risco),
        "mediaMinima": media_minima_vigente(),
    }


def resumo_escola(escola_id):
    alunos = Aluno.query.outerjoin(Turma, Aluno.turma_id == Turma.id).filter(
        (Aluno.escola_id == escola_id) | (Turma.escola_id == escola_id)
    ).distinct().all()
    ativos = [a for a in alunos if _cadastral_acompanhavel(a)]
    return {
        "totalAlunos": len(alunos),
        "alunosAtivos": len(ativos),
        "alunosInativos": sum(1 for a in alunos if (a.situacao or "").lower() == "inativo"),
        "alunosSemTurma": sum(1 for a in ativos if not a.turma_id),
        "totalProfessores": Professor.query.filter_by(escola_id=escola_id).count(),
        "turmasAtivas": Turma.query.filter_by(escola_id=escola_id, status="ativa").count(),
        "planejamentosPendentes": (
            Planejamento.query.join(Turma)
            .filter(Turma.escola_id == escola_id, Planejamento.status == "pendente", Planejamento.arquivado == False)
            .count()
        ),
        "alunosEmRisco": len(listar_alunos_em_risco(escola_id=escola_id, limite=500)),
        "diariosPendentes": len(listar_diarios_pendentes(escola_id=escola_id, limite=500)),
        "mediaMinima": media_minima_vigente(),
    }

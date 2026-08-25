from src import db
from src.models import Aluno, RegistroNota, RegistroFalta


def calcular_notas_aluno(aluno_id, disciplina_id):
    notas = RegistroNota.query.filter_by(aluno_id=aluno_id, disciplina_id=disciplina_id).all()
    faltas = RegistroFalta.query.filter_by(aluno_id=aluno_id, disciplina_id=disciplina_id).all()
    nm = {n.bimestre: n.valor for n in notas}

    def get_val(cod):
        return nm.get(cod)

    def round_val(v):
        return round(v * 10) / 10 if v is not None else None

    def calc_bim(n1c, n2c, rpc):
        v1, v2, rp = get_val(n1c), get_val(n2c), get_val(rpc)
        if v1 is None or v2 is None:
            return None
        media = (v1 + v2) / 2
        if media < 6 and rp is not None and rp > min(v1, v2):
            m = (rp + v2) / 2 if v1 < v2 else (v1 + rp) / 2
        else:
            m = media
        return round_val(m)

    mb1 = calc_bim(11, 12, 13)
    mb2 = calc_bim(21, 22, 23)
    mb3 = calc_bim(31, 32, 33)
    mb4 = calc_bim(41, 42, 43)

    def calc_sem(m1, m2, rsc):
        rs = get_val(rsc)
        if m1 is None or m2 is None:
            return None
        ms = (m1 + m2) / 2
        if ms < 6 and rs is not None and rs > min(m1, m2):
            ms = (rs + m2) / 2 if m1 < m2 else (m1 + rs) / 2
        else:
            ms = (m1 + m2) / 2
        return round_val(ms)

    ms1 = calc_sem(mb1, mb2, 51)
    ms2 = calc_sem(mb3, mb4, 52)
    pf = get_val(99)
    ma = None
    situacao = "CURSANDO"

    if ms1 is not None and ms2 is not None:
        ma = round_val((ms1 + ms2) / 2)
        if ma < 6:
            if pf is not None:
                if pf > min(ms1, ms2):
                    ma = (pf + ms2) / 2 if ms1 < ms2 else (ms1 + pf) / 2
                ma = round_val(ma)
                situacao = "APROVADO" if ma >= 6 else "REPROVADO"
            else:
                situacao = "EM RECUPERAÇÃO"
        else:
            situacao = "APROVADO"

    aluno_obj = db.session.get(Aluno, aluno_id)
    if aluno_obj and aluno_obj.situacao == "transferido":
        situacao = "TRANSFERIDO"
    total_faltas = sum(f.quantidade for f in faltas)

    return {
        "mb1": mb1,
        "mb2": mb2,
        "rs1": get_val(51),
        "ms1": ms1,
        "mb3": mb3,
        "mb4": mb4,
        "rs2": get_val(52),
        "ms2": ms2,
        "final": pf,
        "ma": ma,
        "situacao": situacao,
        "faltas": total_faltas,
        "n1": get_val(11),
        "n2": get_val(12),
        "rp1": get_val(13),
        "n3": get_val(21),
        "n4": get_val(22),
        "rp2": get_val(23),
        "n5": get_val(31),
        "n6": get_val(32),
        "rp3": get_val(33),
        "n7": get_val(41),
        "n8": get_val(42),
        "rp4": get_val(43),
    }

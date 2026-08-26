"""Motor oficial de notas do Educa+ Palmeira.

Média mínima vigente vem da configuração acadêmica persistida.
Sem registro no banco, usa 6,0 (comportamento histórico).
Arredondamento: 1 casa decimal, metade para cima (6,25 → 6,3).
"""
from decimal import Decimal, ROUND_HALF_UP

from flask import has_app_context

from src import db
from src.models import (
    Aluno,
    RegistroNota,
    RegistroFalta,
    ConfiguracaoAcademica,
    MEDIA_MINIMA_PADRAO,
)


def arredondar(valor):
    if valor is None:
        return None
    return float(Decimal(str(valor)).quantize(Decimal("0.1"), rounding=ROUND_HALF_UP))


def validar_nota_0_a_10(valor):
    """Retorna (float, None) se válido, ou (None, mensagem) se inválido."""
    if valor is None or str(valor).strip() == "":
        return None, "Nota inválida. Informe um número de 0 a 10."
    texto = str(valor).strip().replace(",", ".")
    try:
        numero = float(texto)
    except (TypeError, ValueError):
        return None, "Nota inválida. Informe um número de 0 a 10."
    if numero < 0 or numero > 10:
        return None, "Nota inválida. Informe um número de 0 a 10."
    return numero, None


def garantir_configuracao_padrao():
    """Garante uma linha de configuração. Não apaga nem redefine valor já persistido."""
    cfg = ConfiguracaoAcademica.query.order_by(ConfiguracaoAcademica.id).first()
    if cfg is None:
        cfg = ConfiguracaoAcademica(media_minima=MEDIA_MINIMA_PADRAO)
        db.session.add(cfg)
        db.session.commit()
    return cfg


def media_minima_vigente():
    if not has_app_context():
        return MEDIA_MINIMA_PADRAO
    cfg = ConfiguracaoAcademica.query.order_by(ConfiguracaoAcademica.id).first()
    if cfg is None or cfg.media_minima is None:
        return MEDIA_MINIMA_PADRAO
    return float(cfg.media_minima)


def _corte(media_minima):
    if media_minima is None:
        return media_minima_vigente()
    return float(media_minima)


def payload_configuracao(cfg=None):
    if cfg is None:
        media = media_minima_vigente()
    else:
        media = float(cfg.media_minima)
    return {"media_minima": media, "mediaMinima": media}


def _substitui_menor(a, b, recup):
    if recup is None or recup <= min(a, b):
        return (a + b) / 2
    if a < b:
        return (recup + b) / 2
    return (a + recup) / 2


def calc_bimestre(n1, n2, rp, media_minima=None):
    corte = _corte(media_minima)
    if n1 is None or n2 is None:
        return {"mb": None, "precisa_rp": False}
    media = (n1 + n2) / 2
    precisa = media < corte
    mb = _substitui_menor(n1, n2, rp) if precisa else media
    return {"mb": arredondar(mb), "precisa_rp": precisa}


def calc_semestre(m1, m2, rs, media_minima=None):
    corte = _corte(media_minima)
    if m1 is None or m2 is None:
        return {"ms": None, "precisa_rs": False}
    media = (m1 + m2) / 2
    precisa = media < corte
    ms = _substitui_menor(m1, m2, rs) if precisa else media
    return {"ms": arredondar(ms), "precisa_rs": precisa}


def calc_anual(ms1, ms2, pf, media_minima=None):
    corte = _corte(media_minima)
    if ms1 is None or ms2 is None:
        return {"ma": None, "situacao": "CURSANDO", "precisa_pf": False}
    ma = arredondar((ms1 + ms2) / 2)
    if ma < corte:
        if pf is not None:
            if pf > min(ms1, ms2):
                ma = _substitui_menor(ms1, ms2, pf)
            ma = arredondar(ma)
            situacao = "APROVADO" if ma >= corte else "REPROVADO"
            return {"ma": ma, "situacao": situacao, "precisa_pf": True}
        return {"ma": ma, "situacao": "EM RECUPERAÇÃO", "precisa_pf": True}
    return {"ma": ma, "situacao": "APROVADO", "precisa_pf": False}


def calcular_de_notas(notas_por_codigo, transferido=False, total_faltas=0, media_minima=None):
    """Calcula o boletim a partir de um mapa {codigo_bimestre: valor}."""
    corte = _corte(media_minima)
    get_val = notas_por_codigo.get

    b1 = calc_bimestre(get_val(11), get_val(12), get_val(13), corte)
    b2 = calc_bimestre(get_val(21), get_val(22), get_val(23), corte)
    b3 = calc_bimestre(get_val(31), get_val(32), get_val(33), corte)
    b4 = calc_bimestre(get_val(41), get_val(42), get_val(43), corte)
    s1 = calc_semestre(b1["mb"], b2["mb"], get_val(51), corte)
    s2 = calc_semestre(b3["mb"], b4["mb"], get_val(52), corte)
    an = calc_anual(s1["ms"], s2["ms"], get_val(99), corte)

    situacao = "TRANSFERIDO" if transferido else an["situacao"]

    return {
        "mb1": b1["mb"],
        "mb2": b2["mb"],
        "mb3": b3["mb"],
        "mb4": b4["mb"],
        "rs1": get_val(51),
        "rs2": get_val(52),
        "ms1": s1["ms"],
        "ms2": s2["ms"],
        "final": get_val(99),
        "ma": an["ma"],
        "situacao": situacao,
        "faltas": total_faltas,
        "media_minima": corte,
        "precisa_rp1": b1["precisa_rp"],
        "precisa_rp2": b2["precisa_rp"],
        "precisa_rp3": b3["precisa_rp"],
        "precisa_rp4": b4["precisa_rp"],
        "precisa_rs1": s1["precisa_rs"],
        "precisa_rs2": s2["precisa_rs"],
        "precisa_pf": an["precisa_pf"],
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


def calcular_notas_aluno(aluno_id, disciplina_id):
    notas = RegistroNota.query.filter_by(aluno_id=aluno_id, disciplina_id=disciplina_id).all()
    faltas = RegistroFalta.query.filter_by(aluno_id=aluno_id, disciplina_id=disciplina_id).all()
    mapa = {n.bimestre: n.valor for n in notas}
    aluno_obj = db.session.get(Aluno, aluno_id)
    transferido = bool(aluno_obj and aluno_obj.situacao == "transferido")
    total_faltas = sum(f.quantidade or 0 for f in faltas)
    return calcular_de_notas(mapa, transferido=transferido, total_faltas=total_faltas)

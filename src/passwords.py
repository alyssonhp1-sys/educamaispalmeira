"""Regras de senha da demonstração. Nenhuma senha é persistida em texto puro."""
from time import time

from src import bcrypt, db

SENHA_MINIMA = 6
# Credencial temporária de primeiro acesso (demonstração local).
# Armazenada apenas como hash Bcrypt. Deixa de valer após definir senha pessoal.
SENHA_INICIAL_DEMO = "123456"

MAX_TENTATIVAS_LOGIN = 5
BLOQUEIO_SEGUNDOS = 300

_falhas_login = {}


def hash_senha(texto):
    return bcrypt.generate_password_hash(texto).decode("utf-8")


def hash_senha_inicial():
    return hash_senha(SENHA_INICIAL_DEMO)


def senha_atende_minimo(texto):
    return bool(texto) and len(texto) >= SENHA_MINIMA


def verificar_senha(hash_salvo, texto):
    if not hash_salvo or texto is None:
        return False
    try:
        return bcrypt.check_password_hash(hash_salvo, texto)
    except (ValueError, TypeError):
        return False


def completar_senhas_iniciais_ausentes():
    """Contas legadas de primeiro acesso sem hash. Não altera quem já tem senha."""
    from src.models import Usuario
    pendentes = Usuario.query.filter(
        Usuario.primeiro_acesso.is_(True),
        Usuario.senha_hash.is_(None),
    ).all()
    if not pendentes:
        return
    inicial = hash_senha_inicial()
    for usuario in pendentes:
        usuario.senha_hash = inicial
    db.session.commit()


def login_bloqueado(login):
    chave = (login or "").strip().lower()
    registro = _falhas_login.get(chave)
    if not registro:
        return False
    limite = registro.get("locked_until") or 0
    if limite and time() < limite:
        return True
    if limite and time() >= limite:
        _falhas_login.pop(chave, None)
    return False


def registrar_falha_login(login):
    chave = (login or "").strip().lower()
    registro = _falhas_login.setdefault(chave, {"n": 0, "locked_until": 0})
    registro["n"] += 1
    if registro["n"] >= MAX_TENTATIVAS_LOGIN:
        registro["locked_until"] = time() + BLOQUEIO_SEGUNDOS
        return True
    return False


def limpar_falhas_login(login):
    _falhas_login.pop((login or "").strip().lower(), None)


def resetar_falhas_login_para_testes():
    _falhas_login.clear()

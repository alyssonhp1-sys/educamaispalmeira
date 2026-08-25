from flask import Blueprint, request
from flask_login import login_user, logout_user, login_required, current_user
from src import db, bcrypt
from src.models import Usuario
from src.http import ok, err
from src.routes.spa import user_payload

auth_bp = Blueprint("auth", __name__)


@auth_bp.route("/api/auth/login", methods=["POST"])
def login():
    d = request.get_json(silent=True) or {}
    login_input = (d.get("login") or "").strip()
    senha = d.get("senha")
    if not login_input:
        return err("Informe o usuário.")

    usuario = Usuario.query.filter_by(login=login_input).first()
    if not usuario:
        return err("Usuário não encontrado.")

    senha_correta = False
    if usuario.primeiro_acesso:
        if not senha or str(senha).strip() == "":
            senha_correta = True
    elif usuario.senha_hash and bcrypt.check_password_hash(usuario.senha_hash, senha):
        senha_correta = True

    if not senha_correta:
        return err("Senha incorreta.")

    login_user(usuario)
    return ok(user_payload(usuario))


@auth_bp.route("/api/auth/logout", methods=["POST"])
@login_required
def logout():
    logout_user()
    return ok({"ok": True})


@auth_bp.route("/api/auth/definir-senha", methods=["POST"])
@login_required
def definir_senha():
    if not current_user.primeiro_acesso:
        return err("Senha já definida.")
    d = request.get_json(silent=True) or {}
    s1 = d.get("senha")
    s2 = d.get("confirmar")
    if not s1 or len(s1) < 6:
        return err("A senha deve ter no mínimo 6 caracteres.")
    if s1 != s2:
        return err("As senhas não conferem.")
    current_user.senha_hash = bcrypt.generate_password_hash(s1).decode("utf-8")
    current_user.primeiro_acesso = False
    db.session.commit()
    return ok(user_payload(current_user))


@auth_bp.route("/api/auth/alterar-senha", methods=["POST"])
@login_required
def alterar_senha():
    d = request.get_json(silent=True) or {}
    senha_atual = d.get("senhaAtual")
    nova_senha = d.get("novaSenha")
    confirmar_senha = d.get("confirmarSenha")

    if not current_user.senha_hash or not bcrypt.check_password_hash(current_user.senha_hash, senha_atual):
        return err("Senha atual incorreta.")
    if nova_senha != confirmar_senha:
        return err("Novas senhas não conferem.")
    if not nova_senha or len(nova_senha) < 6:
        return err("A senha deve ter no mínimo 6 caracteres.")

    current_user.senha_hash = bcrypt.generate_password_hash(nova_senha).decode("utf-8")
    db.session.commit()
    return ok({"mensagem": "Senha alterada com sucesso!"})

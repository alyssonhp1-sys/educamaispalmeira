from flask import Flask, request, send_from_directory, redirect
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_login import LoginManager
from src.config import Config
from src.http import err
import os

db = SQLAlchemy()
bcrypt = Bcrypt()
login_manager = LoginManager()
login_manager.login_view = None
login_manager.login_message = "Faça login para acessar."
login_manager.login_message_category = "info"


@login_manager.unauthorized_handler
def unauthorized():
    if request.path.startswith("/api/") or request.is_json:
        return err("Não autenticado", 401)
    return redirect("/login")


def create_app():
    app = Flask(__name__, static_folder="static", static_url_path="/static")
    app.config.from_object(Config)
    Config.init_app(app)

    db.init_app(app)
    bcrypt.init_app(app)
    login_manager.init_app(app)

    from src.routes.auth import auth_bp
    from src.routes.main import main_bp
    from src.routes.api import api_bp
    from src.routes.spa import spa_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(main_bp)
    app.register_blueprint(api_bp)
    app.register_blueprint(spa_bp)

    from src import models
    with app.app_context():
        db.create_all()
        models.ensure_schema()
        if not models.Usuario.query.filter_by(login="admin").first():
            # Credencial de DEMONSTRAÇÃO/desenvolvimento. Não duplica nem redefine senha existente.
            s = bcrypt.generate_password_hash("admin123").decode("utf-8")
            db.session.add(models.Usuario(
                login="admin", senha_hash=s, papel="dirigente",
                nome="Administrador", primeiro_acesso=False
            ))
            for d in ["Matemática", "Português", "História", "Geografia", "Ciências", "Artes", "Ed. Física"]:
                if not models.Disciplina.query.filter_by(nome=d).first():
                    db.session.add(models.Disciplina(nome=d))
            db.session.commit()
            print("--- DEMO: usuario admin de desenvolvimento criado (hash Bcrypt). ---")
        from src.passwords import completar_senhas_iniciais_ausentes
        from src.notas import garantir_configuracao_padrao
        completar_senhas_iniciais_ausentes()
        garantir_configuracao_padrao()

    dist = os.path.join(Config.ROOT_DIR, "frontend", "dist")

    @app.route("/", defaults={"path": ""})
    @app.route("/<path:path>")
    def serve_spa(path):
        file_path = os.path.join(dist, path)
        if path and os.path.isfile(file_path):
            return send_from_directory(dist, path)
        index = os.path.join(dist, "index.html")
        if os.path.isfile(index):
            return send_from_directory(dist, "index.html")
        return (
            "Frontend ainda não foi compilado. Rode npm install && npm run build em /frontend "
            "ou use npm run dev na porta 5173.",
            503,
        )

    return app

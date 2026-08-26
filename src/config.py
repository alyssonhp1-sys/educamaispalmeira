import os


def _raiz_projeto():
    return os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def resolver_sqlite_uri(bruto, raiz=None):
    """Monta URI SQLite. Caminhos relativos (ex.: instance/educamais_demo.db) ficam na raiz do projeto."""
    raiz = os.path.abspath(raiz or _raiz_projeto())

    def sqlite_file(path):
        return "sqlite:///" + os.path.abspath(path).replace("\\", "/")

    if not bruto:
        return sqlite_file(os.path.join(raiz, "instance", "educamais.db"))
    if not bruto.startswith("sqlite:///"):
        return bruto
    resto = bruto[len("sqlite:///"):]
    windows_abs = len(resto) >= 2 and resto[1] == ":"
    unix_abs = resto.startswith("/")
    if windows_abs or unix_abs:
        return "sqlite:///" + resto.replace("\\", "/")
    return sqlite_file(os.path.join(raiz, resto))


class Config:
    SECRET_KEY = 'chave-mestra-educamais-2025-segura'
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    ROOT_DIR = _raiz_projeto()

    # EDUCAMAIS_DATABASE_URI só entra se definido no ambiente (ex.: base de demonstração).
    SQLALCHEMY_DATABASE_URI = resolver_sqlite_uri(os.environ.get("EDUCAMAIS_DATABASE_URI"), ROOT_DIR)
    SQLALCHEMY_TRACK_MODIFICATIONS = False

    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'static', 'uploads')
    ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'}

    @staticmethod
    def init_app(app):
        os.makedirs(os.path.join(Config.ROOT_DIR, 'instance'), exist_ok=True)
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)

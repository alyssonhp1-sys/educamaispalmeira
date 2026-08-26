import os

class Config:
    SECRET_KEY = 'chave-mestra-educamais-2025-segura'
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    # Sobe um nível para acessar a pasta instance na raiz do projeto
    ROOT_DIR = os.path.join(BASE_DIR, '..')
    
    # EDUCAMAIS_DATABASE_URI só entra se definido no ambiente (ex.: base de demonstração).
    SQLALCHEMY_DATABASE_URI = os.environ.get(
        'EDUCAMAIS_DATABASE_URI',
        'sqlite:///' + os.path.join(ROOT_DIR, 'instance', 'educamais.db'),
    )
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'static', 'uploads')
    ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'}
    
    @staticmethod
    def init_app(app):
        os.makedirs(os.path.join(Config.ROOT_DIR, 'instance'), exist_ok=True)
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
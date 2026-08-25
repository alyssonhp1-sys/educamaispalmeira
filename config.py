import os

class Config:
    SECRET_KEY = 'chave-mestra-educamais-2025-segura'
    BASE_DIR = os.path.abspath(os.path.dirname(__file__))
    
    # Caminho do Banco de Dados
    SQLALCHEMY_DATABASE_URI = 'sqlite:///' + os.path.join(BASE_DIR, 'instance', 'educamais.db')
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    
    # Configuração de Uploads
    UPLOAD_FOLDER = os.path.join(BASE_DIR, 'src', 'static', 'uploads')
    ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'doc', 'docx'}

    # Garante que pastas existem
    @staticmethod
    def init_app(app):
        os.makedirs(os.path.join(Config.BASE_DIR, 'instance'), exist_ok=True)
        os.makedirs(Config.UPLOAD_FOLDER, exist_ok=True)
import sys
import os

# Adiciona o diretório atual ao caminho do Python
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from src import create_app

app = create_app()

if __name__ == '__main__':
    # Demonstração: python app.py (debug desligado). Desenvolvimento: EDUCAMAIS_DEBUG=1
    debug = os.environ.get("EDUCAMAIS_DEBUG", "").strip().lower() in {"1", "true", "yes", "on"}
    port = int(os.environ.get("EDUCAMAIS_PORT", "5000"))
    app.run(host="127.0.0.1", port=port, debug=debug)

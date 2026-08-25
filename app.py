import sys
import os

# Adiciona o diretório atual ao caminho do Python
sys.path.append(os.path.abspath(os.path.dirname(__file__)))

from src import create_app

app = create_app()

if __name__ == '__main__':
    app.run(debug=True)
import os
import tempfile
import unittest
from pathlib import Path


class ValidacaoScriptDemoTest(unittest.TestCase):
    def test_recusa_sem_confirmar(self):
        from scripts.gerar_dados_demo import validar_destino
        _, erro = validar_destino("instance/educamais_demo.db", confirmar=False, substituir=False, permitir_padrao=False)
        self.assertIsNotNone(erro)
        self.assertIn("confirmar", erro.lower())

    def test_recusa_banco_padrao_sem_permissao(self):
        from scripts.gerar_dados_demo import banco_padrao, validar_destino
        _, erro = validar_destino(banco_padrao(), confirmar=True, substituir=True, permitir_padrao=False)
        self.assertIsNotNone(erro)
        self.assertIn("padrão", erro.lower())

    def test_cli_sem_confirmar_nao_cria_arquivo(self):
        from scripts.gerar_dados_demo import main
        fd, path = tempfile.mkstemp(suffix=".db")
        os.close(fd)
        os.unlink(path)
        code = main(["--destino", path])
        self.assertEqual(code, 2)
        self.assertFalse(os.path.exists(path))

    def test_cli_como_arquivo_encontra_pacote_src(self):
        """python scripts/gerar_dados_demo.py precisa resolver src/ a partir da raiz."""
        import subprocess
        import sys
        root = Path(__file__).resolve().parent.parent
        r = subprocess.run(
            [
                sys.executable,
                str(root / "scripts" / "gerar_dados_demo.py"),
                "--destino",
                str(root / "instance" / "educamais.db"),
                "--confirmar",
            ],
            cwd=str(root),
            capture_output=True,
            text=True,
        )
        self.assertEqual(r.returncode, 2, r.stderr or r.stdout)
        self.assertIn("padrão", (r.stderr or "").lower())

    def test_uri_relativa_da_demo_fica_na_raiz_do_projeto(self):
        from src.config import Config, resolver_sqlite_uri
        uri = resolver_sqlite_uri("sqlite:///instance/educamais_demo.db", Config.ROOT_DIR)
        normalizado = uri.replace("\\", "/")
        self.assertTrue(normalizado.endswith("/instance/educamais_demo.db"), uri)
        self.assertTrue(normalizado.startswith("sqlite:///"), uri)
        self.assertIn("EDUCA_MAIS_PALMEIRA", normalizado.upper())


class DadosDemoPopuladoTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        cls._db_path = tmp.name
        from src.config import Config
        cls._old_uri = Config.SQLALCHEMY_DATABASE_URI
        Config.SQLALCHEMY_DATABASE_URI = "sqlite:///" + Path(cls._db_path).resolve().as_posix()
        from src import create_app
        cls.app = create_app()
        cls.app.testing = True
        with cls.app.app_context():
            from scripts.gerar_dados_demo import popular_dados_demo
            cls.cred = popular_dados_demo()

    @classmethod
    def tearDownClass(cls):
        from src.config import Config
        Config.SQLALCHEMY_DATABASE_URI = cls._old_uri
        try:
            os.unlink(cls._db_path)
        except OSError:
            pass

    def test_estrutura_minima_ficticia(self):
        with self.app.app_context():
            from src.models import Aluno, Escola, Planejamento, Professor, RegistroFalta, RegistroNota, Turma, Usuario
            from scripts.gerar_dados_demo import INEP_LUA, INEP_SOL
            self.assertEqual(Escola.query.count(), 2)
            self.assertTrue(Escola.query.filter_by(inep=INEP_SOL).first())
            self.assertTrue(Escola.query.filter_by(inep=INEP_LUA).first())
            self.assertGreaterEqual(Usuario.query.filter_by(papel="gestor_escolar").count(), 2)
            self.assertGreaterEqual(Usuario.query.filter_by(papel="coordenador_pedagogico").count(), 1)
            self.assertGreaterEqual(Professor.query.count(), 2)
            self.assertGreaterEqual(Turma.query.count(), 2)
            self.assertTrue(Aluno.query.filter_by(nome="Carla Sem Turma Demo", turma_id=None).first())
            self.assertTrue(Aluno.query.filter_by(nome="Bruno Recuperação Demo").first())
            self.assertTrue(Aluno.query.filter_by(nome="Ana Aprovada Demo").first())
            self.assertGreater(RegistroNota.query.count(), 0)
            self.assertGreater(RegistroFalta.query.count(), 0)
            self.assertTrue(Planejamento.query.filter_by(status="pendente").first())
            self.assertTrue(Planejamento.query.filter_by(status="aprovado").first())

    def test_situacoes_academicas_demo(self):
        with self.app.app_context():
            from src.models import Aluno, Disciplina
            from src.notas import calcular_notas_aluno
            mat = Disciplina.query.filter_by(nome="Matemática").first()
            ana = Aluno.query.filter_by(nome="Ana Aprovada Demo").first()
            bruno = Aluno.query.filter_by(nome="Bruno Recuperação Demo").first()
            self.assertEqual(calcular_notas_aluno(ana.id, mat.id)["situacao"], "APROVADO")
            self.assertEqual(calcular_notas_aluno(bruno.id, mat.id)["situacao"], "EM RECUPERAÇÃO")

    def test_login_demo_gestor(self):
        client = self.app.test_client()
        from scripts.gerar_dados_demo import INEP_SOL, SENHA_DEMO
        resp = client.post("/api/auth/login", json={"login": INEP_SOL, "senha": SENHA_DEMO})
        self.assertEqual(resp.status_code, 200, (resp.get_json() or {}).get("error"))


if __name__ == "__main__":
    unittest.main()

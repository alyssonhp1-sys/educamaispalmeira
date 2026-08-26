from src import db, login_manager
from flask_login import UserMixin
from datetime import datetime
from sqlalchemy import inspect, or_, text

@login_manager.user_loader
def load_user(user_id):
    return db.session.get(Usuario, int(user_id))

class Usuario(db.Model, UserMixin):
    id = db.Column(db.Integer, primary_key=True)
    login = db.Column(db.String(50), unique=True, nullable=False)
    nome = db.Column(db.String(150), nullable=True)
    senha_hash = db.Column(db.String(128), nullable=True, default=None)
    papel = db.Column(db.String(30), nullable=False)
    primeiro_acesso = db.Column(db.Boolean, default=True)
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=True)
    escola = db.relationship('Escola', backref=db.backref('usuarios', cascade="all, delete-orphan"))
    def get_id(self): return str(self.id)

class Escola(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    inep = db.Column(db.String(20), unique=True, nullable=False)
    
    # CONFIGURAÇÃO DE OFERTA (NOVO)
    oferta_infantil = db.Column(db.Boolean, default=True)
    oferta_fundamental = db.Column(db.Boolean, default=True)

class Professor(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), nullable=False)
    cpf = db.Column(db.String(20), unique=True, nullable=False)
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=False)
    escola = db.relationship('Escola', backref='professores_lista')
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuario.id'), unique=True, nullable=False)
    usuario = db.relationship('Usuario', backref=db.backref('professor', uselist=False, cascade="all, delete-orphan"))

class Turma(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(50), nullable=False)
    ano_letivo = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(20), default='ativa') # ativa / concluida
    
    # NOVO: Define se é 'fundamental' (notas) ou 'infantil' (pareceres)
    etapa_ensino = db.Column(db.String(20), default='fundamental')
    
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=False)
    escola = db.relationship('Escola', backref=db.backref('turmas'))
    # NULL = sem limite (turmas já existentes). Valor positivo limita vagas de alunos ativos.
    capacidade = db.Column(db.Integer, nullable=True)

class Disciplina(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(80), nullable=False, unique=True)

class Alocacao(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    professor_id = db.Column(db.Integer, db.ForeignKey('professor.id'), nullable=False)
    turma_id = db.Column(db.Integer, db.ForeignKey('turma.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplina.id'), nullable=True) # Pode ser null na infantil
    # Aulas previstas no ano para esta alocação. Null = ainda não informada (não inventar calendário).
    carga_horaria_prevista = db.Column(db.Integer, nullable=True)
    professor = db.relationship('Professor', backref=db.backref('alocacoes', cascade="all, delete-orphan"))
    turma = db.relationship('Turma', backref=db.backref('alocacoes', cascade="all, delete-orphan"))
    disciplina = db.relationship('Disciplina')

class Aluno(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), nullable=False)
    cpf = db.Column(db.String(20), unique=True, nullable=False)
    
    # Dados Pessoais
    endereco = db.Column(db.String(200), nullable=True)
    telefone = db.Column(db.String(20), nullable=True)
    data_nascimento = db.Column(db.Date, nullable=True)
    local_nascimento = db.Column(db.String(100), nullable=True)
    nome_mae = db.Column(db.String(150), nullable=True)
    prof_mae = db.Column(db.String(100), nullable=True)
    nome_pai = db.Column(db.String(150), nullable=True)
    prof_pai = db.Column(db.String(100), nullable=True)
    tem_alergia = db.Column(db.String(200), nullable=True)
    tem_deficiencia = db.Column(db.String(200), nullable=True)
    rota_transporte = db.Column(db.String(100), nullable=True)
    nis_bolsa = db.Column(db.String(50), nullable=True)
    
    # Cadastral: ativo | inativo | transferido. Não confundir com a situação acadêmica.
    situacao = db.Column(db.String(20), default='ativo')

    # Escola de origem permanece mesmo se a turma for encerrada ou excluída.
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=True)
    escola = db.relationship('Escola', backref=db.backref('alunos_escola'))

    # Relacionamento com Turma Atual (null = sem turma / aguardando rematrícula)
    turma_id = db.Column(db.Integer, db.ForeignKey('turma.id', ondelete='SET NULL'), nullable=True)
    turma = db.relationship('Turma', backref=db.backref('alunos'))

# --- TABELAS OPERACIONAIS (Ano Vigente) ---

# Para Ensino Fundamental
class RegistroNota(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    valor = db.Column(db.Float)
    bimestre = db.Column(db.Integer, nullable=False)
    tipo = db.Column(db.String(50), nullable=False)
    aluno_id = db.Column(db.Integer, db.ForeignKey('aluno.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplina.id'), nullable=False)
    aluno = db.relationship('Aluno', backref=db.backref('notas', cascade="all, delete-orphan"))

# NOVO: Para Educação Infantil
class RelatorioDescritivo(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    eixo = db.Column(db.String(50), nullable=False) # Ex: "Linguagem", "Socioafetivo"
    bimestre = db.Column(db.Integer, nullable=False)
    avaliacao = db.Column(db.String(50), nullable=False) # "Em desenvolvimento", "Conquistado"
    observacao = db.Column(db.Text, nullable=True)
    aluno_id = db.Column(db.Integer, db.ForeignKey('aluno.id'), nullable=False)
    aluno = db.relationship('Aluno', backref=db.backref('relatorios_infantil', cascade="all, delete-orphan"))

class RegistroFalta(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quantidade = db.Column(db.Integer)
    bimestre = db.Column(db.Integer, nullable=False)
    aluno_id = db.Column(db.Integer, db.ForeignKey('aluno.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplina.id'), nullable=True) # Null na infantil
    aluno = db.relationship('Aluno', backref=db.backref('faltas', cascade="all, delete-orphan"))


class RegistroAula(db.Model):
    """Registro de aula do diário de classe. Tabela nova; não altera Planejamento."""
    __tablename__ = "registro_aula"
    id = db.Column(db.Integer, primary_key=True)
    professor_id = db.Column(db.Integer, db.ForeignKey("professor.id"), nullable=False)
    turma_id = db.Column(db.Integer, db.ForeignKey("turma.id"), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey("disciplina.id"), nullable=True)
    alocacao_id = db.Column(db.Integer, db.ForeignKey("alocacao.id"), nullable=True)
    data = db.Column(db.Date, nullable=False)
    bimestre = db.Column(db.Integer, nullable=False)
    quantidade_aulas = db.Column(db.Integer, nullable=False)
    conteudo = db.Column(db.Text, nullable=False)
    metodologia = db.Column(db.Text, nullable=False)
    observacao = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), nullable=False, default="pendente")
    coordenador_id = db.Column(db.Integer, db.ForeignKey("usuario.id"), nullable=True)
    data_validacao = db.Column(db.DateTime, nullable=True)
    motivo_invalidacao = db.Column(db.Text, nullable=True)
    criado_em = db.Column(db.DateTime, default=datetime.utcnow, nullable=False)
    atualizado_em = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    professor = db.relationship("Professor")
    turma = db.relationship("Turma")
    disciplina = db.relationship("Disciplina")
    alocacao = db.relationship("Alocacao")
    coordenador = db.relationship("Usuario", foreign_keys=[coordenador_id])
    __table_args__ = (
        db.Index("ix_aula_turma_disc_data", "turma_id", "disciplina_id", "data"),
        db.Index("ix_aula_professor", "professor_id"),
        db.Index("ix_aula_status", "status"),
    )


class RegistroFrequencia(db.Model):
    """Chamada diária (PRESENTE/FALTA). Tabela nova; create_all não altera tabelas existentes."""
    __tablename__ = "registro_frequencia"
    id = db.Column(db.Integer, primary_key=True)
    aluno_id = db.Column(db.Integer, db.ForeignKey("aluno.id"), nullable=False)
    turma_id = db.Column(db.Integer, db.ForeignKey("turma.id"), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey("disciplina.id"), nullable=True)
    professor_id = db.Column(db.Integer, db.ForeignKey("professor.id"), nullable=True)
    alocacao_id = db.Column(db.Integer, db.ForeignKey("alocacao.id"), nullable=True)
    registro_aula_id = db.Column(db.Integer, db.ForeignKey("registro_aula.id"), nullable=True)
    data = db.Column(db.Date, nullable=False)
    bimestre = db.Column(db.Integer, nullable=False)
    situacao = db.Column(db.String(20), nullable=False)
    aluno = db.relationship("Aluno", backref=db.backref("frequencias", cascade="all, delete-orphan"))
    turma = db.relationship("Turma")
    disciplina = db.relationship("Disciplina")
    professor = db.relationship("Professor")
    alocacao = db.relationship("Alocacao")
    registro_aula = db.relationship("RegistroAula", backref=db.backref("frequencias", cascade="all, delete-orphan"))
    __table_args__ = (
        db.Index("ix_freq_turma_disc_data", "turma_id", "disciplina_id", "data"),
        db.Index("ix_freq_aluno_data", "aluno_id", "disciplina_id", "data"),
    )

# --- TABELA DE ARQUIVO MORTO (HISTÓRICO) ---
# Guarda o resumo final de cada ano para consulta futura
class HistoricoAnual(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    ano_letivo = db.Column(db.Integer, nullable=False)
    aluno_id = db.Column(db.Integer, db.ForeignKey('aluno.id'), nullable=False)
    escola_nome = db.Column(db.String(100))
    turma_nome = db.Column(db.String(50))
    etapa = db.Column(db.String(20)) # infantil ou fundamental
    
    # Armazena o JSON com todas as notas/pareceres daquele ano
    dados_fechamento = db.Column(db.Text) 
    
    situacao_final = db.Column(db.String(20)) # Aprovado/Reprovado
    aluno = db.relationship('Aluno', backref='historico_escolar')

class Aviso(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    titulo = db.Column(db.String(100), nullable=False)
    conteudo = db.Column(db.Text, nullable=False)
    data_criacao = db.Column(db.DateTime, default=datetime.utcnow)
    autor_id = db.Column(db.Integer, db.ForeignKey('usuario.id'), nullable=False)
    escola_destino_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=True)
    autor = db.relationship('Usuario', foreign_keys=[autor_id])
    escola_destino = db.relationship('Escola', foreign_keys=[escola_destino_id])

class Planejamento(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    professor_id = db.Column(db.Integer, db.ForeignKey('professor.id'), nullable=False)
    turma_id = db.Column(db.Integer, db.ForeignKey('turma.id'), nullable=False)
    data_envio = db.Column(db.DateTime, default=datetime.utcnow)
    conteudo = db.Column(db.Text, nullable=False)
    arquivo = db.Column(db.String(300), nullable=True)
    feedback_coordenacao = db.Column(db.Text, nullable=True)
    status = db.Column(db.String(20), default='pendente')
    arquivado = db.Column(db.Boolean, default=False)
    professor = db.relationship('Professor')
    turma = db.relationship('Turma')


MEDIA_MINIMA_PADRAO = 6.0


class ConfiguracaoAcademica(db.Model):
    """Uma linha vigente para a rede. create_all cria a tabela sem tocar nas demais."""
    __tablename__ = "configuracao_academica"
    id = db.Column(db.Integer, primary_key=True)
    media_minima = db.Column(db.Float, nullable=False, default=MEDIA_MINIMA_PADRAO)
    atualizado_em = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)


def alunos_da_escola(escola_id):
    """Alunos da escola, inclusive os que estão sem turma (turma_id nulo)."""
    return (
        Aluno.query.outerjoin(Turma, Aluno.turma_id == Turma.id)
        .filter(or_(Aluno.escola_id == escola_id, Turma.escola_id == escola_id))
        .distinct()
        .all()
    )


def ensure_schema():
    """
    Ajustes não destrutivos em bancos já existentes.
    create_all() não adiciona colunas novas em tabelas antigas.
    """
    insp = inspect(db.engine)
    tabelas = insp.get_table_names()
    if 'aluno' not in tabelas:
        return
    colunas = {c['name'] for c in insp.get_columns('aluno')}
    if 'escola_id' not in colunas:
        db.session.execute(text('ALTER TABLE aluno ADD COLUMN escola_id INTEGER'))
        db.session.commit()

    if 'turma' in tabelas:
        colunas_turma = {c['name'] for c in insp.get_columns('turma')}
        if 'capacidade' not in colunas_turma:
            db.session.execute(text('ALTER TABLE turma ADD COLUMN capacidade INTEGER'))
            db.session.commit()

    if 'alocacao' in tabelas:
        colunas_aloc = {c['name'] for c in insp.get_columns('alocacao')}
        if 'carga_horaria_prevista' not in colunas_aloc:
            db.session.execute(text('ALTER TABLE alocacao ADD COLUMN carga_horaria_prevista INTEGER'))
            db.session.commit()

    if 'registro_frequencia' in tabelas:
        colunas_freq = {c['name'] for c in insp.get_columns('registro_frequencia')}
        if 'registro_aula_id' not in colunas_freq:
            db.session.execute(text('ALTER TABLE registro_frequencia ADD COLUMN registro_aula_id INTEGER'))
            db.session.commit()

    Aluno.query.filter(Aluno.situacao == 'cursando').update(
        {Aluno.situacao: 'ativo'}, synchronize_session=False
    )
    db.session.commit()

    pendentes = Aluno.query.filter(Aluno.escola_id.is_(None)).all()
    if not pendentes:
        return
    for aluno in pendentes:
        if aluno.turma is not None:
            aluno.escola_id = aluno.turma.escola_id
            continue
        hist = (
            HistoricoAnual.query.filter_by(aluno_id=aluno.id)
            .order_by(HistoricoAnual.id.desc())
            .first()
        )
        if hist and hist.escola_nome:
            escola = Escola.query.filter_by(nome=hist.escola_nome).first()
            if escola:
                aluno.escola_id = escola.id
    db.session.commit()

import os
from datetime import datetime
import json
from flask import Flask, render_template, request, redirect, url_for, flash, jsonify
from flask_sqlalchemy import SQLAlchemy
from flask_bcrypt import Bcrypt
from flask_login import LoginManager, UserMixin, login_user, logout_user, login_required, current_user

# --- CONFIGURAÇÃO INICIAL ---
basedir = os.path.abspath(os.path.dirname(__file__))
app = Flask(__name__)
app.config['SECRET_KEY'] = 'uma-chave-secreta-bem-dificil'
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///' + os.path.join(basedir, 'instance', 'sistema.db')
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

# Inicialização das extensões
db = SQLAlchemy(app)
bcrypt = Bcrypt(app)
login_manager = LoginManager(app)
login_manager.login_view = 'login'
login_manager.login_message = "Por favor, faça o login para aceder a esta página."
login_manager.login_message_category = "info"


# --- MODELOS DO BANCO DE DADOS ---
class Usuario(db.Model, UserMixin):
    id = db.Column(db.Integer, primary_key=True)
    login = db.Column(db.String(80), unique=True, nullable=False)
    senha_hash = db.Column(db.String(128), nullable=True)
    papel = db.Column(db.String(20), nullable=False)
    primeiro_acesso = db.Column(db.Boolean, default=True)
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=True)
    escola = db.relationship('Escola', backref=db.backref('usuario', uselist=False, cascade="all, delete-orphan"))

    def get_id(self):
        return str(self.id)

class Escola(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(100), nullable=False)
    inep = db.Column(db.String(20), unique=True, nullable=False)

class Professor(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), nullable=False)
    cpf = db.Column(db.String(20), unique=True, nullable=False)
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=False)
    escola = db.relationship('Escola', backref='professores')
    usuario_id = db.Column(db.Integer, db.ForeignKey('usuario.id'), unique=True, nullable=False)
    usuario = db.relationship('Usuario', backref=db.backref('professor', uselist=False, cascade="all, delete-orphan"), foreign_keys=[usuario_id])

class Alocacao(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    professor_id = db.Column(db.Integer, db.ForeignKey('professor.id'), nullable=False)
    turma_id = db.Column(db.Integer, db.ForeignKey('turma.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplina.id'), nullable=False)
    professor = db.relationship('Professor', backref=db.backref('alocacoes', cascade="all, delete-orphan"))
    turma = db.relationship('Turma', backref=db.backref('alocacoes', cascade="all, delete-orphan"))
    disciplina = db.relationship('Disciplina')

class Turma(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(50), nullable=False)
    ano_letivo = db.Column(db.Integer, nullable=False)
    escola_id = db.Column(db.Integer, db.ForeignKey('escola.id'), nullable=False)
    escola = db.relationship('Escola', backref=db.backref('turmas', cascade="all, delete-orphan"))

class Disciplina(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(80), nullable=False, unique=True)
    
class Aluno(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    nome = db.Column(db.String(150), nullable=False)
    turma_id = db.Column(db.Integer, db.ForeignKey('turma.id'), nullable=False)
    turma = db.relationship('Turma', backref=db.backref('alunos', cascade="all, delete-orphan"))

class RegistroNota(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    valor = db.Column(db.Float)
    bimestre = db.Column(db.Integer, nullable=False)
    tipo = db.Column(db.String(50), nullable=False)
    aluno_id = db.Column(db.Integer, db.ForeignKey('aluno.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplina.id'), nullable=False)
    aluno = db.relationship('Aluno', backref=db.backref('notas', cascade="all, delete-orphan"))
    disciplina = db.relationship('Disciplina')

class RegistroFalta(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    quantidade = db.Column(db.Integer)
    bimestre = db.Column(db.Integer, nullable=False)
    aluno_id = db.Column(db.Integer, db.ForeignKey('aluno.id'), nullable=False)
    disciplina_id = db.Column(db.Integer, db.ForeignKey('disciplina.id'), nullable=False)
    aluno = db.relationship('Aluno', backref=db.backref('faltas', cascade="all, delete-orphan"))
    disciplina = db.relationship('Disciplina')


# --- LÓGICA DE LOGIN ---
@login_manager.user_loader
def load_user(user_id):
    return Usuario.query.get(int(user_id))

@app.route('/login', methods=['GET', 'POST'])
def login():
    if current_user.is_authenticated:
        return redirect(url_for('index'))
    if request.method == 'POST':
        login_input = request.form.get('login')
        senha = request.form.get('senha')
        usuario = Usuario.query.filter_by(login=login_input).first()
        
        if not usuario:
            flash('Login inválido. Verifique o utilizador e a senha.', 'danger')
            return redirect(url_for('login'))
        
        if usuario.papel == 'professor' and not usuario.professor:
            flash('Erro de configuração da conta do professor. Contacte o administrador.', 'danger')
            return redirect(url_for('login'))

        if usuario.primeiro_acesso and (usuario.papel == 'escola' or usuario.papel == 'professor'):
            if senha == '':
                login_user(usuario)
                return redirect(url_for('definir_senha'))
            else:
                flash('Para o primeiro acesso, use o INEP/CPF como utilizador e deixe a senha em branco.', 'info')
                return redirect(url_for('login'))

        if usuario.senha_hash and bcrypt.check_password_hash(usuario.senha_hash, senha):
            login_user(usuario)
            return redirect(url_for('index'))
        
        flash('Login inválido. Verifique o utilizador e a senha.', 'danger')
        return redirect(url_for('login'))
    return render_template('login.html')

@app.route('/logout')
@login_required
def logout():
    logout_user()
    return redirect(url_for('login'))

@app.route('/definir-senha', methods=['GET', 'POST'])
@login_required
def definir_senha():
    if not current_user.primeiro_acesso:
        return redirect(url_for('index'))
    if request.method == 'POST':
        senha1 = request.form.get('senha1')
        senha2 = request.form.get('senha2')
        if not senha1 or len(senha1) < 6:
            flash('A senha deve ter pelo menos 6 caracteres.', 'warning')
            return redirect(url_for('definir_senha'))
        if senha1 != senha2:
            flash('As senhas não coincidem. Tente novamente.', 'warning')
            return redirect(url_for('definir_senha'))
        senha_hash = bcrypt.generate_password_hash(senha1).decode('utf-8')
        current_user.senha_hash = senha_hash
        current_user.primeiro_acesso = False
        db.session.commit()
        flash('Senha definida com sucesso! Já pode usar o sistema.', 'success')
        return redirect(url_for('index'))
    return render_template('definir_senha.html')

@app.route('/alterar-senha', methods=['POST'])
@login_required
def alterar_senha():
    senha_atual = request.form.get('senha_atual')
    nova_senha = request.form.get('nova_senha')
    confirmar_senha = request.form.get('confirmar_senha')
    if not bcrypt.check_password_hash(current_user.senha_hash, senha_atual):
        flash('A senha atual está incorreta.', 'danger')
        return redirect(request.referrer)
    if not nova_senha or len(nova_senha) < 6:
        flash('A nova senha deve ter pelo menos 6 caracteres.', 'warning')
        return redirect(request.referrer)
    if nova_senha != confirmar_senha:
        flash('A nova senha e a confirmação não coincidem.', 'warning')
        return redirect(request.referrer)
    nova_senha_hash = bcrypt.generate_password_hash(nova_senha).decode('utf-8')
    current_user.senha_hash = nova_senha_hash
    db.session.commit()
    flash('Senha alterada com sucesso!', 'success')
    return redirect(request.referrer)

@app.route('/')
@login_required
def index():
    if current_user.primeiro_acesso:
        return redirect(url_for('definir_senha'))
    
    if current_user.papel == 'secretaria':
        escolas = Escola.query.order_by(Escola.nome).all()
        disciplinas = Disciplina.query.order_by(Disciplina.nome).all()
        professores = Professor.query.join(Escola).order_by(Professor.nome).all()
        turmas = Turma.query.join(Escola).order_by(Escola.nome, Turma.nome).all()
        turmas_json = json.dumps([{'id': t.id, 'nome': t.nome, 'escola_id': t.escola_id} for t in turmas])
        return render_template('index.html', escolas=escolas, disciplinas=disciplinas, professores=professores, turmas=turmas, turmas_json=turmas_json, datetime=datetime)
    
    elif current_user.papel == 'escola':
        ano_atual = datetime.now().year
        escola_id = current_user.escola_id
        turmas = Turma.query.filter_by(escola_id=escola_id).order_by(Turma.nome).all()
        professores = Professor.query.filter_by(escola_id=escola_id).order_by(Professor.nome).all()
        disciplinas = Disciplina.query.order_by(Disciplina.nome).all()
        alocacoes = Alocacao.query.join(Turma).filter(Turma.escola_id == escola_id).all()
        return render_template('painel_escola.html', turmas=turmas, ano_atual=ano_atual, professores=professores, disciplinas=disciplinas, alocacoes=alocacoes)
    
    elif current_user.papel == 'professor':
        alocacoes = current_user.professor.alocacoes
        return render_template('painel_professor.html', alocacoes=alocacoes)

    return redirect(url_for('login'))


@app.route('/turma/<int:turma_id>')
@login_required
def ver_turma(turma_id):
    turma = Turma.query.get_or_404(turma_id)
    
    acesso_permitido = False
    escola_nome = None
    if current_user.papel == 'secretaria':
        acesso_permitido = True
        escola_nome = turma.escola.nome
    elif current_user.papel == 'escola' and turma.escola_id == current_user.escola_id:
        acesso_permitido = True
        escola_nome = current_user.escola.nome
    elif current_user.papel == 'professor':
        if current_user.professor and Alocacao.query.filter_by(professor_id=current_user.professor.id, turma_id=turma_id).first():
            acesso_permitido = True
            escola_nome = current_user.professor.escola.nome
    
    if not acesso_permitido:
        flash('Acesso não autorizado a esta turma.', 'danger')
        return redirect(url_for('index'))

    if current_user.papel == 'professor':
        alocacoes_professor = Alocacao.query.filter_by(professor_id=current_user.professor.id, turma_id=turma_id).all()
        disciplinas_ids = [aloc.disciplina_id for aloc in alocacoes_professor]
        disciplinas = Disciplina.query.filter(Disciplina.id.in_(disciplinas_ids)).order_by(Disciplina.nome).all()
    else:
        disciplinas = Disciplina.query.order_by(Disciplina.nome).all()

    return render_template('turma.html', turma=turma, disciplinas=disciplinas, escola_nome=escola_nome)


# --- API ENDPOINTS ---
def check_api_turma_permission(turma):
    if not current_user.is_authenticated: return False
    if current_user.papel == 'secretaria': return True
    if current_user.papel == 'escola' and turma.escola_id == current_user.escola_id: return True
    if current_user.papel == 'professor' and current_user.professor and Alocacao.query.filter_by(professor_id=current_user.professor.id, turma_id=turma.id).first(): return True
    return False

@app.route('/api/escolas', methods=['POST'])
@login_required
def api_escolas():
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    dados = request.get_json()
    nome_escola, inep_escola = dados.get('nome'), dados.get('inep')
    if not nome_escola or not inep_escola: return jsonify({'erro': 'Nome e INEP são obrigatórios'}), 400
    if Escola.query.filter_by(inep=inep_escola).first() or Usuario.query.filter_by(login=inep_escola).first(): return jsonify({'erro': 'INEP já registado'}), 400
    nova_escola = Escola(nome=nome_escola, inep=inep_escola)
    db.session.add(nova_escola)
    db.session.commit()
    novo_usuario_escola = Usuario(login=inep_escola, papel='escola', primeiro_acesso=True, escola_id=nova_escola.id)
    db.session.add(novo_usuario_escola)
    db.session.commit()
    return jsonify({'mensagem': 'Escola registrada com sucesso!', 'escola': {'id': nova_escola.id, 'nome': nova_escola.nome, 'inep': nova_escola.inep}}), 201

@app.route('/api/escolas/<int:escola_id>', methods=['PUT'])
@login_required
def editar_escola(escola_id):
    if current_user.papel != 'secretaria':
        return jsonify({'erro': 'Acesso não autorizado'}), 403

    escola = Escola.query.get_or_404(escola_id)
    usuario_escola = escola.usuario
    dados = request.get_json()
    novo_nome = dados.get('nome')
    novo_inep = dados.get('inep')

    if not novo_nome or not novo_inep:
        return jsonify({'erro': 'Nome e INEP são obrigatórios'}), 400

    if novo_inep != escola.inep:
        inep_existente = Escola.query.filter(Escola.inep == novo_inep, Escola.id != escola_id).first()
        usuario_existente = Usuario.query.filter(Usuario.login == novo_inep, Usuario.id != (usuario_escola.id if usuario_escola else None)).first()
        if inep_existente or usuario_existente:
            return jsonify({'erro': 'Este INEP já está em uso por outra escola.'}), 400

    escola.nome = novo_nome
    escola.inep = novo_inep
    if usuario_escola:
        usuario_escola.login = novo_inep
    
    db.session.commit()
    return jsonify({
        'mensagem': 'Escola atualizada com sucesso!',
        'escola': {'id': escola.id, 'nome': escola.nome, 'inep': escola.inep}
    }), 200

@app.route('/api/disciplinas', methods=['POST'])
@login_required
def api_disciplinas():
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    dados = request.get_json()
    nome_disciplina = dados.get('nome')
    if not nome_disciplina: return jsonify({'erro': 'O nome da disciplina é obrigatório'}), 400
    if Disciplina.query.filter_by(nome=nome_disciplina).first(): return jsonify({'erro': 'Essa disciplina já existe'}), 400
    nova_disciplina = Disciplina(nome=nome_disciplina)
    db.session.add(nova_disciplina)
    db.session.commit()
    return jsonify({'mensagem': 'Disciplina registrada com sucesso!', 'disciplina': {'id': nova_disciplina.id, 'nome': nova_disciplina.nome}}), 201

@app.route('/api/disciplinas/<int:disciplina_id>', methods=['PUT'])
@login_required
def editar_disciplina(disciplina_id):
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    disciplina = Disciplina.query.get_or_404(disciplina_id)
    dados = request.get_json()
    novo_nome = dados.get('nome')
    if not novo_nome: return jsonify({'erro': 'O nome da disciplina é obrigatório'}), 400
    disciplina_existente = Disciplina.query.filter(Disciplina.nome == novo_nome, Disciplina.id != disciplina_id).first()
    if disciplina_existente: return jsonify({'erro': 'Já existe uma disciplina com esse nome'}), 400
    disciplina.nome = novo_nome
    db.session.commit()
    return jsonify({'mensagem': 'Disciplina atualizada com sucesso!', 'disciplina': {'id': disciplina.id, 'nome': disciplina.nome}}), 200

@app.route('/api/disciplinas/<int:disciplina_id>', methods=['DELETE'])
@login_required
def excluir_disciplina(disciplina_id):
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    disciplina = Disciplina.query.get_or_404(disciplina_id)
    if Alocacao.query.filter_by(disciplina_id=disciplina.id).first():
        return jsonify({'erro': 'Não é possível excluir. Disciplina está alocada a uma turma.'}), 400
    db.session.delete(disciplina)
    db.session.commit()
    return jsonify({'mensagem': 'Disciplina excluída com sucesso!'}), 200

@app.route('/api/professores', methods=['POST'])
@login_required
def api_professores():
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    dados = request.get_json()
    nome_professor = dados.get('nome')
    cpf_professor = dados.get('cpf')
    escola_id = dados.get('escola_id')

    if not all([nome_professor, cpf_professor, escola_id]):
        return jsonify({'erro': 'Nome, CPF e Escola são obrigatórios'}), 400
    
    if Professor.query.filter_by(cpf=cpf_professor).first() or Usuario.query.filter_by(login=cpf_professor).first():
        return jsonify({'erro': 'CPF já registrado no sistema'}), 400

    escola = Escola.query.get(escola_id)
    if not escola: return jsonify({'erro': 'Escola não encontrada'}), 404

    novo_usuario_professor = Usuario(login=cpf_professor, papel='professor', primeiro_acesso=True)
    novo_professor = Professor(nome=nome_professor, cpf=cpf_professor, escola_id=escola.id, usuario=novo_usuario_professor)
    
    db.session.add(novo_usuario_professor)
    db.session.add(novo_professor)
    db.session.commit()

    return jsonify({
        'mensagem': 'Professor registrado com sucesso!', 
        'professor': {
            'id': novo_professor.id, 
            'nome': novo_professor.nome, 
            'cpf': novo_professor.cpf,
            'escola_nome': escola.nome
        }
    }), 201

@app.route('/api/professores/<int:professor_id>', methods=['PUT'])
@login_required
def editar_professor(professor_id):
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    professor = Professor.query.get_or_404(professor_id)
    dados = request.get_json()
    novo_nome = dados.get('nome')
    novo_cpf = dados.get('cpf')

    if not novo_nome or not novo_cpf: return jsonify({'erro': 'Nome e CPF são obrigatórios'}), 400
    
    cpf_existente = Professor.query.filter(Professor.cpf == novo_cpf, Professor.id != professor_id).first()
    if cpf_existente: return jsonify({'erro': 'Este CPF já está em uso por outro professor.'}), 400

    if professor.usuario:
        professor.usuario.login = novo_cpf
    
    professor.nome = novo_nome
    professor.cpf = novo_cpf
    db.session.commit()
    return jsonify({'mensagem': 'Professor atualizado com sucesso!', 'professor': {'id': professor.id, 'nome': professor.nome, 'cpf': professor.cpf}}), 200

@app.route('/api/professores/<int:professor_id>', methods=['DELETE'])
@login_required
def excluir_professor(professor_id):
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    professor = Professor.query.get_or_404(professor_id)
    if Alocacao.query.filter_by(professor_id=professor.id).first():
        return jsonify({'erro': 'Não é possível excluir. Professor está alocado a uma turma.'}), 400
    
    db.session.delete(professor)
    db.session.commit()
    return jsonify({'mensagem': 'Professor excluído com sucesso!'}), 200

# ROTA PARA ESCOLA CRIAR TURMA
@app.route('/api/turmas', methods=['POST'])
@login_required
def criar_turma():
    if current_user.papel != 'escola':
        return jsonify({'erro': 'Acesso não autorizado'}), 403
    
    dados = request.get_json()
    nome_turma = dados.get('nome')
    ano_letivo = dados.get('ano_letivo')

    if not nome_turma or not ano_letivo:
        return jsonify({'erro': 'Nome da turma e ano letivo são obrigatórios'}), 400
    
    nova_turma = Turma(nome=nome_turma, ano_letivo=int(ano_letivo), escola_id=current_user.escola_id)
    db.session.add(nova_turma)
    db.session.commit()
    
    return jsonify({
        'mensagem': 'Turma registrada com sucesso!', 
        'turma': {'id': nova_turma.id, 'nome': nova_turma.nome, 'ano_letivo': nova_turma.ano_letivo}
    }), 201

@app.route('/api/turmas/<int:turma_id>', methods=['PUT'])
@login_required
def editar_turma(turma_id):
    turma = Turma.query.get_or_404(turma_id)
    if not (current_user.papel == 'escola' and turma.escola_id == current_user.escola_id):
        return jsonify({'erro': 'Acesso não autorizado'}), 403
    dados = request.get_json()
    turma.nome = dados.get('nome', turma.nome)
    turma.ano_letivo = dados.get('ano_letivo', turma.ano_letivo)
    db.session.commit()
    return jsonify({'mensagem': 'Turma atualizada com sucesso!', 'turma': {'id': turma.id, 'nome': turma.nome, 'ano_letivo': turma.ano_letivo}}), 200

@app.route('/api/turmas/<int:turma_id>', methods=['DELETE'])
@login_required
def excluir_turma(turma_id):
    turma = Turma.query.get_or_404(turma_id)
    if not (current_user.papel == 'escola' and turma.escola_id == current_user.escola_id):
        return jsonify({'erro': 'Acesso não autorizado'}), 403
    if turma.alunos:
        return jsonify({'erro': 'Não é possível excluir. A turma possui alunos.'}), 400
    db.session.delete(turma)
    db.session.commit()
    return jsonify({'mensagem': 'Turma excluída com sucesso!'}), 200


@app.route('/api/turmas/<int:turma_id>/alunos', methods=['POST'])
@login_required
def adicionar_aluno(turma_id):
    if current_user.papel != 'escola': return jsonify({'erro': 'Acesso não autorizado'}), 403
    turma = Turma.query.get_or_404(turma_id)
    if turma.escola_id != current_user.escola_id: return jsonify({'erro': 'Acesso não autorizado'}), 403
    dados = request.get_json()
    nome_aluno = dados.get('nome')
    if not nome_aluno: return jsonify({'erro': 'O nome do aluno é obrigatório'}), 400
    novo_aluno = Aluno(nome=nome_aluno, turma_id=turma.id)
    db.session.add(novo_aluno)
    db.session.commit()
    return jsonify({'mensagem': 'Aluno registrado com sucesso!', 'aluno': {'id': novo_aluno.id, 'nome': novo_aluno.nome}}), 201

@app.route('/api/alunos/<int:aluno_id>', methods=['DELETE'])
@login_required
def excluir_aluno(aluno_id):
    if current_user.papel != 'escola': return jsonify({'erro': 'Acesso não autorizado'}), 403
    aluno = Aluno.query.get_or_404(aluno_id)
    if aluno.turma.escola_id != current_user.escola_id: return jsonify({'erro': 'Acesso não autorizado'}), 403
    db.session.delete(aluno)
    db.session.commit()
    return jsonify({'mensagem': 'Aluno excluído com sucesso!'})

@app.route('/api/turmas/<int:turma_id>/disciplinas/<int:disciplina_id>/notas', methods=['GET', 'POST'])
@login_required
def api_notas(turma_id, disciplina_id):
    turma = Turma.query.get_or_404(turma_id)
    if not check_api_turma_permission(turma):
        return jsonify({'erro': 'Acesso não autorizado'}), 403
    
    if request.method == 'GET':
        alunos_ids = [aluno.id for aluno in turma.alunos]
        notas = RegistroNota.query.filter(RegistroNota.aluno_id.in_(alunos_ids), RegistroNota.disciplina_id == disciplina_id).all()
        return jsonify([{'aluno_id': n.aluno_id, 'tipo': n.tipo, 'valor': n.valor} for n in notas])
    
    if request.method == 'POST':
        if not (current_user.papel == 'escola' or current_user.papel == 'professor'): 
            return jsonify({'erro': 'Apenas escolas ou professores podem salvar notas'}), 403
        
        notas_recebidas = request.get_json()
        alunos_ids = [aluno.id for aluno in turma.alunos]
        RegistroNota.query.filter(RegistroNota.aluno_id.in_(alunos_ids), RegistroNota.disciplina_id == disciplina_id).delete()
        for nota_data in notas_recebidas:
            if nota_data.get('valor') is not None:
                nova_nota = RegistroNota(aluno_id=nota_data['aluno_id'], disciplina_id=disciplina_id, tipo=nota_data['tipo'], bimestre=nota_data['bimestre'], valor=float(nota_data['valor']) if nota_data['valor'] else None)
                db.session.add(nova_nota)
        db.session.commit()
        return jsonify({'mensagem': 'Notas guardadas com sucesso!'})

@app.route('/api/turmas/<int:turma_id>/disciplinas/<int:disciplina_id>/faltas', methods=['GET', 'POST'])
@login_required
def api_faltas(turma_id, disciplina_id):
    turma = Turma.query.get_or_404(turma_id)
    if not check_api_turma_permission(turma):
        return jsonify({'erro': 'Acesso não autorizado'}), 403
    
    alunos_ids = [aluno.id for aluno in turma.alunos]
    if request.method == 'GET':
        faltas = RegistroFalta.query.filter(RegistroFalta.aluno_id.in_(alunos_ids), RegistroFalta.disciplina_id == disciplina_id).all()
        return jsonify([{'aluno_id': f.aluno_id, 'bimestre': f.bimestre, 'quantidade': f.quantidade} for f in faltas])
    
    if request.method == 'POST':
        if not (current_user.papel == 'escola' or current_user.papel == 'professor'): 
            return jsonify({'erro': 'Apenas escolas ou professores podem salvar faltas'}), 403
        
        faltas_recebidas = request.get_json()
        RegistroFalta.query.filter(RegistroFalta.aluno_id.in_(alunos_ids), RegistroFalta.disciplina_id == disciplina_id).delete()
        for falta_data in faltas_recebidas:
            if falta_data.get('quantidade') is not None:
                nova_falta = RegistroFalta(aluno_id=falta_data['aluno_id'], disciplina_id=disciplina_id, bimestre=falta_data['bimestre'], quantidade=int(falta_data['quantidade']))
                db.session.add(nova_falta)
        db.session.commit()
        return jsonify({'mensagem': 'Faltas guardadas com sucesso!'})

@app.route('/api/alocacoes', methods=['POST'])
@login_required
def api_alocacoes():
    if current_user.papel != 'escola': return jsonify({'erro': 'Acesso não autorizado'}), 403
    dados = request.get_json()
    professor_id, turma_id, disciplina_id = dados.get('professor_id'), dados.get('turma_id'), dados.get('disciplina_id')
    if not all([professor_id, turma_id, disciplina_id]): return jsonify({'erro': 'Todos os campos são obrigatórios'}), 400
    alocacao_existente = Alocacao.query.filter_by(turma_id=turma_id, disciplina_id=disciplina_id).first()
    if alocacao_existente: db.session.delete(alocacao_existente)
    nova_alocacao = Alocacao(professor_id=professor_id, turma_id=turma_id, disciplina_id=disciplina_id)
    db.session.add(nova_alocacao)
    db.session.commit()
    professor = Professor.query.get(professor_id)
    turma = Turma.query.get(turma_id)
    disciplina = Disciplina.query.get(disciplina_id)
    return jsonify({'mensagem': 'Professor alocado com sucesso!', 'alocacao': {'professor_nome': professor.nome, 'turma_nome': turma.nome, 'disciplina_nome': disciplina.nome}}), 201

@app.route('/api/turmas/<int:turma_id>/disciplinas/<int:disciplina_id>/professor', methods=['GET'])
@login_required
def get_professor_alocado(turma_id, disciplina_id):
    turma = Turma.query.get_or_404(turma_id)
    if not check_api_turma_permission(turma):
        return jsonify({'erro': 'Acesso não autorizado'}), 403
    
    alocacao = Alocacao.query.filter_by(turma_id=turma_id, disciplina_id=disciplina_id).first()
    if alocacao:
        return jsonify({'professor_nome': alocacao.professor.nome})
    return jsonify({'professor_nome': 'Não alocado'})

@app.route('/api/monitoramento/turma/<int:turma_id>/disciplina/<int:disciplina_id>')
@login_required
def api_monitoramento(turma_id, disciplina_id):
    if current_user.papel != 'secretaria': return jsonify({'erro': 'Acesso não autorizado'}), 403
    turma = Turma.query.get_or_404(turma_id)
    alunos = Aluno.query.filter_by(turma_id=turma.id).order_by(Aluno.nome).all()
    alunos_data = []
    for aluno in alunos:
        notas = RegistroNota.query.filter_by(aluno_id=aluno.id, disciplina_id=disciplina_id).all()
        faltas = RegistroFalta.query.filter_by(aluno_id=aluno.id, disciplina_id=disciplina_id).all()
        aluno_data = {'id': aluno.id, 'nome': aluno.nome, 'notas': [{'tipo': n.tipo, 'valor': n.valor} for n in notas], 'faltas': [{'bimestre': f.bimestre, 'quantidade': f.quantidade} for f in faltas]}
        alunos_data.append(aluno_data)
    return jsonify(alunos_data)


# --- COMANDOS DE TERMINAL ---
@app.cli.command('init-db')
def init_db_command():
    db.drop_all()
    db.create_all()
    senha_hash = bcrypt.generate_password_hash('admin').decode('utf-8')
    usuario_secretaria = Usuario(login='secretaria', senha_hash=senha_hash, papel='secretaria', primeiro_acesso=False)
    db.session.add(usuario_secretaria)
    db.session.add(Disciplina(nome='Matemática'))
    db.session.add(Disciplina(nome='Português'))
    db.session.add(Disciplina(nome='Ciências'))
    db.session.commit()
    print('Banco de dados inicializado, utilizador "secretaria" e disciplinas de exemplo criados.')


# --- EXECUTAR A APLICAÇÃO ---
if __name__ == '__main__':
    app.run(debug=True)

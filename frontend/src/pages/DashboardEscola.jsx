import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import { request, jsonBody } from "../api.js";

export default function DashboardEscola({ data, onReload }) {
  const nav = useNavigate();
  const [tab, setTab] = useState("turmas");
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [busca, setBusca] = useState([]);
  const [alunoDoc, setAlunoDoc] = useState(null);

  async function matricular() {
    const r = await request("/api/alunos", { method: "POST", body: jsonBody(form) });
    setModal(null);
    onReload();
    if (r.id) window.open(`/documentos/comprovante-matricula/${r.id}`, "_blank");
  }

  async function criarTurma() {
    await request("/api/turmas", {
      method: "POST",
      body: jsonBody({ nome: form.nome, ano_letivo: form.ano_letivo, etapa: form.etapa }),
    });
    setModal(null);
    onReload();
  }

  async function buscar(q) {
    if (!q || q.length < 2) { setBusca([]); return; }
    setBusca(await request(`/api/alunos/busca?q=${encodeURIComponent(q)}`));
  }

  async function excluir(tipo, id) {
    if (!window.confirm("Excluir?")) return;
    await request(`/api/excluir/${tipo}/${id}`, { method: "DELETE" });
    onReload();
  }

  return (
    <>
      <div className="hero escola">
        <div>
          <small className="muted">Painel do Gestor</small>
          <h2 style={{ margin: "0.2rem 0" }}>{data.escola.nome}</h2>
          <span className="badge">INEP: {data.escola.inep}</span>
        </div>
        <div className="flex">
          <button className="btn btn-primary" onClick={() => { setForm({ turma_id: data.turmas[0]?.id }); setModal("matricula"); }}>
            <i className="fas fa-user-plus" /> Matricular Aluno
          </button>
          <button className="btn btn-outline" onClick={() => { setForm({ ano_letivo: new Date().getFullYear(), etapa: data.escola.ofertaFundamental ? "fundamental" : "infantil" }); setModal("turma"); }}>
            <i className="fas fa-plus" /> Nova Turma
          </button>
        </div>
      </div>

      <div className="tabs">
        {[["turmas", "Em Curso"], ["historico", "Histórico"], ["alunos", "Alunos"], ["professores", "Professores"], ["disciplinas", "Disciplinas"], ["docs", "Documentos"]].map(([k, l]) => (
          <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "turmas" && (
        <div className="grid grid-3">
          {data.turmas.map((t) => (
            <div className="card" key={t.id}>
              <div className="card-body">
                <div className="toolbar">
                  <h4 style={{ margin: 0 }}>{t.nome} <span className="badge badge-light">{t.etapaEnsino}</span></h4>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => excluir("turma", t.id)}><i className="fas fa-trash-alt" /></button>
                </div>
                <p className="muted">{t.anoLetivo} • {t.qtdAlunos} alunos</p>
                <div className="flex">
                  <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Abrir diário</button>
                  <button className="btn btn-sm btn-outline" onClick={async () => {
                    if (!window.confirm("Encerrar ano desta turma?")) return;
                    await request(`/api/turmas/${t.id}/encerrar`, { method: "POST" });
                    onReload();
                  }}>Encerrar</button>
                </div>
              </div>
            </div>
          ))}
          {!data.turmas.length && <p className="muted">Nenhuma turma ativa.</p>}
        </div>
      )}

      {tab === "historico" && (
        <div className="card">
          <table>
            <thead><tr><th>Turma</th><th>Ano</th><th></th></tr></thead>
            <tbody>
              {data.historico.map((t) => (
                <tr key={t.id}><td>{t.nome}</td><td>{t.anoLetivo}</td><td><button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Ver</button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "alunos" && (
        <div className="card">
          <table>
            <thead><tr><th>Nome</th><th>CPF</th><th>Turma</th><th></th></tr></thead>
            <tbody>
              {data.alunos.map((a) => (
                <tr key={a.id}>
                  <td>{a.nome}</td><td>{a.cpf}</td><td>{a.turmaNome}</td>
                  <td className="row-actions">
                    <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/boletim/${a.id}`, "_blank")}>Boletim</button>
                    <button className="btn btn-sm btn-danger" onClick={() => excluir("aluno", a.id)}><i className="fas fa-trash" /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "professores" && (
        <div className="card">
          <div className="card-header toolbar">
            <span>Professores</span>
            <button className="btn btn-sm btn-success" onClick={() => { setForm({}); setModal("alocar"); }}>Vincular</button>
          </div>
          <table>
            <thead><tr><th>Nome</th><th>CPF</th><th></th></tr></thead>
            <tbody>
              {data.professores.map((p) => (
                <tr key={p.id}><td>{p.nome}</td><td>{p.cpf}</td><td><button className="btn btn-sm btn-danger" onClick={() => excluir("professor", p.id)}><i className="fas fa-trash" /></button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "disciplinas" && (
        <div className="card">
          <div className="card-header toolbar">
            <span>Disciplinas</span>
            <button className="btn btn-sm btn-primary" onClick={() => { setForm({}); setModal("disc"); }}>Nova</button>
          </div>
          <table>
            <tbody>
              {data.disciplinas.map((d) => (
                <tr key={d.id}><td>{d.nome}</td><td><button className="btn btn-sm btn-danger" onClick={() => excluir("disciplina", d.id)}><i className="fas fa-trash" /></button></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === "docs" && (
        <div className="card">
          <div className="card-body">
            <label className="label">Buscar aluno para emitir documento</label>
            <div className="rel">
              <input className="input" placeholder="Nome ou CPF" onChange={(e) => buscar(e.target.value)} />
              {!!busca.length && (
                <div className="sugestoes">
                  {busca.map((a) => (
                    <div key={a.id} className="sugestao" onClick={() => { setAlunoDoc(a); setBusca([]); }}>
                      <strong>{a.nome}</strong> <span className="muted">{a.cpf} • {a.turma}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {alunoDoc && (
              <div className="mt flex">
                <strong>{alunoDoc.nome}</strong>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/declaracao/cursando/${alunoDoc.id}`, "_blank")}>Declaração</button>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/boletim/${alunoDoc.id}`, "_blank")}>Boletim/Parecer</button>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/comprovante-matricula/${alunoDoc.id}`, "_blank")}>Ficha</button>
              </div>
            )}
          </div>
        </div>
      )}

      {modal === "matricula" && (
        <Modal title="Ficha de Matrícula" color="var(--primary-orange)" large onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={matricular}>Finalizar e imprimir</button>}>
          <div className="grid grid-2">
            <div><label className="label">Nome</label><input className="input field" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} /></div>
            <div><label className="label">CPF</label><input className="input field" value={form.cpf || ""} onChange={(e) => setForm({ ...form, cpf: e.target.value })} /></div>
            <div><label className="label">Nascimento</label><input className="input field" type="date" value={form.data_nascimento || ""} onChange={(e) => setForm({ ...form, data_nascimento: e.target.value })} /></div>
            <div><label className="label">Turma</label>
              <select className="input field" value={form.turma_id || ""} onChange={(e) => setForm({ ...form, turma_id: e.target.value })}>
                {data.turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </div>
            <div><label className="label">Endereço</label><input className="input field" value={form.endereco || ""} onChange={(e) => setForm({ ...form, endereco: e.target.value })} /></div>
            <div><label className="label">Telefone</label><input className="input field" value={form.telefone || ""} onChange={(e) => setForm({ ...form, telefone: e.target.value })} /></div>
            <div><label className="label">Nome da mãe</label><input className="input field" value={form.nome_mae || ""} onChange={(e) => setForm({ ...form, nome_mae: e.target.value })} /></div>
            <div><label className="label">Nome do pai</label><input className="input field" value={form.nome_pai || ""} onChange={(e) => setForm({ ...form, nome_pai: e.target.value })} /></div>
          </div>
        </Modal>
      )}

      {modal === "turma" && (
        <Modal title="Nova Turma" color="var(--primary-orange)" onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={criarTurma}>Salvar</button>}>
          <input className="input field" placeholder="Nome" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          <select className="input field" value={form.etapa || "fundamental"} onChange={(e) => setForm({ ...form, etapa: e.target.value })}>
            {data.escola.ofertaFundamental && <option value="fundamental">Ensino Fundamental</option>}
            {data.escola.ofertaInfantil && <option value="infantil">Educação Infantil</option>}
            <option value="eja">EJA</option>
          </select>
          <input className="input field" type="number" value={form.ano_letivo || ""} onChange={(e) => setForm({ ...form, ano_letivo: e.target.value })} />
        </Modal>
      )}

      {modal === "disc" && (
        <Modal title="Nova Disciplina" color="var(--primary-orange)" onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={async () => { await request("/api/disciplinas", { method: "POST", body: jsonBody({ nome: form.nome }) }); setModal(null); onReload(); }}>Salvar</button>}>
          <input className="input" placeholder="Nome" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
        </Modal>
      )}

      {modal === "alocar" && (
        <Modal title="Vincular Professor" color="#198754" onClose={() => setModal(null)}
          footer={<button className="btn btn-success" onClick={async () => { await request("/api/alocacoes", { method: "POST", body: jsonBody(form) }); setModal(null); onReload(); }}>Salvar</button>}>
          <label className="label">Professor</label>
          <select className="input field" onChange={(e) => setForm({ ...form, professor_id: e.target.value })}>
            <option value="">Selecione</option>
            {data.professores.map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
          <label className="label">Disciplina</label>
          <select className="input field" onChange={(e) => setForm({ ...form, disciplina_id: e.target.value })}>
            <option value="">Selecione</option>
            {data.disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
          </select>
          <label className="label">Turma</label>
          <select className="input field" onChange={(e) => setForm({ ...form, turma_id: e.target.value })}>
            <option value="">Selecione</option>
            {data.turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
        </Modal>
      )}
    </>
  );
}

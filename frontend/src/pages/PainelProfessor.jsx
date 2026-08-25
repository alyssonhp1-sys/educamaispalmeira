import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { request } from "../api.js";

export default function PainelProfessor({ data, onReload }) {
  const nav = useNavigate();
  const [tab, setTab] = useState("ativos");
  const [form, setForm] = useState({
    turma_id: data.alocacoes[0]?.turmaId || "",
    conteudo: "",
  });

  async function enviar() {
    const fd = new FormData();
    fd.append("turma_id", form.turma_id);
    fd.append("conteudo", form.conteudo);
    const file = document.getElementById("arquivoPlan")?.files?.[0];
    if (file) fd.append("arquivo", file);
    await request("/api/planejamento/enviar", { method: "POST", body: fd });
    setForm({ ...form, conteudo: "" });
    onReload();
  }

  async function arquivar(id) {
    await request(`/api/planejamento/${id}/arquivar`, { method: "POST" });
    onReload();
  }

  const lista = tab === "ativos" ? data.planejamentos : data.arquivados;

  return (
    <>
      <div className="hero prof">
        <div>
          <h2>Olá, {data.usuario.professorNome || data.usuario.nome}</h2>
          <div className="muted"><i className="fas fa-school" /> {data.escolaNome}</div>
        </div>
        <span className="badge badge-light">Docente</span>
      </div>
      <div className="grid grid-2">
        <div>
          <h4>Diários de Classe</h4>
          {data.alocacoes.map((a) => (
            <div className="class-item" key={a.id}>
              <div>
                <strong>{a.disciplinaNome}</strong>
                <div className="muted">{a.turmaNome}</div>
              </div>
              <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${a.turmaId}`)}>Acessar</button>
            </div>
          ))}
          {!data.alocacoes.length && <p className="muted">Nenhuma turma vinculada.</p>}
        </div>
        <div className="card">
          <div className="card-header">Enviar planejamento</div>
          <div className="card-body">
            <label className="label">Turma</label>
            <select className="input field" value={form.turma_id} onChange={(e) => setForm({ ...form, turma_id: e.target.value })}>
              {data.alocacoes.map((a) => <option key={a.id} value={a.turmaId}>{a.disciplinaNome} - {a.turmaNome}</option>)}
            </select>
            <label className="label">Descrição</label>
            <textarea className="input field" rows="3" value={form.conteudo} onChange={(e) => setForm({ ...form, conteudo: e.target.value })} />
            <label className="label">Anexo</label>
            <input id="arquivoPlan" className="input field" type="file" />
            <button className="btn btn-primary" style={{ width: "100%" }} onClick={enviar}>Enviar</button>
          </div>
          <div className="tabs" style={{ padding: "0 1rem" }}>
            <button className={`tab ${tab === "ativos" ? "active" : ""}`} onClick={() => setTab("ativos")}>Ativos</button>
            <button className={`tab ${tab === "arquivo" ? "active" : ""}`} onClick={() => setTab("arquivo")}>Arquivo</button>
          </div>
          {lista.map((p) => (
            <div className="plan-item" key={p.id}>
              <div className="toolbar">
                <strong>{p.turmaNome}</strong>
                <span className="badge">{p.status}</span>
              </div>
              <p className="muted">{p.conteudo}</p>
              {p.feedback && <p><strong>Coordenação:</strong> {p.feedback}</p>}
              <button className="btn btn-sm btn-light" onClick={() => arquivar(p.id)}><i className="fas fa-archive" /></button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { request, jsonBody } from "../api.js";
import { classeStatusPlano, rotuloStatusPlano } from "../ui.js";

export default function PainelProfessor({ data, onReload }) {
  const nav = useNavigate();
  const [secao, setSecao] = useState("diarios");
  const [tab, setTab] = useState("ativos");
  const [form, setForm] = useState({
    turma_id: data.alocacoes[0]?.turmaId || "",
    conteudo: "",
  });
  const [reenvio, setReenvio] = useState({});
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");

  const turmasUnicas = [];
  data.alocacoes.forEach((a) => {
    if (!turmasUnicas.some((t) => t.turmaId === a.turmaId)) {
      turmasUnicas.push(a);
    }
  });

  async function enviar() {
    setErro("");
    setMsg("");
    const fd = new FormData();
    fd.append("turma_id", form.turma_id);
    fd.append("conteudo", form.conteudo);
    const file = document.getElementById("arquivoPlan")?.files?.[0];
    if (file) fd.append("arquivo", file);
    try {
      await request("/api/planejamento/enviar", { method: "POST", body: fd });
      setForm({ ...form, conteudo: "" });
      setMsg("Planejamento enviado para a coordenação.");
      onReload();
    } catch (e) {
      setErro(e.message || "Não foi possível enviar o planejamento.");
    }
  }

  async function arquivar(id) {
    await request(`/api/planejamento/${id}/arquivar`, { method: "POST" });
    onReload();
  }

  async function reenviar(p) {
    setErro("");
    try {
      await request(`/api/planejamento/${p.id}/reenviar`, {
        method: "POST",
        body: jsonBody({ conteudo: reenvio[p.id] ?? p.conteudo }),
      });
      setMsg("Planejamento reenviado. A coordenação verá o conteúdo atualizado.");
      onReload();
    } catch (e) {
      setErro(e.message || "Não foi possível reenviar.");
    }
  }

  const lista = tab === "ativos" ? data.planejamentos : data.arquivados;
  const devolvidos = (data.planejamentos || []).filter((p) => p.status === "revisar");

  return (
    <>
      <div className="hero prof">
        <div>
          <p className="kicker">Painel do professor · Educa+ Palmeira</p>
          <h2>Olá, {data.usuario.professorNome || data.usuario.nome}</h2>
          <div className="muted"><i className="fas fa-school" /> {data.escolaNome}</div>
        </div>
        <span className="badge badge-light">Docente</span>
      </div>

      <div className="grid-stats mb">
        <div className="stat"><h2>{turmasUnicas.length}</h2><p>Turmas</p></div>
        <div className="stat"><h2>{data.alocacoes.length}</h2><p>Disciplinas alocadas</p></div>
        <div className="stat"><h2>{(data.planejamentos || []).length}</h2><p>Planos ativos</p></div>
        <div className="stat"><h2>{devolvidos.length}</h2><p>Com feedback</p></div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && <div className="alert alert-danger">{erro}</div>}

      <div className="tabs">
        <button className={`tab ${secao === "diarios" ? "active" : ""}`} onClick={() => setSecao("diarios")}>Turmas, notas e faltas</button>
        <button className={`tab ${secao === "planos" ? "active" : ""}`} onClick={() => setSecao("planos")}>Planejamentos e feedback</button>
      </div>

      {secao === "diarios" && (
        <div className="card">
          <div className="card-header">Diários das suas alocações</div>
          <div className="card-body">
            {!data.alocacoes.length && <p className="muted">Nenhuma turma vinculada a este professor.</p>}
            {data.alocacoes.map((a) => (
              <div className="class-item" key={a.id}>
                <div>
                  <strong>{a.disciplinaNome}</strong>
                  <div className="muted">{a.turmaNome}</div>
                </div>
                <div className="flex" style={{ flexWrap: "wrap" }}>
                  <button className="btn btn-sm btn-primary" onClick={() => nav(`/turma/${a.turmaId}?aba=notas`)}>Notas</button>
                  <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${a.turmaId}?aba=frequencia`)}>Faltas</button>
                  <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${a.turmaId}?aba=documentos`)}>Relatórios</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {secao === "planos" && (
        <div className="grid grid-2">
          <div className="card">
            <div className="card-header">Enviar planejamento</div>
            <div className="card-body">
              <label className="label">Turma / disciplina</label>
              <select className="input field" value={form.turma_id} onChange={(e) => setForm({ ...form, turma_id: e.target.value })}>
                {data.alocacoes.map((a) => <option key={a.id} value={a.turmaId}>{a.disciplinaNome} — {a.turmaNome}</option>)}
              </select>
              <label className="label">Conteúdo / metodologia</label>
              <textarea className="input field" rows="4" value={form.conteudo} onChange={(e) => setForm({ ...form, conteudo: e.target.value })} placeholder="Descreva o plano de aula para a coordenação." />
              <label className="label">Anexo (opcional)</label>
              <input id="arquivoPlan" className="input field" type="file" />
              <button className="btn btn-primary" style={{ width: "100%" }} onClick={enviar}>Enviar para a coordenação</button>
            </div>
          </div>
          <div>
            <div className="tabs" style={{ padding: 0 }}>
              <button className={`tab ${tab === "ativos" ? "active" : ""}`} onClick={() => setTab("ativos")}>Em acompanhamento</button>
              <button className={`tab ${tab === "arquivo" ? "active" : ""}`} onClick={() => setTab("arquivo")}>Arquivo</button>
            </div>
            {lista.map((p) => (
              <div className={`plan-item ${p.status}`} key={p.id}>
                <div className="toolbar">
                  <strong>{p.turmaNome}</strong>
                  <span className={`badge ${classeStatusPlano(p.status)}`}>{rotuloStatusPlano(p.status)}</span>
                </div>
                <p className="muted">{p.conteudo}</p>
                {p.feedback && (
                  <div className="feedback-box">
                    <strong>Feedback da coordenação</strong>
                    <p>{p.feedback}</p>
                  </div>
                )}
                {p.status === "revisar" && tab === "ativos" && (
                  <div className="mt">
                    <label className="label">Corrigir e reenviar</label>
                    <textarea
                      className="input field"
                      rows="3"
                      value={reenvio[p.id] ?? p.conteudo}
                      onChange={(e) => setReenvio({ ...reenvio, [p.id]: e.target.value })}
                    />
                    <button className="btn btn-sm btn-primary" onClick={() => reenviar(p)}>Reenviar para análise</button>
                  </div>
                )}
                <button className="btn btn-sm btn-light mt" onClick={() => arquivar(p.id)}><i className="fas fa-archive" /> Arquivar</button>
              </div>
            ))}
            {!lista.length && <div className="card"><div className="card-body muted">Nenhum planejamento nesta lista.</div></div>}
          </div>
        </div>
      )}
    </>
  );
}

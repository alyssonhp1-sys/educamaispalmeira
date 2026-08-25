import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { request, jsonBody } from "../api.js";

export default function DashboardCoordenador({ data, onReload }) {
  const nav = useNavigate();
  const [tab, setTab] = useState("ativos");

  async function avaliar(id, status) {
    const feedback = status === "revisar" ? window.prompt("Feedback para o professor:") : "";
    await request(`/api/coordenacao/planejamento/${id}`, {
      method: "POST",
      body: jsonBody({ status, feedback }),
    });
    onReload();
  }

  async function arquivar(id) {
    await request(`/api/planejamento/${id}/arquivar`, { method: "POST" });
    onReload();
  }

  const lista = tab === "ativos" ? data.planejamentos : data.arquivados;

  return (
    <>
      <div className="hero coord">
        <div>
          <h2><i className="fas fa-clipboard-check" /> Coordenação</h2>
          <div className="muted">{data.escola.nome}</div>
        </div>
      </div>
      <div className="grid grid-2">
        <div>
          <div className="toolbar mb">
            <h4>Planejamentos recebidos</h4>
            <div className="tabs">
              <button className={`tab blue ${tab === "ativos" ? "active" : ""}`} onClick={() => setTab("ativos")}>Ativos</button>
              <button className={`tab blue ${tab === "arquivo" ? "active" : ""}`} onClick={() => setTab("arquivo")}>Arquivo</button>
            </div>
          </div>
          {lista.map((p) => (
            <div className={`plan-item ${p.status}`} key={p.id}>
              <div className="toolbar">
                <div>
                  <strong>{p.professorNome}</strong>
                  <div className="muted">{p.turmaNome} • {p.dataEnvio}</div>
                </div>
                {tab === "ativos" && p.status === "pendente" ? (
                  <div className="flex">
                    <button className="btn btn-sm btn-success" onClick={() => avaliar(p.id, "aprovado")}>Aprovar</button>
                    <button className="btn btn-sm btn-danger" onClick={() => avaliar(p.id, "revisar")}>Revisar</button>
                  </div>
                ) : (
                  <div className="flex">
                    <span className="badge">{p.status}</span>
                    <button className="btn btn-sm btn-light" onClick={() => arquivar(p.id)}><i className="fas fa-archive" /></button>
                  </div>
                )}
              </div>
              <p className="muted">{p.conteudo}</p>
              {p.arquivo && <a className="btn btn-sm btn-primary" href={`/static/uploads/${p.arquivo}`} target="_blank" rel="noreferrer">Baixar anexo</a>}
              {p.feedback && <p><strong>Feedback:</strong> {p.feedback}</p>}
            </div>
          ))}
          {!lista.length && <div className="card"><div className="card-body muted">Nenhum planejamento.</div></div>}
        </div>
        <div>
          <h4>Turmas</h4>
          {data.turmas.map((t) => (
            <div className="class-item" key={t.id}>
              <div><strong>{t.nome}</strong><div className="muted">{t.qtdAlunos} alunos</div></div>
              <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Diário</button>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}

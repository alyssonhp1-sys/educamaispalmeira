import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import Kpi from "../components/Kpi.jsx";
import { request, jsonBody } from "../api.js";
import { classeStatusPlano, rotuloStatusPlano } from "../ui.js";

export default function DashboardCoordenador({ data, onReload }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const secao = params.get("secao") || "visao";
  const [tab, setTab] = useState("ativos");
  const [revisao, setRevisao] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [erro, setErro] = useState("");
  const [msg, setMsg] = useState("");

  async function avaliar(id, status, texto) {
    setErro("");
    try {
      await request(`/api/coordenacao/planejamento/${id}`, {
        method: "POST",
        body: jsonBody({ status, feedback: texto || "" }),
      });
      setRevisao(null);
      setFeedback("");
      setMsg(status === "aprovado" ? "Planejamento aprovado." : "Devolvido ao professor com feedback.");
      onReload();
    } catch (e) {
      setErro(e.message || "Não foi possível registrar a avaliação.");
    }
  }

  async function arquivar(id) {
    await request(`/api/planejamento/${id}/arquivar`, { method: "POST" });
    onReload();
  }

  const lista = tab === "ativos" ? data.planejamentos : data.arquivados;
  const pendentes = (data.planejamentos || []).filter((p) => p.status === "pendente");
  const devolvidos = (data.planejamentos || []).filter((p) => p.status === "revisar");
  const aprovados = (data.planejamentos || []).filter((p) => p.status === "aprovado");
  const mostrarPlanos = secao === "planos" || secao === "visao";
  const mostrarAtencao = secao !== "planos";

  return (
    <>
      <div className="page-head">
        <div>
          <p className="kicker">Coordenação pedagógica</p>
          <h1 className="page-title">{data.escola.nome}</h1>
          <p className="page-meta">Planejamentos, diários e alunos em atenção</p>
        </div>
      </div>

      <div className="grid-stats mb">
        <Kpi icon="fa-hourglass-half" value={pendentes.length} label="Pendentes" tone={pendentes.length ? "accent" : undefined} />
        <Kpi icon="fa-undo" value={devolvidos.length} label="Devolvidos" />
        <Kpi icon="fa-check" value={aprovados.length} label="Aprovados" />
        <Kpi icon="fa-exclamation-circle" value={(data.alunosEmRisco || []).length} label="Alunos em atenção" tone={(data.alunosEmRisco || []).length ? "warn" : undefined} />
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && !revisao && <div className="alert alert-danger">{erro}</div>}

      {mostrarPlanos && (
      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Planejamentos</h2>
            <p className="section-sub">Aprovar, devolver e acompanhar o que chegou da equipe</p>
          </div>
          <div className="tabs" style={{ margin: 0 }}>
            <button className={`tab ${tab === "ativos" ? "active" : ""}`} onClick={() => setTab("ativos")}>Ativos</button>
            <button className={`tab ${tab === "arquivo" ? "active" : ""}`} onClick={() => setTab("arquivo")}>Arquivo</button>
          </div>
        </div>
          {lista.map((p) => (
            <div className={`plan-item ${p.status}`} key={p.id}>
              <div className="toolbar">
                <div>
                  <strong>{p.professorNome}</strong>
                  <div className="muted">{p.turmaNome} · {p.dataEnvio}</div>
                </div>
                {tab === "ativos" && p.status === "pendente" ? (
                  <div className="flex">
                    <button className="btn btn-sm btn-outline" onClick={() => avaliar(p.id, "aprovado")}>Aprovar</button>
                    <button className="btn btn-sm btn-ghost" onClick={() => { setErro(""); setFeedback(""); setRevisao(p); }}>Devolver</button>
                  </div>
                ) : (
                  <div className="flex">
                    <span className={`badge ${classeStatusPlano(p.status)}`}>{rotuloStatusPlano(p.status)}</span>
                    <button className="btn btn-sm btn-ghost" onClick={() => arquivar(p.id)}><i className="fas fa-archive" /></button>
                  </div>
                )}
              </div>
              <p className="muted">{p.conteudo}</p>
              {p.arquivo && <a className="btn btn-sm btn-outline" href={`/static/uploads/${p.arquivo}`} target="_blank" rel="noreferrer">Baixar anexo</a>}
              {p.feedback && (
                <div className="feedback-box">
                  <strong>Feedback enviado ao professor</strong>
                  <p>{p.feedback}</p>
                </div>
              )}
            </div>
          ))}
          {!lista.length && <div className="empty-state">Nenhum planejamento.</div>}
      </section>
      )}

      {mostrarAtencao && (
      <div className="grid grid-2 mb">
        <div className="card">
          <div className="card-header">Alunos em atenção</div>
          <div className="card-body">
            <p className="section-sub">Situação já calculada pelo motor de notas.</p>
            {(data.alunosEmRisco || []).map((a) => (
              <div className="class-item" key={a.id}>
                <div>
                  <strong>{a.nome}</strong>
                  <div className="muted">{a.turmaNome} · {a.disciplinaNome} · média {a.ma != null ? a.ma : "—"}</div>
                </div>
                <span className={`badge ${a.situacao === "REPROVADO" ? "badge-danger" : "badge-warn"}`}>{a.situacao}</span>
              </div>
            ))}
            {!(data.alunosEmRisco || []).length && <div className="empty-state">Nenhum aluno em recuperação ou reprovado.</div>}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Diários sem lançamento</div>
          <div className="card-body">
            <p className="section-sub">Alocações ativas sem notas ou parecer.</p>
            {(data.diariosPendentes || []).map((d, i) => (
              <div className="class-item" key={`${d.turmaId}-${d.disciplinaNome}-${i}`}>
                <div>
                  <strong>{d.turmaNome}</strong>
                  <div className="muted">{d.disciplinaNome} · {d.professorNome || "Sem professor"}</div>
                </div>
                <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${d.turmaId}`)}>Abrir</button>
              </div>
            ))}
            {!(data.diariosPendentes || []).length && <div className="empty-state">Não há diários sem lançamento.</div>}
          </div>
        </div>
      </div>
      )}

      {mostrarAtencao && (
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Turmas da escola</h2>
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Turma</th><th>Alunos</th><th></th></tr></thead>
              <tbody>
                {data.turmas.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.nome}</strong></td>
                    <td>{t.qtdAlunos}</td>
                    <td className="row-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Diário</button>
                    </td>
                  </tr>
                ))}
                {!data.turmas.length && <tr><td colSpan="3"><div className="empty-state">Nenhuma turma ativa.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>
      )}

      {revisao && (
        <Modal title="Devolver para revisão" color="#dc3545" onClose={() => setRevisao(null)}
          footer={<button className="btn btn-danger" onClick={() => avaliar(revisao.id, "revisar", feedback)}>Enviar feedback</button>}>
          {erro && <div className="alert alert-danger">{erro}</div>}
          <p>Professor: <strong>{revisao.professorNome}</strong></p>
          <p className="muted">{revisao.conteudo}</p>
          <label className="label">Feedback obrigatório</label>
          <textarea className="input" rows="4" value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Explique o que precisa ser ajustado." />
        </Modal>
      )}
    </>
  );
}

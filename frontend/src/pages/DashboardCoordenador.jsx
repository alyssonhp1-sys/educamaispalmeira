import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import { request, jsonBody } from "../api.js";
import { classeStatusPlano, rotuloStatusPlano } from "../ui.js";

export default function DashboardCoordenador({ data, onReload }) {
  const nav = useNavigate();
  const [tab, setTab] = useState("ativos");
  const [revisao, setRevisao] = useState(null);
  const [feedback, setFeedback] = useState("");
  const [erro, setErro] = useState("");
  const [msg, setMsg] = useState("");
  const ind = data.indicadores || {};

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

  return (
    <>
      <div className="hero coord">
        <div>
          <p className="kicker">Coordenação pedagógica · Educa+ Palmeira</p>
          <h2><i className="fas fa-clipboard-check" /> {data.escola.nome}</h2>
          <div className="muted">Monitoramento da escola e dos planos de aula</div>
        </div>
      </div>

      <div className="grid-stats mb">
        <div className="stat"><h2>{ind.turmasAtivas ?? data.turmas.length}</h2><p>Turmas ativas</p></div>
        <div className="stat"><h2>{pendentes.length}</h2><p>Planos em análise</p></div>
        <div className="stat"><h2>{(data.alunosEmRisco || []).length}</h2><p>Alunos em risco</p></div>
        <div className="stat"><h2>{(data.diariosPendentes || []).length}</h2><p>Diários sem lançamento</p></div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && !revisao && <div className="alert alert-danger">{erro}</div>}

      <div className="grid grid-2 mb">
        <div className="card">
          <div className="card-header">Alunos em risco acadêmico</div>
          <div className="card-body">
            <p className="muted">Situação já calculada pelo motor de notas (recuperação ou reprovação).</p>
            {(data.alunosEmRisco || []).map((a) => (
              <div className="class-item" key={a.id}>
                <div>
                  <strong>{a.nome}</strong>
                  <div className="muted">{a.turmaNome} · {a.disciplinaNome} · média {a.ma != null ? a.ma : "—"}</div>
                </div>
                <span className={`badge ${a.situacao === "REPROVADO" ? "badge-danger" : "badge-warn"}`}>{a.situacao}</span>
              </div>
            ))}
            {!(data.alunosEmRisco || []).length && <p className="muted">Nenhum aluno em recuperação ou reprovado no momento.</p>}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Pendências de diário</div>
          <div className="card-body">
            <p className="muted">Alocações ativas sem nenhum lançamento de notas ou parecer.</p>
            {(data.diariosPendentes || []).map((d, i) => (
              <div className="class-item" key={`${d.turmaId}-${d.disciplinaNome}-${i}`}>
                <div>
                  <strong>{d.turmaNome}</strong>
                  <div className="muted">{d.disciplinaNome} · {d.professorNome || "Sem professor"}</div>
                </div>
                <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${d.turmaId}`)}>Abrir</button>
              </div>
            ))}
            {!(data.diariosPendentes || []).length && <p className="muted">Não há diários sem lançamento nas turmas ativas.</p>}
          </div>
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
                  <div className="muted">{p.turmaNome} · {p.dataEnvio}</div>
                </div>
                {tab === "ativos" && p.status === "pendente" ? (
                  <div className="flex">
                    <button className="btn btn-sm btn-success" onClick={() => avaliar(p.id, "aprovado")}>Aprovar</button>
                    <button className="btn btn-sm btn-danger" onClick={() => { setErro(""); setFeedback(""); setRevisao(p); }}>Devolver</button>
                  </div>
                ) : (
                  <div className="flex">
                    <span className={`badge ${classeStatusPlano(p.status)}`}>{rotuloStatusPlano(p.status)}</span>
                    <button className="btn btn-sm btn-light" onClick={() => arquivar(p.id)}><i className="fas fa-archive" /></button>
                  </div>
                )}
              </div>
              <p className="muted">{p.conteudo}</p>
              {p.arquivo && <a className="btn btn-sm btn-primary" href={`/static/uploads/${p.arquivo}`} target="_blank" rel="noreferrer">Baixar anexo</a>}
              {p.feedback && (
                <div className="feedback-box">
                  <strong>Feedback enviado ao professor</strong>
                  <p>{p.feedback}</p>
                </div>
              )}
            </div>
          ))}
          {!lista.length && <div className="card"><div className="card-body muted">Nenhum planejamento.</div></div>}
        </div>
        <div>
          <h4>Turmas da escola</h4>
          {data.turmas.map((t) => (
            <div className="class-item" key={t.id}>
              <div><strong>{t.nome}</strong><div className="muted">{t.qtdAlunos} alunos</div></div>
              <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Diário</button>
            </div>
          ))}
        </div>
      </div>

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

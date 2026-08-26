import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Kpi from "../components/Kpi.jsx";
import { request, jsonBody } from "../api.js";
import { classeStatusPlano, rotuloStatusPlano } from "../ui.js";

export default function PainelProfessor({ data, onReload }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const secao = params.get("secao") || "diarios";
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

  const porTurma = [];
  data.alocacoes.forEach((a) => {
    let g = porTurma.find((x) => x.turmaId === a.turmaId);
    if (!g) {
      g = { turmaId: a.turmaId, turmaNome: a.turmaNome, disciplinas: [] };
      porTurma.push(g);
    }
    g.disciplinas.push(a);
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
  const aulasPendentes = (data.registrosAula || []).filter((r) => r.status === "pendente").length;

  return (
    <>
      <div className="page-head">
        <div>
          <p className="kicker">Painel do professor</p>
          <h1 className="page-title">Olá, {data.usuario.professorNome || data.usuario.nome}</h1>
          <p className="page-meta">{data.escolaNome}</p>
        </div>
      </div>

      <div className="grid-stats mb">
        <Kpi icon="fa-chalkboard" value={turmasUnicas.length} label="Minhas turmas" />
        <Kpi icon="fa-book" value={data.alocacoes.length} label="Disciplinas" />
        <Kpi icon="fa-book-open" value={aulasPendentes} label="Aulas pendentes" tone={aulasPendentes ? "accent" : undefined} />
        <Kpi icon="fa-clipboard-list" value={(data.registrosAula || []).length} label="Aulas registradas" />
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && <div className="alert alert-danger">{erro}</div>}

      {secao === "diarios" && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2 className="section-title">Diário</h2>
              <p className="section-sub">Notas, registro de aula/chamada e histórico</p>
            </div>
          </div>
          {!porTurma.length && <div className="empty-state">Nenhuma turma vinculada a este professor.</div>}
          {porTurma.map((turma) => (
            <article className="card turma-card mb" key={turma.turmaId}>
              <div className="card-body">
                <div className="turma-card-head">
                  <h3>{turma.turmaNome}</h3>
                  <span className="muted">{turma.disciplinas.length} disciplina{turma.disciplinas.length === 1 ? "" : "s"}</span>
                </div>
                {turma.disciplinas.map((a) => (
                  <div className="aloc-row" key={a.id}>
                    <div>
                      <strong>{a.disciplinaNome}</strong>
                      <div className="muted">Diário da disciplina</div>
                    </div>
                    <div className="row-actions">
                      {a.etapaEnsino === "infantil" ? (
                        <button className="btn btn-sm btn-primary" onClick={() => nav(`/turma/${a.turmaId}?aba=pareceres`)}>Notas</button>
                      ) : (
                        <button className="btn btn-sm btn-primary" onClick={() => nav(`/turma/${a.turmaId}?aba=notas&disc=${a.disciplinaId || ""}`)}>Notas</button>
                      )}
                      <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${a.turmaId}?aba=aula&disc=${a.disciplinaId || ""}`)}>Registrar aula</button>
                      <button className="btn btn-sm btn-ghost" onClick={() => nav(`/turma/${a.turmaId}?aba=historico&disc=${a.disciplinaId || ""}`)}>Histórico de aulas</button>
                      {a.etapaEnsino !== "infantil" && a.disciplinaId && (
                        <button className="btn btn-sm btn-ghost" onClick={() => window.open(`/relatorio/turma/${a.turmaId}/disciplina/${a.disciplinaId}`, "_blank")}>Ficha de rendimento</button>
                      )}
                      {a.etapaEnsino === "infantil" && (
                        <button className="btn btn-sm btn-ghost" onClick={() => nav(`/turma/${a.turmaId}?aba=pareceres`)}>Parecer</button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </section>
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
            {!lista.length && <div className="empty-state">Nenhum planejamento nesta lista.</div>}
          </div>
        </div>
      )}
    </>
  );
}

import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import Kpi from "../components/Kpi.jsx";
import { request, jsonBody } from "../api.js";
import { GraficoCarga, TabelaAcompanhamento, TabelaEducacaoInfantil } from "../components/DiarioAula.jsx";
import CalendarioLetivo from "../components/CalendarioLetivo.jsx";
import { CamposCargaAlocacao, camposCargaDe, payloadCarga } from "../components/CargaAlocacao.jsx";
import { rotuloEtapa, rotuloJornada, rotuloSituacaoAluno } from "../ui.js";

function alunoAtivo(a) {
  return a.situacao === "ativo" || a.situacao === "cursando";
}

function fichaDe(a = {}) {
  return {
    id: a.id,
    nome: a.nome || "",
    cpf: a.cpf || "",
    data_nascimento: a.dataNascimento || "",
    local_nascimento: a.localNascimento || "",
    endereco: a.endereco || "",
    telefone: a.telefone || "",
    nome_mae: a.nomeMae || "",
    prof_mae: a.profMae || "",
    nome_pai: a.nomePai || "",
    prof_pai: a.profPai || "",
    tem_alergia: a.temAlergia || "",
    tem_deficiencia: a.temDeficiencia || "",
    rota_transporte: a.rotaTransporte || "",
    nis_bolsa: a.nisBolsa || "",
    turma_id: a.turmaId || a.turma_id || "",
  };
}

function Campo({ label, children, span }) {
  return (
    <div className={`ficha-field${span ? " span" : ""}`}>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function CamposFicha({ form, setForm, turmas }) {
  function set(k, v) {
    setForm({ ...form, [k]: v });
  }
  return (
    <div className="ficha">
      <section className="ficha-sec">
        <h3 className="ficha-title">Dados do aluno</h3>
        <div className="ficha-grid">
          <Campo label="Nome"><input className="input" value={form.nome || ""} onChange={(e) => set("nome", e.target.value)} /></Campo>
          <Campo label="CPF"><input className="input" value={form.cpf || ""} onChange={(e) => set("cpf", e.target.value)} /></Campo>
          <Campo label="Nascimento"><input className="input" type="date" value={form.data_nascimento || ""} onChange={(e) => set("data_nascimento", e.target.value)} /></Campo>
          <Campo label="Local de nascimento"><input className="input" value={form.local_nascimento || ""} onChange={(e) => set("local_nascimento", e.target.value)} /></Campo>
        </div>
      </section>
      <section className="ficha-sec">
        <h3 className="ficha-title">Contato</h3>
        <div className="ficha-grid">
          <Campo label="Endereço"><input className="input" value={form.endereco || ""} onChange={(e) => set("endereco", e.target.value)} /></Campo>
          <Campo label="Telefone"><input className="input" value={form.telefone || ""} onChange={(e) => set("telefone", e.target.value)} /></Campo>
        </div>
      </section>
      <section className="ficha-sec">
        <h3 className="ficha-title">Responsáveis</h3>
        <div className="ficha-grid">
          <Campo label="Nome da mãe / responsável"><input className="input" value={form.nome_mae || ""} onChange={(e) => set("nome_mae", e.target.value)} /></Campo>
          <Campo label="Profissão da mãe"><input className="input" value={form.prof_mae || ""} onChange={(e) => set("prof_mae", e.target.value)} /></Campo>
          <Campo label="Nome do pai / responsável"><input className="input" value={form.nome_pai || ""} onChange={(e) => set("nome_pai", e.target.value)} /></Campo>
          <Campo label="Profissão do pai"><input className="input" value={form.prof_pai || ""} onChange={(e) => set("prof_pai", e.target.value)} /></Campo>
        </div>
      </section>
      <section className="ficha-sec">
        <h3 className="ficha-title">Informações complementares</h3>
        <div className="ficha-grid">
          <Campo label="Alergia"><input className="input" value={form.tem_alergia || ""} onChange={(e) => set("tem_alergia", e.target.value)} /></Campo>
          <Campo label="Deficiência"><input className="input" value={form.tem_deficiencia || ""} onChange={(e) => set("tem_deficiencia", e.target.value)} /></Campo>
          <Campo label="Rota de transporte"><input className="input" value={form.rota_transporte || ""} onChange={(e) => set("rota_transporte", e.target.value)} /></Campo>
          <Campo label="NIS / Bolsa"><input className="input" value={form.nis_bolsa || ""} onChange={(e) => set("nis_bolsa", e.target.value)} /></Campo>
        </div>
      </section>
      {turmas && (
        <section className="ficha-sec">
          <h3 className="ficha-title">Enturmação</h3>
          <div className="ficha-grid">
            <Campo label="Turma (opcional — pode enturmar depois)" span>
              <select className="input" value={form.turma_id || ""} onChange={(e) => set("turma_id", e.target.value)}>
                <option value="">Aguardando enturmação</option>
                {turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
              </select>
            </Campo>
          </div>
        </section>
      )}
    </div>
  );
}

export default function DashboardEscola({ data, onReload }) {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const tab = params.get("secao") || "turmas";
  function setTab(k) {
    const next = new URLSearchParams(params);
    if (!k || k === "turmas") next.delete("secao");
    else next.set("secao", k);
    setParams(next, { replace: true });
  }
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const [busca, setBusca] = useState([]);
  const [alunoDoc, setAlunoDoc] = useState(null);
  const [filtro, setFiltro] = useState("todos");
  const [filtroTexto, setFiltroTexto] = useState("");
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");
  const [relTurma, setRelTurma] = useState(data.turmas[0]?.id || "");
  const [relDisc, setRelDisc] = useState(data.disciplinas[0]?.id || "");
  const ind = data.indicadores || {};
  const anosLetivos = [...new Set((data.turmas || []).map((t) => t.anoLetivo).filter(Boolean))];
  const periodo = anosLetivos.length === 1
    ? `Ano letivo ${anosLetivos[0]}`
    : anosLetivos.length > 1
      ? `Anos ${anosLetivos.join(" · ")}`
      : "";

  const aguardando = useMemo(
    () => (data.alunos || []).filter((a) => !a.turmaId && alunoAtivo(a)),
    [data.alunos],
  );

  const listaAlunos = useMemo(() => {
    const termo = filtroTexto.trim().toLowerCase();
    let lista = data.alunos || [];
    if (termo) {
      lista = lista.filter((a) =>
        (a.nome || "").toLowerCase().includes(termo) || (a.cpf || "").includes(termo),
      );
    }
    if (filtro === "ativos") lista = lista.filter(alunoAtivo);
    if (filtro === "inativos") lista = lista.filter((a) => a.situacao === "inativo");
    if (filtro === "semturma") lista = lista.filter((a) => !a.turmaId && alunoAtivo(a));
    return lista;
  }, [data.alunos, filtro, filtroTexto]);

  async function matricular() {
    setErro("");
    try {
      const payload = { ...form };
      if (!payload.turma_id) delete payload.turma_id;
      const r = await request("/api/alunos", { method: "POST", body: jsonBody(payload) });
      setModal(null);
      await onReload();
      if (r.id && payload.turma_id) window.open(`/documentos/comprovante-matricula/${r.id}`, "_blank");
    } catch (e) {
      setErro(e.message || "Não foi possível matricular.");
    }
  }

  async function salvarEdicao() {
    setErro("");
    try {
      await request(`/api/alunos/${form.id}`, { method: "PUT", body: jsonBody(form) });
      setModal(null);
      setMsg("Dados do aluno atualizados.");
      await onReload();
    } catch (e) {
      setErro(e.message || "Não foi possível salvar.");
    }
  }

  async function inativar(id) {
    if (!window.confirm("Inativar este aluno? O registro, o CPF, as notas e o histórico serão preservados.")) return;
    setErro("");
    try {
      await request(`/api/alunos/${id}/inativar`, { method: "POST" });
      setMsg("Aluno inativado.");
      await onReload();
    } catch (e) {
      setErro(e.message || "Não foi possível inativar.");
    }
  }

  async function confirmarEnturmar() {
    setErro("");
    try {
      await request(`/api/alunos/${form.id}/enturmar`, {
        method: "POST",
        body: jsonBody({ turma_id: Number(form.turma_id) }),
      });
      setModal(null);
      setMsg("Aluno enturmado.");
      await onReload();
    } catch (e) {
      setErro(e.message || "Não foi possível enturmar.");
    }
  }

  async function criarTurma() {
    await request("/api/turmas", {
      method: "POST",
      body: jsonBody({
        nome: form.nome,
        ano_letivo: form.ano_letivo,
        etapa: form.etapa,
        capacidade: form.capacidade || null,
        tipo_jornada: form.tipo_jornada || null,
        carga_horaria_diaria: form.carga_horaria_diaria || null,
        carga_horaria_anual: form.carga_horaria_anual || null,
      }),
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
      <div className="page-head">
        <div>
          <p className="kicker">Gestão escolar</p>
          <h1 className="page-title">{data.escola.nome}</h1>
          <p className="page-meta">
            INEP {data.escola.inep}
            {periodo ? ` · ${periodo}` : ""}
          </p>
        </div>
      </div>

      <div className="grid-stats mb">
        <Kpi icon="fa-user-check" value={ind.alunosAtivos ?? 0} label="Alunos ativos" />
        <Kpi icon="fa-chalkboard" value={ind.turmasAtivas ?? data.turmas.length} label="Turmas" />
        <Kpi icon="fa-chalkboard-teacher" value={ind.totalProfessores ?? data.professores.length} label="Professores" />
        <Kpi
          icon="fa-user-clock"
          value={ind.alunosSemTurma ?? aguardando.length}
          label="Sem turma"
          tone={(ind.alunosSemTurma ?? aguardando.length) > 0 ? "accent" : undefined}
        />
        <Kpi icon="fa-users" value={ind.totalAlunos ?? (data.alunos || []).length} label="Alunos (total)" />
        <Kpi icon="fa-user-minus" value={ind.alunosInativos ?? 0} label="Inativos" />
      </div>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Ações rápidas</h2>
        </div>
        <div className="quick-actions">
          <button type="button" className="quick-action primary" onClick={() => { setErro(""); setForm(fichaDe({ turma_id: data.turmas[0]?.id })); setModal("matricula"); }}>
            <i className="fas fa-user-plus" />
            <strong>Novo aluno</strong>
            <span>Matricular na escola</span>
          </button>
          <button type="button" className="quick-action" onClick={() => { setForm({ ano_letivo: new Date().getFullYear(), etapa: data.escola.ofertaFundamental ? "fundamental" : "infantil" }); setModal("turma"); }}>
            <i className="fas fa-plus" />
            <strong>Nova turma</strong>
            <span>Abrir turma no ano</span>
          </button>
          <button type="button" className="quick-action" onClick={() => { setForm(camposCargaDe({})); setTab("professores"); setModal("alocar"); }}>
            <i className="fas fa-chalkboard-teacher" />
            <strong>Professor</strong>
            <span>Vincular à turma</span>
          </button>
          <button type="button" className="quick-action" onClick={() => { setTab("alunos"); setFiltro("semturma"); }}>
            <i className="fas fa-link" />
            <strong>Enturmação</strong>
            <span>{aguardando.length ? `${aguardando.length} aguardando` : "Nenhum pendente"}</span>
          </button>
          <button type="button" className="quick-action" onClick={() => setTab("docs")}>
            <i className="fas fa-file-alt" />
            <strong>Documentos</strong>
            <span>Boletins e declarações</span>
          </button>
        </div>
      </section>

      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && !modal && <div className="alert alert-danger">{erro}</div>}

      <div className="tabs">
        {[["turmas", "Em curso"], ["historico", "Histórico"], ["alunos", "Alunos"], ["professores", "Professores"], ["disciplinas", "Disciplinas"], ["acompanhamento", "Acompanhamento"], ["calendario", "Calendário"], ["docs", "Documentos"]].map(([k, l]) => (
          <button key={k} className={`tab ${tab === k ? "active" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "turmas" && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Turma</th>
                  <th>Etapa</th>
                  <th>Jornada</th>
                  <th>Ano</th>
                  <th>Alunos</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {data.turmas.map((t) => (
                  <tr key={t.id}>
                    <td><strong>{t.nome}</strong></td>
                    <td><span className="badge badge-light">{rotuloEtapa(t.etapaEnsino)}</span></td>
                    <td>{t.etapaEnsino === "infantil" ? rotuloJornada(t.tipoJornada) : "—"}</td>
                    <td>{t.anoLetivo}</td>
                    <td>
                      {t.qtdAlunos}
                      {t.capacidade ? <span className="muted"> / {t.capacidade}</span> : ""}
                    </td>
                    <td className="row-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Abrir diário</button>
                      {t.etapaEnsino === "infantil" && (
                        <button className="btn btn-sm btn-ghost" onClick={() => {
                          setForm({
                            id: t.id,
                            tipo_jornada: t.tipoJornada || "PARCIAL",
                            carga_horaria_diaria: t.cargaHorariaDiaria || "",
                            carga_horaria_anual: t.cargaHorariaAnual || "",
                          });
                          setModal("jornada");
                        }}>Jornada</button>
                      )}
                      <button className="btn btn-sm btn-ghost" onClick={async () => {
                        if (!window.confirm("Encerrar ano desta turma?")) return;
                        await request(`/api/turmas/${t.id}/encerrar`, { method: "POST" });
                        onReload();
                      }}>Encerrar</button>
                      <button className="btn btn-sm btn-ghost" title="Excluir" onClick={() => excluir("turma", t.id)}>
                        <i className="fas fa-trash-alt" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!data.turmas.length && (
                  <tr><td colSpan="6"><div className="empty-state">Nenhuma turma ativa.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "historico" && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Turma</th><th>Ano</th><th></th></tr></thead>
              <tbody>
                {data.historico.map((t) => (
                  <tr key={t.id}>
                    <td>{t.nome}</td>
                    <td>{t.anoLetivo}</td>
                    <td className="row-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Ver</button>
                    </td>
                  </tr>
                ))}
                {!data.historico.length && (
                  <tr><td colSpan="3"><div className="empty-state">Nenhuma turma encerrada.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "alunos" && (
        <>
          {!!aguardando.length && (
            <div className="card mb">
              <div className="card-header">Aguardando enturmação</div>
              <div className="table-wrap">
              <table>
                <thead><tr><th>Nome</th><th>CPF</th><th></th></tr></thead>
                <tbody>
                  {aguardando.map((a) => (
                    <tr key={a.id}>
                      <td>{a.nome}</td>
                      <td>{a.cpf}</td>
                      <td className="row-actions">
                        <button className="btn btn-sm btn-primary" onClick={() => { setErro(""); setForm({ id: a.id, nome: a.nome, turma_id: data.turmas[0]?.id }); setModal("enturmar"); }}>Enturmar</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>
          )}
          <div className="card">
            <div className="card-header">Alunos</div>
            <div className="card-body">
              <div className="toolbar mb">
                <input className="input" placeholder="Buscar por nome ou CPF" value={filtroTexto} onChange={(e) => setFiltroTexto(e.target.value)} style={{ maxWidth: 280 }} />
                <div className="tabs" style={{ margin: 0 }}>
                  {[["todos", "Todos"], ["ativos", "Ativos"], ["inativos", "Inativos"], ["semturma", "Sem turma"]].map(([k, l]) => (
                    <button key={k} className={`tab ${filtro === k ? "active" : ""}`} onClick={() => setFiltro(k)}>{l}</button>
                  ))}
                </div>
              </div>
              <div className="table-wrap">
                <table>
                <thead><tr><th>Nome</th><th>CPF</th><th>Turma</th><th>Situação</th><th></th></tr></thead>
                <tbody>
                  {listaAlunos.map((a) => (
                    <tr key={a.id}>
                      <td>{a.nome}</td>
                      <td>{a.cpf}</td>
                      <td>{a.turmaNome || <span className="muted">Sem turma</span>}</td>
                      <td>
                        <span className={`badge ${alunoAtivo(a) ? "badge-ok" : a.situacao === "inativo" ? "badge-light" : "badge-warn"}`}>
                          {rotuloSituacaoAluno(a.situacao)}
                        </span>
                      </td>
                      <td className="row-actions">
                        {a.turmaId && <button className="btn btn-sm btn-ghost" onClick={() => window.open(`/documentos/boletim/${a.id}`, "_blank")}>Boletim</button>}
                        {a.turmaId && <button className="btn btn-sm btn-ghost" onClick={() => window.open(`/documentos/declaracao/cursando/${a.id}`, "_blank")}>Declaração</button>}
                        <button className="btn btn-sm btn-outline" onClick={() => { setErro(""); setForm(fichaDe(a)); setModal("editar"); }}>Editar</button>
                        {alunoAtivo(a) && !a.turmaId && (
                          <button className="btn btn-sm btn-primary" onClick={() => { setErro(""); setForm({ id: a.id, nome: a.nome, turma_id: data.turmas[0]?.id }); setModal("enturmar"); }}>Enturmar</button>
                        )}
                        {a.situacao !== "inativo" && (
                          <button className="btn btn-sm btn-ghost" onClick={() => inativar(a.id)}>Inativar</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!listaAlunos.length && <tr><td colSpan="5"><div className="empty-state">Nenhum aluno neste filtro.</div></td></tr>}
                </tbody>
              </table>
              </div>
            </div>
          </div>
        </>
      )}

      {tab === "professores" && (
        <div className="card">
          <div className="card-header toolbar">
            <span>Professores</span>
            <button className="btn btn-sm btn-outline" onClick={() => { setForm(camposCargaDe({})); setModal("alocar"); }}>Vincular</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Nome</th><th>CPF</th><th></th></tr></thead>
              <tbody>
                {data.professores.map((p) => (
                  <tr key={p.id}>
                    <td>{p.nome}</td>
                    <td>{p.cpf}</td>
                    <td className="row-actions">
                      <button className="btn btn-sm btn-ghost" title="Excluir" onClick={() => excluir("professor", p.id)}>
                        <i className="fas fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!data.professores.length && (
                  <tr><td colSpan="3"><div className="empty-state">Nenhum professor cadastrado.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "disciplinas" && (
        <div className="card">
          <div className="card-header toolbar">
            <span>Disciplinas</span>
            <button className="btn btn-sm btn-outline" onClick={() => { setForm({}); setModal("disc"); }}>Nova</button>
          </div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Disciplina</th><th></th></tr></thead>
              <tbody>
                {data.disciplinas.map((d) => (
                  <tr key={d.id}>
                    <td>{d.nome}</td>
                    <td className="row-actions">
                      <button className="btn btn-sm btn-ghost" title="Excluir" onClick={() => excluir("disciplina", d.id)}>
                        <i className="fas fa-trash" />
                      </button>
                    </td>
                  </tr>
                ))}
                {!data.disciplinas.length && (
                  <tr><td colSpan="2"><div className="empty-state">Nenhuma disciplina cadastrada.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "calendario" && <CalendarioLetivo somenteLeitura />}

      {tab === "acompanhamento" && (
        <section className="section">
          <div className="section-head">
            <div>
              <h2 className="section-title">Acompanhamento pedagógico</h2>
              <p className="section-sub">Progresso anual e cumprimento até hoje por turma, disciplina e professor desta escola.</p>
            </div>
          </div>
          {(data.acompanhamentoPedagogico?.limitacaoCalendario) && (
            <div className="alert alert-info mb">
              {data.acompanhamentoPedagogico.observacaoCalendario || "Sem calendário letivo: o cumprimento até a data não pode ser calculado."}
            </div>
          )}
          <div className="grid-stats mb">
            <Kpi icon="fa-clock" value={data.acompanhamentoPedagogico?.cargaPrevista ?? "—"} label="Carga anual prevista" />
            <Kpi icon="fa-calendar-check" value={data.acompanhamentoPedagogico?.aulasPrevistasAteHoje ?? "—"} label="Previstas até hoje" />
            <Kpi icon="fa-check" value={data.acompanhamentoPedagogico?.aulasValidadas ?? 0} label="Aulas validadas" />
            <Kpi icon="fa-percent" value={data.acompanhamentoPedagogico?.percentualCumprimentoAteHoje == null ? "Sem previsão até a data" : `${data.acompanhamentoPedagogico.percentualCumprimentoAteHoje}%`} label="% até hoje" />
          </div>
          <div className="card mb">
            <div className="card-header">Cumprimento até hoje</div>
            <div className="card-body">
              <GraficoCarga
                itens={data.acompanhamentoPedagogico?.itens}
                rotulo={(i) => `${i.turmaNome} · ${i.disciplinaNome} · ${i.professorNome}`}
              />
            </div>
          </div>
          <div className="card mb">
            <TabelaAcompanhamento
              itens={data.acompanhamentoPedagogico?.itens}
              onEditar={(i) => {
                setForm({ ...camposCargaDe(i), alocacaoId: i.alocacaoId });
                setModal("carga");
              }}
            />
          </div>
          <div className="card">
            <div className="card-header">Educação Infantil</div>
            <TabelaEducacaoInfantil itens={data.acompanhamentoPedagogico?.educacaoInfantil} />
          </div>
        </section>
      )}

      {tab === "docs" && (
        <div className="card">
          <div className="card-body">
            <h3 className="section-title" style={{ marginTop: 0 }}>Relatório de turma por disciplina</h3>
            <div className="grid grid-3 mb">
              <div>
                <label className="label">Turma</label>
                <select className="input" value={relTurma} onChange={(e) => setRelTurma(e.target.value)}>
                  <option value="">Selecione</option>
                  {data.turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Disciplina</label>
                <select className="input" value={relDisc} onChange={(e) => setRelDisc(e.target.value)}>
                  <option value="">Selecione</option>
                  {data.disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
                </select>
              </div>
              <div style={{ display: "flex", alignItems: "end" }}>
                <button
                  className="btn btn-primary"
                  disabled={!relTurma || !relDisc}
                  onClick={() => window.open(`/relatorio/turma/${relTurma}/disciplina/${relDisc}`, "_blank")}
                >
                  Abrir relatório
                </button>
              </div>
            </div>
            <hr className="sep" />
            <label className="label">Buscar aluno para emitir documento</label>
            <div className="rel">
              <input className="input" placeholder="Nome ou CPF" onChange={(e) => buscar(e.target.value)} />
              {!!busca.length && (
                <div className="sugestoes">
                  {busca.map((a) => (
                    <div key={a.id} className="sugestao" onClick={() => { setAlunoDoc(a); setBusca([]); }}>
                      <strong>{a.nome}</strong> <span className="muted">{a.cpf} · {a.turma}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
            {alunoDoc && (
              <div className="mt docs-actions">
                <strong>{alunoDoc.nome}</strong>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/declaracao/cursando/${alunoDoc.id}`, "_blank")}>Declaração de matrícula</button>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/declaracao/conclusao/${alunoDoc.id}`, "_blank")}>Declaração de conclusão</button>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/boletim/${alunoDoc.id}`, "_blank")}>Boletim / parecer</button>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/parecer/${alunoDoc.id}`, "_blank")}>Parecer da Ed. Infantil</button>
                <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/comprovante-matricula/${alunoDoc.id}`, "_blank")}>Comprovante / ficha</button>
              </div>
            )}
          </div>
        </div>
      )}

      {modal === "matricula" && (
        <Modal title="Ficha de Matrícula" color="var(--primary-orange)" large onClose={() => setModal(null)}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => setModal(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={matricular}>Salvar matrícula</button>
            </>
          }>
          {erro && <div className="alert alert-danger">{erro}</div>}
          <CamposFicha form={form} setForm={setForm} turmas={data.turmas} />
        </Modal>
      )}

      {modal === "editar" && (
        <Modal title="Editar aluno" color="var(--primary-orange)" large onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={salvarEdicao}>Salvar</button>}>
          {erro && <div className="alert alert-danger">{erro}</div>}
          <CamposFicha form={form} setForm={setForm} />
        </Modal>
      )}

      {modal === "enturmar" && (
        <Modal title={`Enturmar ${form.nome || "aluno"}`} color="var(--primary-orange)" onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={confirmarEnturmar}>Confirmar enturmação</button>}>
          {erro && <div className="alert alert-danger">{erro}</div>}
          <label className="label">Turma da escola</label>
          <select className="input field" value={form.turma_id || ""} onChange={(e) => setForm({ ...form, turma_id: e.target.value })}>
            <option value="">Selecione</option>
            {data.turmas.map((t) => (
              <option key={t.id} value={t.id}>
                {t.nome}{t.capacidade ? ` (${t.qtdAlunos}/${t.capacidade})` : ""}
              </option>
            ))}
          </select>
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
          <label className="label">Capacidade (opcional)</label>
          <input className="input field" type="number" min="1" placeholder="Ilimitada se vazio" value={form.capacidade || ""} onChange={(e) => setForm({ ...form, capacidade: e.target.value })} />
          {form.etapa === "infantil" && (
            <>
              <label className="label">Jornada</label>
              <select className="input field" value={form.tipo_jornada || ""} onChange={(e) => setForm({ ...form, tipo_jornada: e.target.value })}>
                <option value="">Não informada</option>
                <option value="PARCIAL">Parcial</option>
                <option value="INTEGRAL">Integral</option>
              </select>
              <label className="label">Carga diária (horas)</label>
              <input className="input field" type="number" min="0" step="0.5" placeholder="Ex.: 4 ou 7" value={form.carga_horaria_diaria || ""} onChange={(e) => setForm({ ...form, carga_horaria_diaria: e.target.value })} />
              <label className="label">Carga anual prevista (horas)</label>
              <input className="input field" type="number" min="0" step="0.5" value={form.carga_horaria_anual || ""} onChange={(e) => setForm({ ...form, carga_horaria_anual: e.target.value })} />
            </>
          )}
        </Modal>
      )}

      {modal === "disc" && (
        <Modal title="Nova Disciplina" color="var(--primary-orange)" onClose={() => setModal(null)}
          footer={<button className="btn btn-success" onClick={async () => { await request("/api/disciplinas", { method: "POST", body: jsonBody({ nome: form.nome }) }); setModal(null); onReload(); }}>Salvar</button>}>
          <input className="input" placeholder="Nome" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
        </Modal>
      )}

      {modal === "alocar" && (
        <Modal title="Vincular Professor" color="#198754" onClose={() => setModal(null)}
          footer={<button className="btn btn-success" onClick={async () => { await request("/api/alocacoes", { method: "POST", body: jsonBody(payloadCarga(form)) }); setModal(null); onReload(); }}>Salvar</button>}>
          <CamposCargaAlocacao
            form={form}
            setForm={setForm}
            professores={data.professores}
            turmas={data.turmas}
            disciplinas={data.disciplinas}
            infantil={data.turmas.find((t) => String(t.id) === String(form.turma_id))?.etapaEnsino === "infantil"}
          />
        </Modal>
      )}

      {modal === "carga" && (
        <Modal title="Carga e grade semanal" color="#198754" onClose={() => setModal(null)}
          footer={<button className="btn btn-success" onClick={async () => {
            await request(`/api/alocacoes/${form.alocacaoId}`, { method: "PUT", body: jsonBody(payloadCarga(form)) });
            setModal(null);
            onReload();
          }}>Salvar</button>}>
          <CamposCargaAlocacao form={form} setForm={setForm} />
        </Modal>
      )}

      {modal === "jornada" && (
        <Modal title="Jornada da Educação Infantil" onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={async () => {
            await request(`/api/turmas/${form.id}`, { method: "PUT", body: jsonBody({
              tipo_jornada: form.tipo_jornada,
              carga_horaria_diaria: form.carga_horaria_diaria,
              carga_horaria_anual: form.carga_horaria_anual,
            }) });
            setModal(null);
            onReload();
          }}>Salvar</button>}>
          <label className="label">Jornada</label>
          <select className="input field" value={form.tipo_jornada || ""} onChange={(e) => setForm({ ...form, tipo_jornada: e.target.value })}>
            <option value="PARCIAL">Parcial</option>
            <option value="INTEGRAL">Integral</option>
          </select>
          <label className="label">Carga diária (horas)</label>
          <input className="input field" type="number" min="0" step="0.5" value={form.carga_horaria_diaria || ""} onChange={(e) => setForm({ ...form, carga_horaria_diaria: e.target.value })} />
          <label className="label">Carga anual prevista (horas)</label>
          <input className="input field" type="number" min="0" step="0.5" value={form.carga_horaria_anual || ""} onChange={(e) => setForm({ ...form, carga_horaria_anual: e.target.value })} />
        </Modal>
      )}
    </>
  );
}

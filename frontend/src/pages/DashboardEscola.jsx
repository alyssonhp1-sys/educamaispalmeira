import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import { request, jsonBody } from "../api.js";
import { rotuloEtapa, rotuloSituacaoAluno } from "../ui.js";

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

function CamposFicha({ form, setForm }) {
  function set(k, v) {
    setForm({ ...form, [k]: v });
  }
  return (
    <div className="grid grid-2">
      <div><label className="label">Nome</label><input className="input field" value={form.nome || ""} onChange={(e) => set("nome", e.target.value)} /></div>
      <div><label className="label">CPF</label><input className="input field" value={form.cpf || ""} onChange={(e) => set("cpf", e.target.value)} /></div>
      <div><label className="label">Nascimento</label><input className="input field" type="date" value={form.data_nascimento || ""} onChange={(e) => set("data_nascimento", e.target.value)} /></div>
      <div><label className="label">Local de nascimento</label><input className="input field" value={form.local_nascimento || ""} onChange={(e) => set("local_nascimento", e.target.value)} /></div>
      <div><label className="label">Endereço</label><input className="input field" value={form.endereco || ""} onChange={(e) => set("endereco", e.target.value)} /></div>
      <div><label className="label">Telefone</label><input className="input field" value={form.telefone || ""} onChange={(e) => set("telefone", e.target.value)} /></div>
      <div><label className="label">Nome da mãe / responsável</label><input className="input field" value={form.nome_mae || ""} onChange={(e) => set("nome_mae", e.target.value)} /></div>
      <div><label className="label">Profissão da mãe</label><input className="input field" value={form.prof_mae || ""} onChange={(e) => set("prof_mae", e.target.value)} /></div>
      <div><label className="label">Nome do pai / responsável</label><input className="input field" value={form.nome_pai || ""} onChange={(e) => set("nome_pai", e.target.value)} /></div>
      <div><label className="label">Profissão do pai</label><input className="input field" value={form.prof_pai || ""} onChange={(e) => set("prof_pai", e.target.value)} /></div>
      <div><label className="label">Alergia</label><input className="input field" value={form.tem_alergia || ""} onChange={(e) => set("tem_alergia", e.target.value)} /></div>
      <div><label className="label">Deficiência</label><input className="input field" value={form.tem_deficiencia || ""} onChange={(e) => set("tem_deficiencia", e.target.value)} /></div>
      <div><label className="label">Rota de transporte</label><input className="input field" value={form.rota_transporte || ""} onChange={(e) => set("rota_transporte", e.target.value)} /></div>
      <div><label className="label">NIS / Bolsa</label><input className="input field" value={form.nis_bolsa || ""} onChange={(e) => set("nis_bolsa", e.target.value)} /></div>
    </div>
  );
}

export default function DashboardEscola({ data, onReload }) {
  const nav = useNavigate();
  const [tab, setTab] = useState("turmas");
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
      <div className="hero escola">
        <div>
          <p className="kicker">Gestão escolar · Educa+ Palmeira</p>
          <h2 style={{ margin: "0.2rem 0" }}>{data.escola.nome}</h2>
          <span className="badge">INEP: {data.escola.inep}</span>
        </div>
        <div className="flex">
          <button className="btn btn-primary" onClick={() => { setErro(""); setForm(fichaDe({ turma_id: data.turmas[0]?.id })); setModal("matricula"); }}>
            <i className="fas fa-user-plus" /> Matricular Aluno
          </button>
          <button className="btn btn-outline" onClick={() => { setForm({ ano_letivo: new Date().getFullYear(), etapa: data.escola.ofertaFundamental ? "fundamental" : "infantil" }); setModal("turma"); }}>
            <i className="fas fa-plus" /> Nova Turma
          </button>
        </div>
      </div>

      <div className="grid-stats mb">
        <div className="stat"><h2>{ind.totalAlunos ?? (data.alunos || []).length}</h2><p>Alunos</p></div>
        <div className="stat"><h2>{ind.alunosAtivos ?? 0}</h2><p>Ativos</p></div>
        <div className="stat"><h2>{ind.alunosInativos ?? 0}</h2><p>Inativos</p></div>
        <div className="stat"><h2>{ind.alunosSemTurma ?? aguardando.length}</h2><p>Sem turma</p></div>
        <div className="stat"><h2>{ind.totalProfessores ?? data.professores.length}</h2><p>Professores</p></div>
        <div className="stat"><h2>{ind.turmasAtivas ?? data.turmas.length}</h2><p>Turmas</p></div>
      </div>

      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && !modal && <div className="alert alert-danger">{erro}</div>}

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
                  <h4 style={{ margin: 0 }}>{t.nome} <span className="badge badge-light">{rotuloEtapa(t.etapaEnsino)}</span></h4>
                  <button className="btn btn-sm btn-outline-danger" onClick={() => excluir("turma", t.id)}><i className="fas fa-trash-alt" /></button>
                </div>
                <p className="muted">
                  {t.anoLetivo} • {t.qtdAlunos} alunos
                  {t.capacidade ? ` • capacidade ${t.capacidade}` : ""}
                </p>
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
        <>
          {!!aguardando.length && (
            <div className="card mb">
              <div className="card-header">Aguardando enturmação</div>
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
          )}
          <div className="card">
            <div className="card-body">
              <div className="toolbar mb">
                <input className="input" placeholder="Buscar por nome ou CPF" value={filtroTexto} onChange={(e) => setFiltroTexto(e.target.value)} style={{ maxWidth: 280 }} />
                <div className="tabs" style={{ margin: 0 }}>
                  {[["todos", "Todos"], ["ativos", "Ativos"], ["inativos", "Inativos"], ["semturma", "Sem turma"]].map(([k, l]) => (
                    <button key={k} className={`tab ${filtro === k ? "active" : ""}`} onClick={() => setFiltro(k)}>{l}</button>
                  ))}
                </div>
              </div>
              <table>
                <thead><tr><th>Nome</th><th>CPF</th><th>Turma</th><th>Situação</th><th></th></tr></thead>
                <tbody>
                  {listaAlunos.map((a) => (
                    <tr key={a.id}>
                      <td>{a.nome}</td>
                      <td>{a.cpf}</td>
                      <td>{a.turmaNome || "Sem turma"}</td>
                      <td>{rotuloSituacaoAluno(a.situacao)}</td>
                      <td className="row-actions">
                        {a.turmaId && <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/boletim/${a.id}`, "_blank")}>Boletim</button>}
                        {a.turmaId && <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/declaracao/cursando/${a.id}`, "_blank")}>Declaração</button>}
                        <button className="btn btn-sm btn-outline" onClick={() => { setErro(""); setForm(fichaDe(a)); setModal("editar"); }}>Editar</button>
                        {alunoAtivo(a) && !a.turmaId && (
                          <button className="btn btn-sm btn-primary" onClick={() => { setErro(""); setForm({ id: a.id, nome: a.nome, turma_id: data.turmas[0]?.id }); setModal("enturmar"); }}>Enturmar</button>
                        )}
                        {a.situacao !== "inativo" && (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => inativar(a.id)}>Inativar</button>
                        )}
                      </td>
                    </tr>
                  ))}
                  {!listaAlunos.length && <tr><td colSpan="5" className="muted" style={{ textAlign: "center" }}>Nenhum aluno neste filtro.</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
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
            <h4 style={{ marginTop: 0 }}>Relatório de turma por disciplina</h4>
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
          footer={<button className="btn btn-primary" onClick={matricular}>Salvar matrícula</button>}>
          {erro && <div className="alert alert-danger">{erro}</div>}
          <CamposFicha form={form} setForm={setForm} />
          <label className="label">Turma (opcional — pode enturmar depois)</label>
          <select className="input field" value={form.turma_id || ""} onChange={(e) => setForm({ ...form, turma_id: e.target.value })}>
            <option value="">Aguardando enturmação</option>
            {data.turmas.map((t) => <option key={t.id} value={t.id}>{t.nome}</option>)}
          </select>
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

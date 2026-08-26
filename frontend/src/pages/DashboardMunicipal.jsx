import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import Kpi from "../components/Kpi.jsx";
import { request, jsonBody } from "../api.js";
import { GraficoCarga, rotuloPctAteHoje } from "../components/DiarioAula.jsx";
import CalendarioLetivo from "../components/CalendarioLetivo.jsx";
import { CamposCargaAlocacao, camposCargaDe, payloadCarga } from "../components/CargaAlocacao.jsx";
import { MEDIA_MINIMA_PADRAO } from "../notas.js";
import { rotuloEtapa } from "../ui.js";

export default function DashboardMunicipal({ data, onReload }) {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const secao = params.get("secao") || "rede";
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const mediaAtual = data.configuracaoAcademica?.mediaMinima ?? MEDIA_MINIMA_PADRAO;
  const ind = data.indicadores || {};
  const [mediaMinima, setMediaMinima] = useState(mediaAtual);
  const [senhaConfirmacao, setSenhaConfirmacao] = useState("");
  const [cfgMsg, setCfgMsg] = useState("");
  const [cfgErro, setCfgErro] = useState("");
  const [salvandoCfg, setSalvandoCfg] = useState(false);
  const [matriz, setMatriz] = useState(null);
  const [filtroEtapa, setFiltroEtapa] = useState("fundamental");
  const [filtroAno, setFiltroAno] = useState("");

  useEffect(() => {
    setMediaMinima(mediaAtual);
  }, [mediaAtual]);

  useEffect(() => {
    if (secao !== "matriz") return;
    const q = new URLSearchParams();
    if (filtroEtapa) q.set("etapa", filtroEtapa);
    if (filtroAno) q.set("ano_letivo", filtroAno);
    request(`/api/matriz-cargas?${q.toString()}`)
      .then(setMatriz)
      .catch(() => setMatriz({ itens: [] }));
  }, [secao, filtroEtapa, filtroAno]);

  async function salvarEscola() {
    await request("/api/escolas", {
      method: "POST",
      body: jsonBody({
        nome: form.nome,
        inep: form.inep,
        oferta_infantil: !!form.ofertaInfantil,
        oferta_fundamental: !!form.ofertaFundamental,
      }),
    });
    setModal(null);
    onReload();
  }

  async function salvarConfig() {
    await request(`/api/escolas/${form.id}`, {
      method: "PUT",
      body: jsonBody({
        oferta_infantil: !!form.ofertaInfantil,
        oferta_fundamental: !!form.ofertaFundamental,
      }),
    });
    setModal(null);
    onReload();
  }

  async function salvarConfigAcademica() {
    setCfgMsg("");
    setCfgErro("");
    setSalvandoCfg(true);
    try {
      const r = await request("/api/configuracao-academica", {
        method: "PUT",
        body: jsonBody({
          mediaMinima: Number(String(mediaMinima).replace(",", ".")),
          senhaConfirmacao,
        }),
      });
      setCfgMsg(r.mensagem || "Configuração acadêmica atualizada.");
      setSenhaConfirmacao("");
      await onReload();
    } catch (e) {
      setCfgErro(e.message || "Não foi possível salvar a configuração.");
    } finally {
      setSalvandoCfg(false);
    }
  }

  async function excluir(tipo, id) {
    if (!window.confirm("Excluir item?")) return;
    await request(`/api/excluir/${tipo}/${id}`, { method: "DELETE" });
    onReload();
  }

  async function salvarCargaMatriz() {
    await request(`/api/alocacoes/${form.alocacaoId}`, {
      method: "PUT",
      body: jsonBody(payloadCarga(form)),
    });
    setModal(null);
    const q = new URLSearchParams();
    if (filtroEtapa) q.set("etapa", filtroEtapa);
    if (filtroAno) q.set("ano_letivo", filtroAno);
    setMatriz(await request(`/api/matriz-cargas?${q.toString()}`));
  }

  if (secao === "calendario") {
    return <CalendarioLetivo somenteLeitura={false} />;
  }

  if (secao === "matriz") {
    return (
      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Matriz / cargas horárias</h2>
            <p className="section-sub">Edição da carga na alocação professor + turma + disciplina. Não duplica a matriz curricular.</p>
          </div>
        </div>
        <div className="toolbar mb">
          <select className="input" value={filtroEtapa} onChange={(e) => setFiltroEtapa(e.target.value)} style={{ maxWidth: 220 }}>
            <option value="fundamental">Ensino Fundamental</option>
            <option value="infantil">Educação Infantil</option>
          </select>
          <input className="input" type="number" placeholder="Ano/série (ano letivo)" value={filtroAno} onChange={(e) => setFiltroAno(e.target.value)} style={{ maxWidth: 180 }} />
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Escola</th>
                  <th>Turma</th>
                  <th>Etapa</th>
                  <th>Disciplina</th>
                  <th>Professor</th>
                  <th>Carga anual</th>
                  <th>Aulas/semana</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(matriz?.itens || []).map((i) => (
                  <tr key={i.alocacaoId}>
                    <td>{i.escolaNome}</td>
                    <td>{i.turmaNome}</td>
                    <td>{rotuloEtapa(i.etapaEnsino)}</td>
                    <td>{i.disciplinaNome || "—"}</td>
                    <td>{i.professorNome}</td>
                    <td>{i.cargaHorariaNaoConfigurada ? "Não configurada" : (i.cargaHorariaPrevista ?? "—")}</td>
                    <td>{i.aulasSemanais ?? "—"}</td>
                    <td>
                      {i.etapaEnsino !== "infantil" && (
                        <button className="btn btn-sm btn-outline" onClick={() => { setForm({ ...camposCargaDe(i), alocacaoId: i.alocacaoId }); setModal("carga"); }}>Editar</button>
                      )}
                    </td>
                  </tr>
                ))}
                {!(matriz?.itens || []).length && (
                  <tr>
                    <td colSpan="8">
                      <div className="empty-state">
                        {filtroEtapa === "infantil"
                          ? "A carga da Educação Infantil é configurada na turma (jornada e carga diária/anual), não por disciplina."
                          : "Nenhuma alocação neste filtro."}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        {modal === "carga" && (
          <Modal title="Carga e grade semanal" onClose={() => setModal(null)}
            footer={<button className="btn btn-primary" onClick={salvarCargaMatriz}>Salvar</button>}>
            <CamposCargaAlocacao form={form} setForm={setForm} />
          </Modal>
        )}
      </section>
    );
  }

  return (
    <>
      <div className="page-head">
        <div>
          <p className="kicker">Secretaria Municipal de Educação</p>
          <h1 className="page-title">Visão da rede</h1>
          <p className="page-meta">Palmeira do Piauí — escolas, matrículas e critério de aprovação</p>
        </div>
      </div>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Indicadores da rede</h2>
        </div>
        <div className="grid-stats">
          <Kpi icon="fa-school" value={ind.totalEscolas ?? data.escolas.length} label="Escolas" />
          <Kpi icon="fa-user-check" value={ind.alunosAtivos ?? data.totalAlunos ?? 0} label="Alunos ativos" />
          <Kpi icon="fa-chalkboard" value={ind.turmasAtivas ?? 0} label="Turmas ativas" />
          <Kpi icon="fa-chalkboard-teacher" value={ind.totalProfessores ?? data.professores.length} label="Professores" onClick={() => setModal("profs")} />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Escolas</h2>
            <p className="section-sub">Unidades da rede municipal</p>
          </div>
          <button className="btn btn-primary" onClick={() => { setForm({ ofertaInfantil: true, ofertaFundamental: true }); setModal("escola"); }}>
            Cadastrar escola
          </button>
        </div>
        <div className="meta-links mb">
          <button type="button" className="text-link" onClick={() => setModal("gestores")}>{data.gestores.length} dirigentes escolares</button>
          <button type="button" className="text-link" onClick={() => setModal("coords")}>{data.coordenadores.length} coordenadores</button>
          <button type="button" className="text-link" onClick={() => setModal("profs")}>{(ind.totalProfessores ?? data.professores.length)} professores</button>
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>INEP</th><th>Escola</th><th></th></tr></thead>
              <tbody>
                {data.escolas.map((e) => (
                  <tr key={e.id}>
                    <td><span className="badge badge-light">{e.inep}</span></td>
                    <td><strong>{e.nome}</strong></td>
                    <td>
                      <div className="row-actions">
                        <button className="btn btn-sm btn-outline" onClick={() => nav(`/monitorar/${e.id}`)}>Monitorar</button>
                        <button className="btn btn-sm btn-ghost" title="Configurar etapas" onClick={() => { setForm(e); setModal("config"); }}><i className="fas fa-cog" /></button>
                        <button className="btn btn-sm btn-ghost" title="Gerar diretor" onClick={async () => { const r = await request(`/api/escolas/${e.id}/diretor`, { method: "POST" }); alert(r.mensagem); onReload(); }}><i className="fas fa-user-shield" /></button>
                        <button className="btn btn-sm btn-ghost" title="Adicionar coordenador" onClick={() => { setForm({ escolaId: e.id }); setModal("coord"); }}><i className="fas fa-user-tie" /></button>
                        <button className="btn btn-sm btn-ghost" title="Adicionar professor" onClick={() => { setForm({ escolaId: e.id }); setModal("prof"); }}><i className="fas fa-chalkboard-teacher" /></button>
                        <button className="btn btn-sm btn-ghost" title="Excluir" onClick={() => excluir("escola", e.id)}><i className="fas fa-trash" /></button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!data.escolas.length && <tr><td colSpan="3"><div className="empty-state">Nenhuma escola cadastrada na rede.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Acompanhamento pedagógico da rede</h2>
            <p className="section-sub">Cumprimento até hoje (aulas validadas sobre aulas previstas até a data), por escola</p>
          </div>
        </div>
        {(data.acompanhamentoPedagogico?.limitacaoCalendario) && (
          <div className="alert alert-info mb">
            {data.acompanhamentoPedagogico.observacaoCalendario}
          </div>
        )}
        <div className="card mb">
          <div className="card-body">
            <GraficoCarga
              itens={data.acompanhamentoPedagogico?.escolas}
              rotulo={(i) => i.escolaNome}
            />
          </div>
        </div>
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Escola</th>
                  <th>Carga anual</th>
                  <th>Previstas até hoje</th>
                  <th>Validadas</th>
                  <th>Invalidadas</th>
                  <th>% até hoje</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {(data.acompanhamentoPedagogico?.escolas || []).map((e) => (
                  <tr key={e.escolaId}>
                    <td><strong>{e.escolaNome}</strong></td>
                    <td>{e.cargaPrevista ?? "—"}</td>
                    <td>{e.aulasPrevistasAteHoje ?? "—"}</td>
                    <td>{e.aulasValidadas}</td>
                    <td>{e.aulasInvalidadas}</td>
                    <td>{rotuloPctAteHoje(e)}</td>
                    <td className="row-actions">
                      <button className="btn btn-sm btn-outline" onClick={() => nav(`/monitorar/${e.escolaId}`)}>Ver escola</button>
                    </td>
                  </tr>
                ))}
                {!(data.acompanhamentoPedagogico?.escolas || []).length && (
                  <tr><td colSpan="7"><div className="empty-state">Nenhuma escola na rede.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">Indicadores pedagógicos</h2>
        </div>
        <div className="grid-stats">
          <Kpi icon="fa-exclamation-circle" value={ind.alunosEmRisco ?? 0} label="Alunos em risco" tone={(ind.alunosEmRisco ?? 0) > 0 ? "warn" : undefined} />
          <Kpi icon="fa-user-clock" value={ind.alunosSemTurma ?? 0} label="Sem turma" tone={(ind.alunosSemTurma ?? 0) > 0 ? "accent" : undefined} />
          <Kpi icon="fa-clipboard-list" value={ind.planejamentosPendentes ?? 0} label="Planos em análise" />
          <Kpi icon="fa-balance-scale" value={(ind.mediaMinima ?? mediaAtual).toString().replace(".", ",")} label="Média mínima" />
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <div>
            <h2 className="section-title">Configurações</h2>
            <p className="section-sub">Critério de aprovação vigente na rede</p>
          </div>
        </div>
        <div className="card">
          <div className="card-body">
            {cfgMsg && <div className="alert alert-success">{cfgMsg}</div>}
            {cfgErro && <div className="alert alert-danger">{cfgErro}</div>}
            <div className="grid grid-2">
              <div>
                <label className="label">Média mínima para aprovação</label>
                <input
                  className="input field"
                  type="number"
                  min="0"
                  max="10"
                  step="0.1"
                  value={mediaMinima}
                  onChange={(e) => setMediaMinima(e.target.value)}
                />
              </div>
              <div>
                <label className="label">Confirme sua senha</label>
                <input
                  className="input field"
                  type="password"
                  autoComplete="current-password"
                  value={senhaConfirmacao}
                  onChange={(e) => setSenhaConfirmacao(e.target.value)}
                  placeholder="Necessária para salvar"
                />
              </div>
            </div>
            <div className="flex-end">
              <button className="btn btn-outline" disabled={salvandoCfg} onClick={salvarConfigAcademica}>
                {salvandoCfg ? "Salvando..." : "Salvar configuração"}
              </button>
            </div>
          </div>
        </div>
      </section>

      {modal === "escola" && (
        <Modal title="Nova Escola" color="#198754" onClose={() => setModal(null)}
          footer={<button className="btn btn-success" onClick={salvarEscola}>Salvar</button>}>
          <input className="input field" placeholder="Nome" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          <input className="input field" placeholder="INEP" value={form.inep || ""} onChange={(e) => setForm({ ...form, inep: e.target.value })} />
          <label className="label">Etapas ofertadas</label>
          <label className="check"><input type="checkbox" checked={!!form.ofertaInfantil} onChange={(e) => setForm({ ...form, ofertaInfantil: e.target.checked })} /> Educação Infantil</label>
          <label className="check"><input type="checkbox" checked={!!form.ofertaFundamental} onChange={(e) => setForm({ ...form, ofertaFundamental: e.target.checked })} /> Ensino Fundamental</label>
        </Modal>
      )}

      {modal === "config" && (
        <Modal title="Configurar Escola" onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={salvarConfig}>Atualizar</button>}>
          <h4>{form.nome}</h4>
          <label className="check"><input type="checkbox" checked={!!form.ofertaInfantil} onChange={(e) => setForm({ ...form, ofertaInfantil: e.target.checked })} /> Oferta Educação Infantil</label>
          <label className="check"><input type="checkbox" checked={!!form.ofertaFundamental} onChange={(e) => setForm({ ...form, ofertaFundamental: e.target.checked })} /> Oferta Ensino Fundamental</label>
        </Modal>
      )}

      {modal === "coord" && (
        <Modal title="Add Coordenador" color="#0dcaf0" onClose={() => setModal(null)}
          footer={<button className="btn btn-primary" onClick={async () => { await request(`/api/escolas/${form.escolaId}/coordenadores`, { method: "POST", body: jsonBody({ login: form.login, nome: form.nome }) }); setModal(null); onReload(); }}>Salvar</button>}>
          <input className="input field" placeholder="Nome" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          <input className="input field" placeholder="CPF / Login" value={form.login || ""} onChange={(e) => setForm({ ...form, login: e.target.value })} />
        </Modal>
      )}

      {modal === "prof" && (
        <Modal title="Add Professor" color="#198754" onClose={() => setModal(null)}
          footer={<button className="btn btn-success" onClick={async () => { await request("/api/professores", { method: "POST", body: jsonBody({ nome: form.nome, cpf: form.cpf, escola_id: form.escolaId }) }); setModal(null); onReload(); }}>Salvar</button>}>
          <input className="input field" placeholder="Nome" value={form.nome || ""} onChange={(e) => setForm({ ...form, nome: e.target.value })} />
          <input className="input field" placeholder="CPF" value={form.cpf || ""} onChange={(e) => setForm({ ...form, cpf: e.target.value })} />
        </Modal>
      )}

      {modal === "profs" && (
        <Modal title="Professores" color="#198754" large onClose={() => setModal(null)}>
          <table>
            <thead><tr><th>Nome</th><th>CPF</th><th>Escola</th><th></th></tr></thead>
            <tbody>
              {data.professores.map((p) => (
                <tr key={p.id}>
                  <td>{p.nome}</td><td>{p.cpf}</td><td>{p.escolaNome}</td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => excluir("professor", p.id)}><i className="fas fa-trash" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}

      {modal === "gestores" && (
        <Modal title="Diretores" color="#f0ad4e" large onClose={() => setModal(null)}>
          <table>
            <thead><tr><th>Login</th><th>Escola</th><th></th></tr></thead>
            <tbody>
              {data.gestores.map((g) => (
                <tr key={g.id}>
                  <td>{g.login}</td><td>{g.escolaNome}</td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => excluir("usuario", g.id)}><i className="fas fa-trash" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}

      {modal === "coords" && (
        <Modal title="Coordenadores" color="#0dcaf0" large onClose={() => setModal(null)}>
          <table>
            <thead><tr><th>Nome</th><th>Login</th><th>Escola</th><th></th></tr></thead>
            <tbody>
              {data.coordenadores.map((c) => (
                <tr key={c.id}>
                  <td>{c.nome}</td><td>{c.login}</td><td>{c.escolaNome}</td>
                  <td><button className="btn btn-sm btn-danger" onClick={() => excluir("usuario", c.id)}><i className="fas fa-trash" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </Modal>
      )}
    </>
  );
}

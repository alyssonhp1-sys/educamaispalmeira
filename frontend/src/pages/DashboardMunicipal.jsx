import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Modal from "../components/Modal.jsx";
import { request, jsonBody } from "../api.js";
import { MEDIA_MINIMA_PADRAO } from "../notas.js";

export default function DashboardMunicipal({ data, onReload }) {
  const nav = useNavigate();
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState({});
  const mediaAtual = data.configuracaoAcademica?.mediaMinima ?? MEDIA_MINIMA_PADRAO;
  const ind = data.indicadores || {};
  const [mediaMinima, setMediaMinima] = useState(mediaAtual);
  const [senhaConfirmacao, setSenhaConfirmacao] = useState("");
  const [cfgMsg, setCfgMsg] = useState("");
  const [cfgErro, setCfgErro] = useState("");
  const [salvandoCfg, setSalvandoCfg] = useState(false);

  useEffect(() => {
    setMediaMinima(mediaAtual);
  }, [mediaAtual]);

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

  return (
    <>
      <div className="toolbar mb">
        <div>
          <p className="kicker">Secretaria Municipal de Educação · Palmeira do Piauí</p>
          <h1 className="page-title">Painel da rede municipal</h1>
          <p className="muted">Educa+ Palmeira — visão consolidada das escolas, matrículas e critério de aprovação.</p>
        </div>
        <button className="btn btn-success" onClick={() => { setForm({ ofertaInfantil: true, ofertaFundamental: true }); setModal("escola"); }}>
          <i className="fas fa-plus-circle" /> Cadastrar Escola
        </button>
      </div>

      <div className="grid-stats mb">
        <div className="stat"><h2>{ind.totalEscolas ?? data.escolas.length}</h2><p>Escolas</p></div>
        <div className="stat"><h2>{ind.totalAlunos ?? data.totalAlunos ?? 0}</h2><p>Alunos</p></div>
        <div className="stat click" onClick={() => setModal("profs")}><h2>{ind.totalProfessores ?? data.professores.length}</h2><p>Professores</p></div>
        <div className="stat"><h2>{ind.turmasAtivas ?? 0}</h2><p>Turmas ativas</p></div>
        <div className="stat click" onClick={() => setModal("gestores")}><h2>{data.gestores.length}</h2><p>Dirigentes escolares</p></div>
        <div className="stat click" onClick={() => setModal("coords")}><h2>{data.coordenadores.length}</h2><p>Coordenadores</p></div>
        <div className="stat"><h2>{ind.alunosEmRisco ?? 0}</h2><p>Alunos em risco</p></div>
        <div className="stat"><h2>{(ind.mediaMinima ?? mediaAtual).toString().replace(".", ",")}</h2><p>Média mínima</p></div>
      </div>

      <div className="card mb">
        <div className="card-header"><i className="fas fa-graduation-cap" /> Configurações Acadêmicas</div>
        <div className="card-body">
          <p className="muted">Critério de aprovação vigente na rede municipal. Alunos ativos: {ind.alunosAtivos ?? "—"}. Sem turma: {ind.alunosSemTurma ?? "—"}. Planos em análise: {ind.planejamentosPendentes ?? "—"}.</p>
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
            <button className="btn btn-primary" disabled={salvandoCfg} onClick={salvarConfigAcademica}>
              {salvandoCfg ? "Salvando..." : "Salvar configuração"}
            </button>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header"><i className="fas fa-list" /> Escolas da rede de Palmeira do Piauí</div>
        <table>
          <thead><tr><th>INEP</th><th>Escola</th><th></th></tr></thead>
          <tbody>
            {data.escolas.map((e) => (
              <tr key={e.id}>
                <td><span className="badge">{e.inep}</span></td>
                <td><strong>{e.nome}</strong></td>
                <td>
                  <div className="row-actions">
                    <button className="btn btn-sm btn-light" title="Configurar" onClick={() => { setForm(e); setModal("config"); }}><i className="fas fa-cog" /></button>
                    <button className="btn btn-sm btn-primary" onClick={() => nav(`/monitorar/${e.id}`)}><i className="fas fa-eye" /></button>
                    <button className="btn btn-sm btn-outline" onClick={async () => { const r = await request(`/api/escolas/${e.id}/diretor`, { method: "POST" }); alert(r.mensagem); onReload(); }}><i className="fas fa-user-shield" /></button>
                    <button className="btn btn-sm btn-outline" onClick={() => { setForm({ escolaId: e.id }); setModal("coord"); }}><i className="fas fa-user-tie" /></button>
                    <button className="btn btn-sm btn-success" onClick={() => { setForm({ escolaId: e.id }); setModal("prof"); }}><i className="fas fa-chalkboard-teacher" /></button>
                    <button className="btn btn-sm btn-danger" onClick={() => excluir("escola", e.id)}><i className="fas fa-trash" /></button>
                  </div>
                </td>
              </tr>
            ))}
            {!data.escolas.length && <tr><td colSpan="3" className="muted" style={{ textAlign: "center" }}>Nenhuma escola cadastrada na rede.</td></tr>}
          </tbody>
        </table>
      </div>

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

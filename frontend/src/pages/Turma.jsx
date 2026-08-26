import { useEffect, useState } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { request, jsonBody } from "../api.js";
import { calcAnual, calcBimestre, calcSemestre, MEDIA_MINIMA_PADRAO, parseNota } from "../notas.js";
import { rotuloEtapa } from "../ui.js";

const EIXOS = [
  "Eu, o outro e o nós",
  "Corpo, gestos e movimentos",
  "Traços, sons, cores e formas",
  "Escuta, fala, pensamento e imaginação",
  "Espaços, tempos, quantidades, relações e transformações",
];

function emptyRow() {
  return { notas: {}, faltas: {}, transferido: false };
}

function hojeISO() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

function ChamadaPanel({ painel, discId }) {
  const { turma, podeChamada } = painel;
  const infantil = turma.etapaEnsino === "infantil";
  const discOk = infantil || !!discId;
  const discPath = infantil ? 0 : discId;
  const [data, setData] = useState(hojeISO);
  const [bimestre, setBimestre] = useState("1");
  const [alunos, setAlunos] = useState([]);
  const [salva, setSalva] = useState(false);
  const [presentes, setPresentes] = useState(0);
  const [faltosos, setFaltosos] = useState(0);
  const [discNome, setDiscNome] = useState("");
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");

  function aplicar(payload) {
    const lista = payload.alunos || [];
    setAlunos(lista);
    setSalva(!!payload.salva);
    setPresentes(payload.presentes ?? lista.filter((a) => a.situacao !== "FALTA").length);
    setFaltosos(payload.faltosos ?? lista.filter((a) => a.situacao === "FALTA").length);
    setDiscNome(payload.disciplinaNome || "");
  }

  async function carregar(dataAula, bim) {
    if (!discOk) return;
    setMsg("");
    setErro("");
    try {
      const payload = await request(`/api/turmas/${turma.id}/disciplinas/${discPath}/chamada?data=${dataAula}&bimestre=${bim}`);
      aplicar(payload);
    } catch (e) {
      setErro(e.message || "Não foi possível abrir a chamada.");
      setAlunos([]);
      setSalva(false);
    }
  }

  useEffect(() => {
    if (discOk) carregar(data, bimestre);
    else {
      setAlunos([]);
      setSalva(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [discPath, data, bimestre, turma.id]);

  function setSit(id, situacao) {
    const next = alunos.map((a) => (a.id === id ? { ...a, situacao } : a));
    setAlunos(next);
    setPresentes(next.filter((a) => a.situacao === "PRESENTE").length);
    setFaltosos(next.filter((a) => a.situacao === "FALTA").length);
  }

  function marcarTodosPresentes() {
    const next = alunos.map((a) => ({ ...a, situacao: "PRESENTE" }));
    setAlunos(next);
    setPresentes(next.length);
    setFaltosos(0);
  }

  async function salvar() {
    if (!podeChamada) return setErro("Somente o professor alocado registra a chamada.");
    setErro("");
    try {
      const payload = await request(`/api/turmas/${turma.id}/disciplinas/${discPath}/chamada`, {
        method: "POST",
        body: jsonBody({
          data,
          bimestre: Number(bimestre),
          lancamentos: alunos.map((a) => ({ aluno_id: a.id, situacao: a.situacao })),
        }),
      });
      aplicar(payload);
      setMsg("Chamada salva. Você pode reabrir esta data e corrigir.");
    } catch (e) {
      setErro(e.message || "Não foi possível salvar a chamada.");
    }
  }

  return (
    <div className="card-body">
      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && <div className="alert alert-danger">{erro}</div>}
      {!discOk && <p className="muted">Selecione a disciplina para fazer a chamada.</p>}
      {discOk && (
        <>
          <div className="grid grid-3 mb">
            <div>
              <label className="label">Data da aula</label>
              <input className="input" type="date" value={data} onChange={(e) => setData(e.target.value)} />
            </div>
            <div>
              <label className="label">Bimestre</label>
              <select className="input" value={bimestre} onChange={(e) => setBimestre(e.target.value)}>
                <option value="1">1º bimestre</option>
                <option value="2">2º bimestre</option>
                <option value="3">3º bimestre</option>
                <option value="4">4º bimestre</option>
              </select>
            </div>
            {podeChamada && (
              <div style={{ display: "flex", alignItems: "end", gap: 8, flexWrap: "wrap" }}>
                <button type="button" className="btn btn-outline" onClick={marcarTodosPresentes}>Marcar todos presentes</button>
                <button type="button" className="btn btn-success" onClick={salvar} disabled={!alunos.length}><i className="fas fa-save" /> Salvar chamada</button>
              </div>
            )}
          </div>
          <div className="chamada-meta mb">
            <span><strong>Data:</strong> {data}</span>
            <span><strong>Turma:</strong> {turma.nome}</span>
            <span><strong>Disciplina:</strong> {discNome || (infantil ? "Educação Infantil" : "—")}</span>
            <span><strong>Presentes:</strong> {presentes}</span>
            <span><strong>Faltosos:</strong> {faltosos}</span>
            <span className={`badge ${salva ? "badge-ok" : "badge-warn"}`}>{salva ? "Chamada salva" : "Chamada não salva"}</span>
          </div>
          <p className="muted">Todos começam como presente. Marque apenas as faltas, ou use o botão acima.</p>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Aluno</th>
                  <th>Situação</th>
                </tr>
              </thead>
              <tbody>
                {alunos.map((a) => (
                  <tr key={a.id}>
                    <td><strong>{a.nome}</strong></td>
                    <td>
                      <div className="sit-toggle">
                        <button
                          type="button"
                          className={`btn btn-sm ${a.situacao === "PRESENTE" ? "btn-success" : "btn-outline"}`}
                          disabled={!podeChamada}
                          onClick={() => setSit(a.id, "PRESENTE")}
                        >
                          Presente
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${a.situacao === "FALTA" ? "btn-danger" : "btn-outline"}`}
                          disabled={!podeChamada}
                          onClick={() => setSit(a.id, "FALTA")}
                        >
                          Falta
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!alunos.length && (
                  <tr><td colSpan="2"><div className="empty-state">Nenhum aluno ativo nesta turma.</div></td></tr>
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}

function DocumentosTurma({ painel, discId }) {
  const { turma, docsAdministrativos, docsParecer, docsRendimento } = painel;
  const discNome = (painel.disciplinas || []).find((d) => String(d.id) === String(discId))?.nome;
  return (
    <div className="card-body">
      <p className="muted">Documentos oficiais em HTML para impressão.</p>
      {docsRendimento && (
        <div className="flex mb" style={{ flexWrap: "wrap" }}>
          <button
            className="btn btn-primary"
            disabled={!discId}
            onClick={() => window.open(`/relatorio/turma/${turma.id}/disciplina/${discId}`, "_blank")}
          >
            Ficha de rendimento da turma{discNome ? ` — ${discNome}` : ""}
          </button>
        </div>
      )}
      {docsRendimento && !discId && <p className="muted">Selecione a disciplina para emitir a ficha de rendimento.</p>}
      {(docsAdministrativos || docsParecer) && (
        <table>
          <thead><tr><th>Aluno</th><th></th></tr></thead>
          <tbody>
            {turma.alunos.map((a) => (
              <tr key={a.id}>
                <td>{a.nome}</td>
                <td className="row-actions">
                  {docsAdministrativos && (
                    <>
                      <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/boletim/${a.id}`, "_blank")}>Boletim</button>
                      <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/declaracao/cursando/${a.id}`, "_blank")}>Declaração</button>
                      <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/comprovante-matricula/${a.id}`, "_blank")}>Ficha de matrícula</button>
                    </>
                  )}
                  {docsParecer && (
                    <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/parecer/${a.id}`, "_blank")}>Parecer</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function RowStatus({ situacao }) {
  const cls = situacao === "APROVADO" ? "aprovado"
    : situacao === "REPROVADO" ? "reprovado"
    : situacao === "EM RECUPERAÇÃO" ? "recuperacao"
    : situacao === "TRANSFERIDO" ? "transferido"
    : "cursando";
  return <span className={`status-badge ${cls}`}>{situacao}</span>;
}

function GradeCell({ value, disabled, cls, onChange }) {
  return (
    <td className={cls || ""}>
      <input className="input-grade" value={value ?? ""} disabled={disabled} onChange={(e) => onChange(e.target.value)} />
    </td>
  );
}

function DiarioFundamental({ painel, aba, setAba, discInicial }) {
  const { podeEditar, isCoord, disciplinas, turma, mediaMinima, podeChamada } = painel;
  const corte = mediaMinima == null ? MEDIA_MINIMA_PADRAO : mediaMinima;
  const [discId, setDiscId] = useState(discInicial || "");
  const [rows, setRows] = useState({});
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    const wanted = discInicial || (disciplinas.length === 1 ? String(disciplinas[0].id) : "");
    if (wanted) {
      carregar(String(wanted));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function setAluno(id, patch) {
    setRows((prev) => ({ ...prev, [id]: { ...emptyRow(), ...(prev[id] || {}), ...patch } }));
  }

  async function carregar(id) {
    setDiscId(id);
    setMsg("");
    setErro("");
    const base = {};
    turma.alunos.forEach((a) => {
      base[a.id] = { ...emptyRow(), transferido: a.situacao === "transferido" };
    });
    if (!id) { setRows(base); return; }
    const dados = await request(`/api/monitoramento/turma/${turma.id}/disciplina/${id}`);
    dados.forEach((d) => {
      const notas = {};
      (d.notas || []).forEach((n) => { notas[n.bimestre] = n.valor; });
      const faltas = {};
      (d.faltas || []).forEach((f) => { faltas[f.bimestre] = f.quantidade; });
      base[d.id] = { notas, faltas, transferido: d.situacao === "transferido" };
    });
    setRows(base);
  }

  function resumo(row) {
    if (row.transferido) return { situacao: "TRANSFERIDO" };
    const n = (cod) => parseNota(row.notas[cod]);
    const b1 = calcBimestre(n(11), n(12), n(13), corte);
    const b2 = calcBimestre(n(21), n(22), n(23), corte);
    const b3 = calcBimestre(n(31), n(32), n(33), corte);
    const b4 = calcBimestre(n(41), n(42), n(43), corte);
    const s1 = calcSemestre(b1.mb, b2.mb, n(51), corte);
    const s2 = calcSemestre(b3.mb, b4.mb, n(52), corte);
    const an = calcAnual(s1.ms, s2.ms, n(99), corte);
    return { b1, b2, b3, b4, s1, s2, an };
  }

  function setNota(id, cod, raw) {
    if (String(raw).toUpperCase() === "T") {
      setAluno(id, { transferido: true });
      return;
    }
    const row = rows[id] || emptyRow();
    setAluno(id, { notas: { ...row.notas, [cod]: raw } });
  }

  async function salvarNotas() {
    if (!podeEditar) return setErro("Este diário está em modo leitura.");
    setErro("");
    const dados = [];
    turma.alunos.forEach((a) => {
      const row = rows[a.id] || emptyRow();
      if (row.transferido) {
        dados.push({ aluno_id: a.id, valor: "T", tipo: "status", bimestre: 0 });
        return;
      }
      Object.entries(row.notas).forEach(([cod, valor]) => {
        if (valor !== "" && valor != null) dados.push({ aluno_id: a.id, bimestre: Number(cod), valor, tipo: "nota" });
      });
    });
    try {
      await request(`/api/turmas/${turma.id}/disciplinas/${discId}/notas`, { method: "POST", body: jsonBody(dados) });
      setMsg("Notas salvas. As faltas desta disciplina foram preservadas.");
    } catch (e) {
      setErro(e.message || "Não foi possível salvar as notas.");
    }
  }

  async function salvarFaltas() {
    if (!podeEditar) return setErro("Este diário está em modo leitura.");
    setErro("");
    const dados = [];
    turma.alunos.forEach((a) => {
      const row = rows[a.id] || emptyRow();
      if (row.transferido) return;
      [1, 2, 3, 4].forEach((b) => {
        const bruto = row.faltas[b];
        const valor = bruto === "" || bruto == null ? 0 : bruto;
        dados.push({ aluno_id: a.id, bimestre: b, valor, tipo: "falta" });
      });
    });
    try {
      await request(`/api/turmas/${turma.id}/disciplinas/${discId}/notas`, { method: "POST", body: jsonBody(dados) });
      setMsg("Faltas bimestrais salvas. As notas desta disciplina foram preservadas.");
    } catch (e) {
      setErro(e.message || "Não foi possível salvar as faltas.");
    }
  }

  const discNome = disciplinas.find((d) => String(d.id) === String(discId))?.nome;
  const tabs = podeChamada
    ? [["notas", "Notas"], ["chamada", "Chamada"], ["documentos", "Documentos"]]
    : [["notas", "Notas"], ["frequencia", "Frequência"], ["documentos", "Documentos"]];

  return (
    <>
      <div className="card-body toolbar diario-toolbar">
        <select className="input" style={{ maxWidth: 320 }} value={discId} onChange={(e) => carregar(e.target.value)}>
          <option value="">Selecione a disciplina...</option>
          {disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
        </select>
        <div className="tabs" style={{ margin: 0 }}>
          {tabs.map(([k, l]) => (
            <button key={k} className={`tab ${aba === k ? "active" : ""}`} onClick={() => setAba(k)}>{l}</button>
          ))}
        </div>
      </div>
      {msg && <div className="alert alert-success" style={{ margin: "0 1.2rem 1rem" }}>{msg}</div>}
      {erro && <div className="alert alert-danger" style={{ margin: "0 1.2rem 1rem" }}>{erro}</div>}

      {aba === "frequencia" && (
        <div className="card-body">
          <div className="alert alert-info">
            Totais de faltas bimestrais legados. Quando houver chamada diária no bimestre, o total oficial do boletim usa a soma das faltas da chamada, sem apagar estes registros.
          </div>
          {!discId && <p className="muted">Selecione a disciplina para lançar ou consultar as faltas. Somente o professor alocado pode alterar.</p>}
          {!!discId && (
            <>
              <div className="toolbar mb">
                <p className="muted" style={{ margin: 0 }}>Disciplina: <strong>{discNome}</strong></p>
                {podeEditar && <button className="btn btn-success" onClick={salvarFaltas}><i className="fas fa-save" /> Salvar faltas</button>}
              </div>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Aluno</th>
                      <th>1º bim.</th>
                      <th>2º bim.</th>
                      <th>3º bim.</th>
                      <th>4º bim.</th>
                      <th>Total</th>
                    </tr>
                  </thead>
                  <tbody>
                    {turma.alunos.map((a) => {
                      const row = rows[a.id] || emptyRow();
                      const lock = !podeEditar || row.transferido;
                      const q = (b) => Number(row.faltas[b] || 0) || 0;
                      const total = q(1) + q(2) + q(3) + q(4);
                      return (
                        <tr key={a.id}>
                          <td>
                            <strong>{a.nome}</strong>
                            {row.transferido && <span className="badge" style={{ marginLeft: 8 }}>Transferido</span>}
                          </td>
                          {[1, 2, 3, 4].map((b) => (
                            <td key={b}>
                              <input
                                className="input input-faltas"
                                type="number"
                                min="0"
                                disabled={lock}
                                value={row.faltas[b] ?? ""}
                                onChange={(e) => setAluno(a.id, { faltas: { ...row.faltas, [b]: e.target.value } })}
                              />
                            </td>
                          ))}
                          <td><strong>{total}</strong></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      )}

      {aba === "chamada" && <ChamadaPanel painel={painel} discId={discId} />}

      {aba === "documentos" && (
        <DocumentosTurma painel={painel} discId={discId} />
      )}

      {aba === "notas" && (
        <>
          <div className="card-body toolbar" style={{ background: "#f8f9fa", paddingTop: 0 }}>
            {podeEditar && <button className="btn btn-success" onClick={salvarNotas} disabled={!discId}><i className="fas fa-save" /> Salvar notas</button>}
            {!discId && <span className="muted">Selecione a disciplina para lançar notas.</span>}
          </div>
          <div className="table-wrap">
            <table className="table-journal">
              <thead>
                <tr>
                  <th rowSpan="3" className="sticky-name">ALUNO</th>
                  <th colSpan="10">1º SEMESTRE</th>
                  <th colSpan="10">2º SEMESTRE</th>
                  <th colSpan="3">FINAL</th>
                </tr>
                <tr>
                  <th colSpan="4">1º BIM</th><th colSpan="4">2º BIM</th><th rowSpan="2" className="bg-rs">RS</th><th rowSpan="2" className="bg-ms">MS1</th>
                  <th colSpan="4">3º BIM</th><th colSpan="4">4º BIM</th><th rowSpan="2" className="bg-rs">RS</th><th rowSpan="2" className="bg-ms">MS2</th>
                  <th rowSpan="2">PF</th><th rowSpan="2" className="bg-final">MA</th><th rowSpan="2">SIT</th>
                </tr>
                <tr>
                  <th>N1</th><th>N2</th><th className="bg-rp">RP</th><th className="bg-mb">MB</th>
                  <th>N1</th><th>N2</th><th className="bg-rp">RP</th><th className="bg-mb">MB</th>
                  <th>N1</th><th>N2</th><th className="bg-rp">RP</th><th className="bg-mb">MB</th>
                  <th>N1</th><th>N2</th><th className="bg-rp">RP</th><th className="bg-mb">MB</th>
                </tr>
              </thead>
              <tbody>
                {turma.alunos.map((a) => {
                  const row = rows[a.id] || emptyRow();
                  const r = resumo(row);
                  const lock = !discId || !podeEditar || row.transferido;
                  const n = (cod) => row.notas[cod] ?? "";
                  return (
                    <tr key={a.id}>
                      <td className="sticky-name">
                        <strong>{a.nome}</strong>
                      </td>
                      <GradeCell value={n(11)} disabled={lock} onChange={(v) => setNota(a.id, 11, v)} />
                      <GradeCell value={n(12)} disabled={lock} onChange={(v) => setNota(a.id, 12, v)} />
                      <GradeCell value={n(13)} disabled={lock || !r.b1?.precisaRp} cls="bg-rp" onChange={(v) => setNota(a.id, 13, v)} />
                      <td className="bg-mb">{r.b1?.mb != null ? r.b1.mb.toFixed(1) : "-"}</td>
                      <GradeCell value={n(21)} disabled={lock} onChange={(v) => setNota(a.id, 21, v)} />
                      <GradeCell value={n(22)} disabled={lock} onChange={(v) => setNota(a.id, 22, v)} />
                      <GradeCell value={n(23)} disabled={lock || !r.b2?.precisaRp} cls="bg-rp" onChange={(v) => setNota(a.id, 23, v)} />
                      <td className="bg-mb">{r.b2?.mb != null ? r.b2.mb.toFixed(1) : "-"}</td>
                      <GradeCell value={n(51)} disabled={lock || !r.s1?.precisaRs} cls="bg-rs" onChange={(v) => setNota(a.id, 51, v)} />
                      <td className="bg-ms">{r.s1?.ms != null ? r.s1.ms.toFixed(1) : "-"}</td>
                      <GradeCell value={n(31)} disabled={lock} onChange={(v) => setNota(a.id, 31, v)} />
                      <GradeCell value={n(32)} disabled={lock} onChange={(v) => setNota(a.id, 32, v)} />
                      <GradeCell value={n(33)} disabled={lock || !r.b3?.precisaRp} cls="bg-rp" onChange={(v) => setNota(a.id, 33, v)} />
                      <td className="bg-mb">{r.b3?.mb != null ? r.b3.mb.toFixed(1) : "-"}</td>
                      <GradeCell value={n(41)} disabled={lock} onChange={(v) => setNota(a.id, 41, v)} />
                      <GradeCell value={n(42)} disabled={lock} onChange={(v) => setNota(a.id, 42, v)} />
                      <GradeCell value={n(43)} disabled={lock || !r.b4?.precisaRp} cls="bg-rp" onChange={(v) => setNota(a.id, 43, v)} />
                      <td className="bg-mb">{r.b4?.mb != null ? r.b4.mb.toFixed(1) : "-"}</td>
                      <GradeCell value={n(52)} disabled={lock || !r.s2?.precisaRs} cls="bg-rs" onChange={(v) => setNota(a.id, 52, v)} />
                      <td className="bg-ms">{r.s2?.ms != null ? r.s2.ms.toFixed(1) : "-"}</td>
                      <GradeCell value={n(99)} disabled={lock || !r.an?.precisaPf} cls="bg-final" onChange={(v) => setNota(a.id, 99, v)} />
                      <td className="bg-final">{r.an?.ma != null ? r.an.ma.toFixed(1) : "-"}</td>
                      <td>
                        <RowStatus situacao={r.an?.situacao || (row.transferido ? "TRANSFERIDO" : "CURSANDO")} />
                        {isCoord && row.transferido && (
                          <button className="btn btn-sm btn-outline" onClick={async () => {
                            await request(`/api/alunos/${a.id}/reverter-transferencia`, { method: "POST" });
                            setAluno(a.id, { transferido: false });
                          }}>Desfazer T</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </>
  );
}

function DiarioInfantil({ painel, aba, setAba }) {
  const { podeEditar, turma, podeChamada } = painel;
  const [eixo, setEixo] = useState("");
  const [bim, setBim] = useState("1");
  const [rows, setRows] = useState({});
  const [pareceres, setPareceres] = useState({});
  const [msg, setMsg] = useState("");
  const [erro, setErro] = useState("");

  useEffect(() => {
    request(`/api/monitoramento/turma/${turma.id}/disciplina/0`).then((dados) => {
      const map = {};
      dados.forEach((d) => { map[d.id] = d; });
      setPareceres(map);
    });
  }, [turma.id]);

  useEffect(() => {
    const next = {};
    turma.alunos.forEach((a) => {
      const p = (pareceres[a.id]?.pareceres || []).find((x) => x.eixo === eixo && String(x.bim) === String(bim));
      next[a.id] = { avaliacao: p?.aval || "", observacao: p?.obs || "", transferido: pareceres[a.id]?.situacao === "transferido" || a.situacao === "transferido" };
    });
    setRows(next);
  }, [eixo, bim, pareceres, turma.alunos]);

  async function salvar() {
    if (!eixo) return setErro("Selecione o eixo.");
    setErro("");
    const dados = turma.alunos.map((a) => {
      const r = rows[a.id] || {};
      if (r.transferido || !r.avaliacao) return null;
      return { aluno_id: a.id, eixo, bimestre: bim, avaliacao: r.avaliacao, observacao: r.observacao };
    }).filter(Boolean);
    try {
      await request(`/api/turmas/${turma.id}/disciplinas/0/notas`, { method: "POST", body: jsonBody(dados) });
      setMsg("Pareceres salvos.");
    } catch (e) {
      setErro(e.message || "Não foi possível salvar os pareceres.");
    }
  }

  const tabs = [];
  tabs.push(["pareceres", "Pareceres"]);
  if (podeChamada) tabs.push(["chamada", "Chamada"]);
  if (painel.docsAdministrativos) tabs.push(["documentos", "Documentos"]);
  const abaAtual = aba === "notas" ? "pareceres" : aba;

  return (
    <>
      <div className="card-body toolbar diario-toolbar">
        <div className="tabs" style={{ margin: 0 }}>
          {tabs.map(([k, l]) => (
            <button key={k} className={`tab ${abaAtual === k ? "active" : ""}`} onClick={() => setAba(k)}>{l}</button>
          ))}
        </div>
      </div>
      {abaAtual === "chamada" && <ChamadaPanel painel={painel} discId="" />}
      {abaAtual === "documentos" && <DocumentosTurma painel={painel} discId="" />}
      {abaAtual === "pareceres" && (
    <div className="card-body">
      {msg && <div className="alert alert-success">{msg}</div>}
      {erro && <div className="alert alert-danger">{erro}</div>}
      <div className="alert alert-info">
        Educação Infantil: registro por eixos (parecer descritivo). A chamada diária está na aba Chamada.
      </div>
      <div className="grid grid-3 mb">
        <div>
          <label className="label">Eixo</label>
          <select className="input" value={eixo} onChange={(e) => setEixo(e.target.value)}>
            <option value="">Selecione o Eixo...</option>
            {EIXOS.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Período</label>
          <select className="input" value={bim} onChange={(e) => setBim(e.target.value)}>
            <option value="1">1º Bimestre</option>
            <option value="2">2º Bimestre</option>
            <option value="3">3º Bimestre</option>
            <option value="4">4º Bimestre</option>
          </select>
        </div>
        {podeEditar && <div style={{ display: "flex", alignItems: "end" }}><button className="btn btn-primary" onClick={salvar}>Salvar pareceres</button></div>}
      </div>
      <table>
        <thead><tr><th>Aluno</th><th>Conceito</th><th>Observações</th><th></th></tr></thead>
        <tbody>
          {turma.alunos.map((a) => {
            const r = rows[a.id] || {};
            const lock = !eixo || !podeEditar || r.transferido;
            return (
              <tr key={a.id}>
                <td><strong>{a.nome}</strong>{r.transferido && <span className="badge" style={{ marginLeft: 8 }}>TRANSFERIDO</span>}</td>
                <td>
                  <select className="input" disabled={lock} value={r.avaliacao || ""} onChange={(e) => setRows({ ...rows, [a.id]: { ...r, avaliacao: e.target.value } })}>
                    <option value="">Não Avaliado</option>
                    <option>Não Trabalhado</option>
                    <option>Em Desenvolvimento</option>
                    <option>Desenvolvido</option>
                    <option>Consolidado</option>
                  </select>
                </td>
                <td>
                  <textarea className="input" disabled={lock} value={r.observacao || ""} onChange={(e) => setRows({ ...rows, [a.id]: { ...r, observacao: e.target.value } })} />
                </td>
                <td className="row-actions">
                  {painel.docsParecer && (
                    <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/parecer/${a.id}`, "_blank")}>Parecer</button>
                  )}
                  {painel.docsAdministrativos && (
                    <button className="btn btn-sm btn-outline" onClick={() => window.open(`/documentos/comprovante-matricula/${a.id}`, "_blank")}>Ficha</button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
      )}
    </>
  );
}

export default function Turma() {
  const { id } = useParams();
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const [painel, setPainel] = useState(null);
  const [erro, setErro] = useState("");

  function setAba(prox) {
    const next = new URLSearchParams(params);
    next.set("aba", prox);
    setParams(next, { replace: true });
  }

  useEffect(() => {
    request(`/api/turmas/${id}/painel`).then(setPainel).catch((e) => setErro(e.message));
  }, [id]);

  if (erro) return <div className="alert alert-danger">{erro}</div>;
  if (!painel) return <p>Carregando diário...</p>;

  const infantil = painel.turma.etapaEnsino === "infantil";
  let aba = params.get("aba") || (infantil ? "pareceres" : "notas");
  if (painel.podeChamada && aba === "frequencia") aba = "chamada";
  if (!painel.podeChamada && aba === "chamada") aba = infantil ? "pareceres" : "notas";
  const discInicial = params.get("disc") || "";

  return (
    <div className="card">
      <div className={infantil ? "infantil-header" : "journal-header"}>
        <div>
          <small>{rotuloEtapa(painel.turma.etapaEnsino)} · Diário de classe</small>
          <h3 style={{ margin: "0.15rem 0 0" }}>{painel.turma.nome}</h3>
          <small>{painel.turma.anoLetivo} · {painel.turma.escolaNome}</small>
        </div>
        <div className="flex">
          {!painel.podeEditar && <span className="badge badge-light">Somente leitura</span>}
          <button className="btn btn-outline btn-on-dark" onClick={() => nav("/")}>Voltar</button>
        </div>
      </div>
      {infantil
        ? <DiarioInfantil painel={painel} aba={aba} setAba={setAba} />
        : <DiarioFundamental painel={painel} aba={aba} setAba={setAba} discInicial={discInicial} />}
    </div>
  );
}

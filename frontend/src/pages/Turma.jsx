import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { request, jsonBody } from "../api.js";
import { calcAnual, calcBimestre, calcSemestre, MEDIA_MINIMA_PADRAO, parseNota } from "../notas.js";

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

function DiarioFundamental({ painel }) {
  const { podeEditar, isCoord, disciplinas, turma, mediaMinima } = painel;
  const corte = mediaMinima == null ? MEDIA_MINIMA_PADRAO : mediaMinima;
  const [discId, setDiscId] = useState("");
  const [rows, setRows] = useState({});

  function setAluno(id, patch) {
    setRows((prev) => ({ ...prev, [id]: { ...emptyRow(), ...(prev[id] || {}), ...patch } }));
  }

  async function carregar(id) {
    setDiscId(id);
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

  async function salvar() {
    if (!podeEditar) return alert("Leitura.");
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
      Object.entries(row.faltas).forEach(([bim, valor]) => {
        if (valor !== "" && valor != null) dados.push({ aluno_id: a.id, bimestre: Number(bim), valor, tipo: "falta" });
      });
    });
    await request(`/api/turmas/${turma.id}/disciplinas/${discId}/notas`, { method: "POST", body: jsonBody(dados) });
    alert("Salvo!");
  }

  return (
    <>
      <div className="card-body toolbar" style={{ background: "#f8f9fa" }}>
        <select className="input" style={{ maxWidth: 320 }} value={discId} onChange={(e) => carregar(e.target.value)}>
          <option value="">Selecione a Disciplina...</option>
          {disciplinas.map((d) => <option key={d.id} value={d.id}>{d.nome}</option>)}
        </select>
        {podeEditar && <button className="btn btn-success" onClick={salvar} disabled={!discId}><i className="fas fa-save" /> SALVAR</button>}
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
                    <div className="flex" style={{ marginTop: 4 }}>
                      {[1, 2, 3, 4].map((b) => (
                        <input key={b} className="input-grade" style={{ width: 22 }} placeholder={`F${b}`} disabled={lock}
                          value={row.faltas[b] ?? ""} onChange={(e) => setAluno(a.id, { faltas: { ...row.faltas, [b]: e.target.value } })} />
                      ))}
                    </div>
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
  );
}

function DiarioInfantil({ painel }) {
  const { podeEditar, turma } = painel;
  const [eixo, setEixo] = useState("");
  const [bim, setBim] = useState("1");
  const [rows, setRows] = useState({});
  const [pareceres, setPareceres] = useState({});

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
    if (!eixo) return alert("Selecione o eixo.");
    const dados = turma.alunos.map((a) => {
      const r = rows[a.id] || {};
      if (r.transferido || !r.avaliacao) return null;
      return { aluno_id: a.id, eixo, bimestre: bim, avaliacao: r.avaliacao, observacao: r.observacao };
    }).filter(Boolean);
    await request(`/api/turmas/${turma.id}/disciplinas/0/notas`, { method: "POST", body: jsonBody(dados) });
    alert("Pareceres salvos!");
  }

  return (
    <div className="card-body">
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
        <thead><tr><th>Aluno</th><th>Conceito</th><th>Observações</th></tr></thead>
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
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default function Turma() {
  const { id } = useParams();
  const nav = useNavigate();
  const [painel, setPainel] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    request(`/api/turmas/${id}/painel`).then(setPainel).catch((e) => setErro(e.message));
  }, [id]);

  if (erro) return <div className="alert alert-danger">{erro}</div>;
  if (!painel) return <p>Carregando...</p>;

  const infantil = painel.turma.etapaEnsino === "infantil";

  return (
    <div className="card">
      <div className={infantil ? "infantil-header" : "journal-header"}>
        <div>
          <h3 style={{ margin: 0 }}>{painel.turma.nome}</h3>
          <small>{painel.turma.anoLetivo} | {painel.turma.escolaNome}</small>
        </div>
        <div className="flex">
          {!painel.podeEditar && <span className="badge badge-light">LEITURA</span>}
          <button className="btn btn-outline" style={{ color: "#fff", borderColor: "#fff" }} onClick={() => nav("/")}>Voltar</button>
        </div>
      </div>
      {infantil ? <DiarioInfantil painel={painel} /> : <DiarioFundamental painel={painel} />}
    </div>
  );
}

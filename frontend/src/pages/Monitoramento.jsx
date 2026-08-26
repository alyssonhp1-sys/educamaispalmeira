import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Kpi from "../components/Kpi.jsx";
import { GraficoCarga, TabelaAcompanhamento } from "../components/DiarioAula.jsx";
import { request } from "../api.js";

export default function Monitoramento() {
  const { id } = useParams();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [erro, setErro] = useState("");

  useEffect(() => {
    request(`/api/escolas/${id}/painel`).then(setData).catch((e) => setErro(e.message));
  }, [id]);

  if (erro) return <div className="alert alert-danger">{erro}</div>;
  if (!data) return <p className="boot">Carregando...</p>;

  const acomp = data.acompanhamentoPedagogico || {};
  const porTurma = [];
  (acomp.itens || []).forEach((i) => {
    let g = porTurma.find((x) => x.turmaId === i.turmaId);
    if (!g) {
      g = { turmaId: i.turmaId, turmaNome: i.turmaNome, itens: [] };
      porTurma.push(g);
    }
    g.itens.push(i);
  });

  return (
    <>
      <div className="page-head">
        <div>
          <p className="kicker">Acompanhamento da Secretaria</p>
          <h1 className="page-title">{data.escola.nome}</h1>
          <p className="page-meta">INEP {data.escola.inep}</p>
        </div>
        <button className="btn btn-outline" onClick={() => nav("/")}>Voltar</button>
      </div>
      <div className="grid-stats mb">
        <Kpi icon="fa-chalkboard" value={data.turmas.length} label="Turmas" />
        <Kpi icon="fa-chalkboard-teacher" value={data.professores.length} label="Professores" />
        <Kpi icon="fa-users" value={data.totalAlunos} label="Alunos" />
        <Kpi icon="fa-percent" value={acomp.percentualCumprido == null ? "—" : `${acomp.percentualCumprido}%`} label="% aulas validadas" />
      </div>
      {acomp.limitacaoCalendario && (
        <div className="alert alert-info mb">{acomp.observacaoCalendario}</div>
      )}
      <div className="card mb">
        <div className="card-header">Cumprimento por disciplina</div>
        <div className="card-body">
          <GraficoCarga itens={acomp.itens} rotulo={(i) => `${i.turmaNome} · ${i.disciplinaNome}`} />
        </div>
      </div>
      <div className="card mb">
        <TabelaAcompanhamento itens={acomp.itens} />
      </div>
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">Turmas, disciplinas e professores</div>
          <div className="card-body">
            {porTurma.map((t) => (
              <div className="class-item" key={t.turmaId} style={{ alignItems: "flex-start" }}>
                <div style={{ flex: 1 }}>
                  <strong>{t.turmaNome}</strong>
                  {t.itens.map((a) => (
                    <div className="muted" key={a.alocacaoId}>
                      {a.disciplinaNome} · {a.professorNome} · validadas {a.aulasValidadas}/{a.cargaPrevista ?? "—"}
                      {a.percentualCumprido != null ? ` (${a.percentualCumprido}%)` : ""}
                    </div>
                  ))}
                </div>
                <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.turmaId}`)}>Abrir</button>
              </div>
            ))}
            {!porTurma.length && data.turmas.map((t) => (
              <div className="class-item" key={t.id}>
                <div>
                  <strong>{t.nome}</strong> <span className="badge badge-light">{t.etapaEnsino}</span>
                  <div className="muted">{t.anoLetivo} • {t.qtdAlunos} alunos</div>
                  <div>
                    {t.alocacoes.map((a) => (
                      <span key={a.id} className="badge badge-light" style={{ margin: 4 }}>{a.disciplinaNome}: {a.professorNome}</span>
                    ))}
                  </div>
                </div>
                <button className="btn btn-sm btn-outline" onClick={() => nav(`/turma/${t.id}`)}>Abrir</button>
              </div>
            ))}
            {!data.turmas.length && <div className="empty-state">Nenhuma turma nesta escola.</div>}
          </div>
        </div>
        <div className="card">
          <div className="card-header">Professores</div>
          <div className="table-wrap">
            <table>
              <thead><tr><th>Nome</th><th>CPF</th></tr></thead>
              <tbody>
                {data.professores.map((p) => (
                  <tr key={p.id}><td>{p.nome}</td><td>{p.cpf}</td></tr>
                ))}
                {!data.professores.length && <tr><td colSpan="2"><div className="empty-state">Nenhum professor.</div></td></tr>}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}

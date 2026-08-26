import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  if (!data) return <p>Carregando...</p>;

  return (
    <>
      <div className="hero coord">
        <div>
          <div className="muted">Acompanhamento da Secretaria Municipal</div>
          <h2 style={{ margin: 0 }}>{data.escola.nome}</h2>
          <span className="badge">INEP: {data.escola.inep}</span>
        </div>
        <div className="flex">
          <div className="stat"><h2>{data.turmas.length}</h2><p>Turmas</p></div>
          <div className="stat"><h2>{data.professores.length}</h2><p>Profs</p></div>
          <div className="stat"><h2>{data.totalAlunos}</h2><p>Alunos</p></div>
          <button className="btn btn-outline" onClick={() => nav("/")}>Voltar</button>
        </div>
      </div>
      <div className="grid grid-2">
        <div className="card">
          <div className="card-header">Turmas e diários</div>
          {data.turmas.map((t) => (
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
              <button className="btn btn-sm btn-primary" onClick={() => nav(`/turma/${t.id}`)}>Abrir</button>
            </div>
          ))}
        </div>
        <div className="card">
          <div className="card-header">Professores</div>
          <table>
            <tbody>
              {data.professores.map((p) => (
                <tr key={p.id}><td>{p.nome}</td><td>{p.cpf}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

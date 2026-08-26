import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import Modal from "./Modal.jsx";
import { request, jsonBody } from "../api.js";
import { rotuloPapel } from "../ui.js";
import { itensNavegacao, navAtivo } from "../nav.js";

export default function Layout({ user, onLogout, children }) {
  const location = useLocation();
  const [senhaOpen, setSenhaOpen] = useState(false);
  const [form, setForm] = useState({ senhaAtual: "", novaSenha: "", confirmarSenha: "" });
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const itens = itensNavegacao(user?.papel);

  async function salvarSenha(e) {
    e.preventDefault();
    setErr("");
    setMsg("");
    try {
      const data = await request("/api/auth/alterar-senha", { method: "POST", body: jsonBody(form) });
      setMsg(data.mensagem);
      setForm({ senhaAtual: "", novaSenha: "", confirmarSenha: "" });
    } catch (ex) {
      setErr(ex.message);
    }
  }

  return (
    <>
      <nav className="navbar">
        <div className="navbar-inner">
          <Link className="brand" to="/">
            <span className="brand-mark">
              <img src="/static/img/logo2.png" alt="Prefeitura Municipal de Palmeira do Piauí" />
            </span>
            <span className="brand-text">
              <strong>Educa+ <span>Palmeira</span></strong>
              <small>Secretaria Municipal de Educação</small>
            </span>
          </Link>
          <div className="nav-links" aria-label="Seções">
            {itens.map((item) => (
              <Link
                key={item.label}
                to={item.to}
                className={`nav-link${navAtivo(item, location.pathname, location.search) ? " active" : ""}`}
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="nav-actions">
            <div className="user-chip">
              <small>{rotuloPapel(user?.papel)}</small>
              <strong>{user?.nome || user?.login}</strong>
            </div>
            <button className="btn btn-ghost" title="Alterar senha" onClick={() => setSenhaOpen(true)}>
              <i className="fas fa-cog" />
            </button>
            <button className="btn-logout" title="Sair" onClick={onLogout}>
              Sair
            </button>
          </div>
        </div>
      </nav>
      <div className="container">{children}</div>
      <footer className="page-footer">Prefeitura Municipal de Palmeira do Piauí · Secretaria Municipal de Educação · Educa+ Palmeira · 2026</footer>
      {senhaOpen && (
        <Modal title="Segurança" onClose={() => setSenhaOpen(false)}>
          <form onSubmit={salvarSenha}>
            {err && <div className="alert alert-danger">{err}</div>}
            {msg && <div className="alert alert-success">{msg}</div>}
            <label className="label">Senha atual</label>
            <input className="input field" type="password" value={form.senhaAtual} onChange={(e) => setForm({ ...form, senhaAtual: e.target.value })} required />
            <label className="label">Nova senha</label>
            <input className="input field" type="password" minLength={6} value={form.novaSenha} onChange={(e) => setForm({ ...form, novaSenha: e.target.value })} required />
            <label className="label">Confirmar nova senha</label>
            <input className="input field" type="password" minLength={6} value={form.confirmarSenha} onChange={(e) => setForm({ ...form, confirmarSenha: e.target.value })} required />
            <div className="flex-end">
              <button type="button" className="btn btn-outline" onClick={() => setSenhaOpen(false)}>Cancelar</button>
              <button className="btn btn-primary" type="submit">Salvar</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
}

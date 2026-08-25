import { useState } from "react";
import { request, jsonBody } from "../api.js";

export default function Login({ onLogin }) {
  const [login, setLogin] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setErro("");
    setLoading(true);
    try {
      const user = await request("/api/auth/login", {
        method: "POST",
        body: jsonBody({ login, senha }),
      });
      onLogin(user);
    } catch (ex) {
      setErro(ex.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card">
        <img src="/static/img/logo.png" alt="Logo" onError={(e) => { e.target.style.display = "none"; }} />
        <h1>Educa+ Palmeira</h1>
        <p className="sub">Sistema de Gestão Escolar</p>
        {erro && <div className="alert alert-danger"><i className="fas fa-exclamation-circle" /> {erro}</div>}
        <form onSubmit={submit}>
          <label className="label" style={{ textAlign: "left" }}>Usuário / INEP</label>
          <div className="input-group field">
            <span><i className="fas fa-user" /></span>
            <input className="input" value={login} onChange={(e) => setLogin(e.target.value)} placeholder="Digite seu acesso" required autoFocus />
          </div>
          <label className="label" style={{ textAlign: "left" }}>Senha</label>
          <div className="input-group">
            <span><i className="fas fa-lock" /></span>
            <input className="input" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="******" />
          </div>
          <button className="btn-login" disabled={loading}>{loading ? "Entrando..." : "Entrar"}</button>
        </form>
      </div>
      <div className="page-footer">
        <p>© 2026 Secretaria Municipal de Educação</p>
        <p>Palmeira do Piauí</p>
      </div>
    </div>
  );
}

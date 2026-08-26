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
        <span className="brand-mark login-mark">
          <img src="/static/img/logo2.png" alt="Prefeitura Municipal de Palmeira do Piauí" />
        </span>
        <h1>Educa+ <span>Palmeira</span></h1>
        <p className="sub">Secretaria Municipal de Educação<br />Palmeira do Piauí</p>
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
        <p>Prefeitura Municipal de Palmeira do Piauí</p>
        <p>Secretaria Municipal de Educação · Educa+ Palmeira</p>
      </div>
    </div>
  );
}

import { useState } from "react";
import { request, jsonBody } from "../api.js";

export default function DefinirSenha({ onDone }) {
  const [senha, setSenha] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [erro, setErro] = useState("");

  async function submit(e) {
    e.preventDefault();
    setErro("");
    try {
      const user = await request("/api/auth/definir-senha", {
        method: "POST",
        body: jsonBody({ senha, confirmar }),
      });
      onDone(user);
    } catch (ex) {
      setErro(ex.message);
    }
  }

  return (
    <div className="login-wrap">
      <div className="login-card" style={{ borderTop: "5px solid var(--primary-orange)" }}>
        <h1>Definir senha</h1>
        <p className="sub">Primeiro acesso — escolha uma senha segura</p>
        {erro && <div className="alert alert-danger">{erro}</div>}
        <form onSubmit={submit}>
          <label className="label" style={{ textAlign: "left" }}>Nova senha</label>
          <input className="input field" type="password" minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} required />
          <label className="label" style={{ textAlign: "left" }}>Confirmar</label>
          <input className="input field" type="password" minLength={6} value={confirmar} onChange={(e) => setConfirmar(e.target.value)} required />
          <button className="btn-login">Salvar senha</button>
        </form>
      </div>
    </div>
  );
}

import { useCallback, useEffect, useState } from "react";
import { Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { request } from "./api.js";
import Layout from "./components/Layout.jsx";
import Login from "./pages/Login.jsx";
import DefinirSenha from "./pages/DefinirSenha.jsx";
import DashboardMunicipal from "./pages/DashboardMunicipal.jsx";
import DashboardEscola from "./pages/DashboardEscola.jsx";
import DashboardCoordenador from "./pages/DashboardCoordenador.jsx";
import PainelProfessor from "./pages/PainelProfessor.jsx";
import Turma from "./pages/Turma.jsx";
import Monitoramento from "./pages/Monitoramento.jsx";

export default function App() {
  const [user, setUser] = useState(null);
  const [dash, setDash] = useState(null);
  const [ready, setReady] = useState(false);
  const nav = useNavigate();

  const loadDash = useCallback(async () => {
    const data = await request("/api/dashboard");
    setDash(data);
    setUser(data.usuario);
    return data;
  }, []);

  useEffect(() => {
    request("/api/me")
      .then(async (u) => {
        setUser(u);
        if (!u.primeiroAcesso) await loadDash();
      })
      .catch(() => {
        setUser(null);
        setDash(null);
      })
      .finally(() => setReady(true));
  }, [loadDash]);

  async function onLogin(u) {
    setUser(u);
    if (u.primeiroAcesso) {
      nav("/definir-senha");
      return;
    }
    await loadDash();
    nav("/");
  }

  async function onLogout() {
    await request("/api/auth/logout", { method: "POST" });
    setUser(null);
    setDash(null);
    nav("/login");
  }

  if (!ready) return <p className="boot">Carregando o Educa+ Palmeira...</p>;

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={onLogin} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  if (user.primeiroAcesso) {
    return <DefinirSenha onDone={async (u) => { setUser(u); await loadDash(); nav("/"); }} />;
  }

  function Home() {
    if (!dash) return <p>Carregando o painel da Secretaria...</p>;
    if (dash.painel === "municipal") return <DashboardMunicipal data={dash} onReload={loadDash} />;
    if (dash.painel === "escola") return <DashboardEscola data={dash} onReload={loadDash} />;
    if (dash.painel === "coordenador") return <DashboardCoordenador data={dash} onReload={loadDash} />;
    if (dash.painel === "professor") return <PainelProfessor data={dash} onReload={loadDash} />;
    return <p>Painel indisponível.</p>;
  }

  return (
    <Layout user={user} onLogout={onLogout}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/turma/:id" element={<Turma />} />
        <Route path="/monitorar/:id" element={<Monitoramento />} />
        <Route path="/login" element={<Navigate to="/" replace />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  );
}

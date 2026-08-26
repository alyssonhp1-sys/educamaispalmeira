export function itensNavegacao(papel) {
  if (papel === "gestor_escolar") {
    return [
      { to: "/", label: "Painel", kind: "home", homeSecoes: ["turmas", "historico", "disciplinas"] },
      { to: "/?secao=alunos", label: "Alunos", secao: "alunos" },
      { to: "/?secao=professores", label: "Professores", secao: "professores" },
      { to: "/?secao=docs", label: "Documentos", secao: "docs" },
    ];
  }
  if (papel === "professor") {
    return [
      { to: "/", label: "Minhas turmas", kind: "home", homeSecoes: ["diarios"] },
      { to: "/?secao=planos", label: "Planejamento", secao: "planos" },
    ];
  }
  if (papel === "coordenador_pedagogico") {
    return [
      { to: "/", label: "Visão", kind: "home", homeSecoes: [] },
      { to: "/?secao=planos", label: "Planejamentos", secao: "planos" },
    ];
  }
  if (papel === "dirigente" || papel === "secretaria") {
    return [{ to: "/", label: "Rede", kind: "home", homeSecoes: [] }];
  }
  return [{ to: "/", label: "Painel", kind: "home", homeSecoes: [] }];
}

export function navAtivo(item, pathname, search) {
  if (pathname !== "/") return false;
  const secao = new URLSearchParams(search).get("secao") || "";
  if (item.kind === "home") {
    return !secao || (item.homeSecoes || []).includes(secao);
  }
  return secao === item.secao;
}

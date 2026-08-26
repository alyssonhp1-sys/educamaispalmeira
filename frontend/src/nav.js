export function itensNavegacao(papel) {
  if (papel === "gestor_escolar") {
    return [
      { to: "/", label: "Painel", kind: "home", homeSecoes: ["turmas", "historico", "disciplinas"] },
      { to: "/?secao=alunos", label: "Alunos", secao: "alunos" },
      { to: "/?secao=professores", label: "Professores", secao: "professores" },
      { to: "/?secao=acompanhamento", label: "Acompanhamento", secao: "acompanhamento" },
      { to: "/?secao=calendario", label: "Calendário", secao: "calendario" },
      { to: "/?secao=docs", label: "Documentos", secao: "docs" },
    ];
  }
  if (papel === "professor") {
    return [
      { to: "/", label: "Diário", kind: "home", homeSecoes: ["diarios"] },
    ];
  }
  if (papel === "coordenador_pedagogico") {
    return [
      { to: "/", label: "Visão", kind: "home", homeSecoes: [] },
      { to: "/?secao=registros", label: "Registros de aula", secao: "registros" },
      { to: "/?secao=calendario", label: "Calendário", secao: "calendario" },
    ];
  }
  if (papel === "dirigente" || papel === "secretaria") {
    return [
      { to: "/", label: "Rede", kind: "home", homeSecoes: [] },
      { to: "/?secao=calendario", label: "Calendário", secao: "calendario" },
      { to: "/?secao=matriz", label: "Matriz", secao: "matriz" },
    ];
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

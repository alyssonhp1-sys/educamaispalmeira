export function rotuloPapel(papel) {
  return {
    dirigente: "Secretaria Municipal",
    secretaria: "Secretaria Municipal",
    gestor_escolar: "Gestor Escolar",
    coordenador_pedagogico: "Coordenação Pedagógica",
    professor: "Professor",
  }[papel] || papel || "";
}

export function rotuloStatusPlano(status) {
  return {
    pendente: "Em análise",
    aprovado: "Aprovado",
    revisar: "Devolvido para revisão",
  }[status] || status || "";
}

export function classeStatusPlano(status) {
  return {
    pendente: "badge-warn",
    aprovado: "badge-ok",
    revisar: "badge-danger",
  }[status] || "";
}

export function rotuloSituacaoAluno(situacao) {
  return {
    ativo: "Ativo",
    cursando: "Ativo",
    inativo: "Inativo",
    transferido: "Transferido",
  }[situacao] || situacao || "";
}

export function rotuloStatusAula(status) {
  return {
    pendente: "Pendente",
    validada: "Validada",
    invalidada: "Invalidada",
  }[status] || status || "";
}

export function classeStatusAula(status) {
  return {
    pendente: "badge-warn",
    validada: "badge-ok",
    invalidada: "badge-danger",
  }[status] || "";
}

export function rotuloEtapa(etapa) {
  return {
    fundamental: "Ensino Fundamental",
    infantil: "Educação Infantil",
    eja: "EJA",
  }[etapa] || etapa || "";
}

export function rotuloTipoDia(tipo) {
  return {
    LETIVO: "Letivo",
    FERIADO: "Feriado",
    RECESSO: "Recesso",
    NAO_LETIVO: "Não letivo",
    REPOSICAO: "Reposição",
  }[tipo] || tipo || "";
}

export function rotuloJornada(tipo) {
  return {
    PARCIAL: "Parcial",
    INTEGRAL: "Integral",
  }[tipo] || tipo || "Não configurada";
}

export const DIAS_SEMANA = [
  { value: 0, label: "Segunda" },
  { value: 1, label: "Terça" },
  { value: 2, label: "Quarta" },
  { value: 3, label: "Quinta" },
  { value: 4, label: "Sexta" },
  { value: 5, label: "Sábado" },
  { value: 6, label: "Domingo" },
];

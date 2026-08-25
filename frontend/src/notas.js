export function roundVal(v) {
  return v == null ? null : Math.round(v * 10) / 10;
}

export function calcBimestre(n1, n2, rp) {
  if (n1 == null || n2 == null) return { mb: null, precisaRp: false };
  const mp = (n1 + n2) / 2;
  if (mp < 6) {
    if (rp != null) {
      const mb = rp > Math.min(n1, n2) ? (n1 < n2 ? (rp + n2) / 2 : (n1 + rp) / 2) : mp;
      return { mb, precisaRp: true };
    }
    return { mb: mp, precisaRp: true };
  }
  return { mb: mp, precisaRp: false };
}

export function calcSemestre(m1, m2, rs) {
  if (m1 == null || m2 == null) return { ms: null, precisaRs: false };
  const mp = (m1 + m2) / 2;
  if (mp < 6) {
    if (rs != null) {
      const ms = rs > Math.min(m1, m2) ? (m1 < m2 ? (rs + m2) / 2 : (m1 + rs) / 2) : mp;
      return { ms, precisaRs: true };
    }
    return { ms: mp, precisaRs: true };
  }
  return { ms: mp, precisaRs: false };
}

export function calcAnual(ms1, ms2, pf) {
  if (ms1 == null || ms2 == null) {
    return { ma: null, situacao: "CURSANDO", precisaPf: false };
  }
  let ma = (ms1 + ms2) / 2;
  if (ma < 6) {
    if (pf != null) {
      if (pf > Math.min(ms1, ms2)) ma = ms1 < ms2 ? (pf + ms2) / 2 : (ms1 + pf) / 2;
      return { ma, situacao: ma >= 6 ? "APROVADO" : "REPROVADO", precisaPf: true };
    }
    return { ma, situacao: "EM RECUPERAÇÃO", precisaPf: true };
  }
  return { ma, situacao: "APROVADO", precisaPf: false };
}

export function parseNota(raw) {
  if (raw == null || raw === "") return null;
  if (String(raw).toUpperCase() === "T") return "T";
  const n = parseFloat(raw);
  if (Number.isNaN(n)) return null;
  if (n < 0) return 0;
  if (n > 10) return 10;
  return n;
}

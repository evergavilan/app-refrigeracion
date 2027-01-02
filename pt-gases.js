// =====================================================
// REFRIGERANTES Y CONVERSIONES PARA LA TABLA P/T
// Datos de seguridad (ASHRAE 34) y GWP (AR4). Datos críticos
// solo donde están verificados; null = pendiente de verificar.
// Tablas P/T: las de SHSCEngine (5 gases) y las de pt-tablas-extra.js
// (generadas con tools/generar_tablas_pt.py).
// =====================================================

const PT_GASES = [
  { id: "r22",    nombre: "R-22 (HCFC-22)",      grupo: "A1",  gwp: 1810, odp: 0.055, tc: 96.15, pc: 49.90, color: "#8bc34a" },
  { id: "r134a",  nombre: "R-134a",              grupo: "A1",  gwp: 1430, odp: 0,     tc: 101.06, pc: 40.59, color: "#2196f3" },
  { id: "r32",    nombre: "R-32",                grupo: "A2L", gwp: 675,  odp: 0,     tc: 78.11, pc: 58.35, color: "#7cb342" },
  { id: "r410a",  nombre: "R-410A",              grupo: "A1",  gwp: 2088, odp: 0,     tc: 71.34, pc: 49.01, color: "#e91e63" },
  { id: "r404a",  nombre: "R-404A",              grupo: "A1",  gwp: 3922, odp: 0,     tc: 72.14, pc: 37.35, color: "#ff9800" },
  { id: "r407c",  nombre: "R-407C",              grupo: "A1",  gwp: 1774, odp: 0,     tc: null,  pc: null,  color: "#795548" },
  { id: "r438a",  nombre: "R-438A (MO99)",       grupo: "A1",  gwp: 2265, odp: 0,     tc: null,  pc: null,  color: "#a1887f" },
  { id: "r437a",  nombre: "R-437A (MO49 Plus)",  grupo: "A1",  gwp: 1805, odp: 0,     tc: null,  pc: null,  color: "#26a69a" },
  { id: "r290",   nombre: "R-290 (Propano)",     grupo: "A3",  gwp: 3,    odp: 0,     tc: 96.68, pc: 42.51, color: "#e53935" },
  { id: "r600a",  nombre: "R-600a (Isobutano)",  grupo: "A3",  gwp: 3,    odp: 0,     tc: 134.66, pc: 36.29, color: "#d32f2f" },
  { id: "r454b",  nombre: "R-454B",              grupo: "A2L", gwp: 466,  odp: 0,     tc: null,  pc: null,  color: "#ef5350" },
  { id: "r513a",  nombre: "R-513A",              grupo: "A1",  gwp: 631,  odp: 0,     tc: null,  pc: null,  color: "#66bb6a" },
  { id: "r744",   nombre: "R-744 (CO₂)",         grupo: "A1",  gwp: 1,    odp: 0,     tc: 31.06, pc: 73.77, color: "#616161" },
  { id: "r717",   nombre: "R-717 (Amoníaco)",    grupo: "B2L", gwp: 0,    odp: 0,     tc: 132.25, pc: 113.33, color: "#9e9e9e" }
];

const PT = {
  // Gases con tabla lista: SHSCEngine (5) o pt-tablas-extra.js
  tablaTipo(id) {
    if (["r22","r410a","r32","r134a","r404a"].includes(id)) return "base";
    if (typeof PT_EXTRA !== "undefined" && PT_EXTRA[id]) return "extra";
    return null;
  },

  tieneRocio(id) {
    return this.tablaTipo(id) === "extra" && !!PT_EXTRA[id].rocio;
  },

  // Lista (psig, °C) ordenada por presión
  _lista(id, tipo) {
    if (this.tablaTipo(id) !== "extra") return null;
    const lista = (tipo === "rocio" && PT_EXTRA[id].rocio) ? PT_EXTRA[id].rocio : PT_EXTRA[id].burbuja;
    return lista.slice().sort((a, b) => a[1] - b[1]);
  },

  rango(id, tipo = "burbuja") {
    if (this.tablaTipo(id) === "base") {
      const key = id.replace(/[^a-z0-9]/g, "");
      let lo = 0, hi = 800;
      while (lo < hi && SHSCEngine.psiToTsat(lo, key) === null) lo += 5;
      while (hi > lo && SHSCEngine.psiToTsat(hi, key) === null) hi -= 5;
      return { min: lo, max: hi };
    }
    const l = this._lista(id, tipo);
    return l ? { min: l[0][1], max: l[l.length - 1][1] } : null;
  },

  // Temperatura (°C) de saturación a una presión manométrica (psig)
  tDePsig(id, psig, tipo = "burbuja") {
    if (this.tablaTipo(id) === "base") {
      const t = SHSCEngine.psiToTsat(psig, id.replace(/[^a-z0-9]/g, ""));
      return t === null ? null : t;
    }
    const l = this._lista(id, tipo);
    if (!l || psig < l[0][1] || psig > l[l.length - 1][1]) return null;
    for (let i = 1; i < l.length; i++) {
      const [t1, p1] = [l[i - 1][0], l[i - 1][1]];
      const [t2, p2] = [l[i][0], l[i][1]];
      if (psig <= p2) return t1 + (t2 - t1) * (psig - p1) / (p2 - p1 || 1);
    }
    return null;
  },

  // Presión manométrica (psig) a una temperatura (°C)
  psigDeT(id, t, tipo = "burbuja") {
    if (this.tablaTipo(id) === "base") {
      const key = id.replace(/[^a-z0-9]/g, "");
      const r = this.rango(id);
      let lo = r.min, hi = r.max;
      const tlo = SHSCEngine.psiToTsat(lo, key), thi = SHSCEngine.psiToTsat(hi, key);
      if (tlo === null || thi === null || t < tlo || t > thi) return null;
      for (let i = 0; i < 60; i++) {
        const m = (lo + hi) / 2;
        const tm = SHSCEngine.psiToTsat(m, key);
        if (tm === null || tm < t) lo = m; else hi = m;
      }
      return Math.round((lo + hi) / 2 * 10) / 10;
    }
    const l = this._lista(id, tipo);
    if (!l || t < l[0][0] || t > l[l.length - 1][0]) return null;
    for (let i = 1; i < l.length; i++) {
      const [t1, p1] = l[i - 1]; const [t2, p2] = l[i];
      if (t <= t2) return p1 + (p2 - p1) * (t - t1) / (t2 - t1 || 1);
    }
    return null;
  },

  // Conversiones desde psig (manométrica) y hacia ella
  UNIDADES_P: {
    psig:  { nombre: "PSIG",  a: p => p,                       de: v => v },
    psia:  { nombre: "PSIA",  a: p => p + 14.6959,             de: v => v - 14.6959 },
    bar:   { nombre: "bar",   a: p => p * 0.0689476,           de: v => v / 0.0689476 },
    kpa:   { nombre: "kPa",   a: p => p * 6.89476,             de: v => v / 6.89476 },
    mpa:   { nombre: "MPa",   a: p => p * 0.00689476,          de: v => v / 0.00689476 },
    kgcm2: { nombre: "kg/cm²", a: p => p * 0.0703070,          de: v => v / 0.0703070 }
  },

  UNIDADES_T: {
    c: { nombre: "°C", a: t => t,         de: v => v },
    f: { nombre: "°F", a: t => t * 1.8 + 32, de: v => (v - 32) / 1.8 }
  },

  // Decimales razonables por unidad
  decimales(u) { return ["psig","psia","kpa"].includes(u) ? 0 : (u === "kgcm2" ? 2 : 2); }
};

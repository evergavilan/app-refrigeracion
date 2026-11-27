// =====================================================
// LEY DEL +30 (CORREGIDA)
//
// "+30" se refiere a °F: la temperatura de condensación suele estar
// unos 30 °F (≈ 17 °C) por encima de la temperatura ambiente.
//   Tcondensación = Tambiente + 17 °C
//   Presión de ALTA esperada = presión de saturación del gas a Tcondensación
//
// La presión de BAJA (succión) NO se deriva de la temperatura ambiente:
// depende de la temperatura de evaporación, que fija la carga térmica y el diseño.
// Por eso se usa una temperatura de evaporación de referencia (ajustable).
//
// Todas las presiones salen de las tablas de SHSCEngine (psig).
// La presión sola no confirma la carga: confirmá con SH y SC.
// =====================================================

const LeyMas30 = {

  DELTA_TC_DEFAULT: 17,   // +30 °F ≈ +17 °C
  TE_DEFAULT: 5,          // evaporación de referencia, confort (orientativa)
  TOLERANCIA: 0.05,       // ±5 % de la presión esperada
  GASES: ["r22", "r410a", "r32", "r134a", "r404a"],

  _key(gas) {
    return (gas || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  },

  soporta(gas) {
    return this.GASES.includes(this._key(gas));
  },

  // Presión de saturación (psig) del gas a una temperatura, buscando los límites de la tabla
  psiDeTsat(gas, tC) {
    if (typeof SHSCEngine === "undefined" || !this.soporta(gas) || !isFinite(tC)) return null;
    const key = this._key(gas);
    let lo = 0, hi = 800;
    while (lo < hi && SHSCEngine.psiToTsat(lo, key) === null) lo += 5;
    while (hi > lo && SHSCEngine.psiToTsat(hi, key) === null) hi -= 5;
    const t0 = SHSCEngine.psiToTsat(lo, key), t1 = SHSCEngine.psiToTsat(hi, key);
    if (t0 === null || t1 === null || tC < t0 || tC > t1) return null;
    for (let i = 0; i < 60; i++) {
      const m = (lo + hi) / 2;
      const t = SHSCEngine.psiToTsat(m, key);
      if (t === null || t < tC) lo = m; else hi = m;
    }
    return Math.round((lo + hi) / 2);
  },

  // Temperatura de saturación (°C) que indica una presión (psig): para leer la succión
  tsatDePsi(gas, psi) {
    if (typeof SHSCEngine === "undefined" || !this.soporta(gas) || !isFinite(psi)) return null;
    const t = SHSCEngine.psiToTsat(psi, this._key(gas));
    return t === null ? null : Math.round(t * 10) / 10;
  },

  calcularPSIAlta(gas, tamb, dT = this.DELTA_TC_DEFAULT) {
    if (!isFinite(tamb)) return null;
    return this.psiDeTsat(gas, tamb + dT);
  },

  calcularPSIBaja(gas, Te = this.TE_DEFAULT) {
    return this.psiDeTsat(gas, Te);
  },

  calcularRango(gas, tamb, dT = this.DELTA_TC_DEFAULT) {
    const esperado = this.calcularPSIAlta(gas, tamb, dT);
    if (esperado === null) return null;
    const tol = esperado * this.TOLERANCIA;
    return {
      esperado,
      minimo: Math.round((esperado - tol) * 10) / 10,
      maximo: Math.round((esperado + tol) * 10) / 10,
      tolerancia: Math.round(tol * 10) / 10
    };
  },

  // Estado de una presión frente a su esperada
  _estado(medida, esperada) {
    const d = ((medida - esperada) / esperada) * 100;
    const pct = Math.round(d * 10) / 10;
    const estado = d < -this.TOLERANCIA * 100 ? "baja" : d > this.TOLERANCIA * 100 ? "alta" : "ok";
    const fuerte = Math.abs(d) > 15;
    return { desvPct: pct, estado, fuerte };
  },

  // ═══════════════════════════════════════════════
  // REFERENCIA DE SUCCIÓN EN FRÍO (fórmula por gas)
  // Solo para modo frío. Orientativa: confirmá siempre con SH.
  // ═══════════════════════════════════════════════
  FORMULAS: {
    r22:   { nombre: "R22",    texto: "T + 30",          f: T => T + 30,        valida: true },
    r410a: { nombre: "R410A",  texto: "(T + 30) × 2",    f: T => (T + 30) * 2,  valida: true },
    r32:   { nombre: "R32",    texto: "(T + 28) × 2",    f: T => (T + 28) * 2,  valida: true },
    r404a: { nombre: "R404A",  texto: "(T + 35) × 1.8",  f: T => (T + 35) * 1.8,
             valida: false,
             nota: "R404A es un gas de refrigeración de baja temperatura. Esta fórmula implica una evaporación de 8 a 18 °C, que no corresponde a un split en frío. No la uses como referencia." },
    r134a: { nombre: "R134a",  texto: "(T + 32) × 1.5",  f: T => (T + 32) * 1.5,
             valida: false,
             nota: "Esta fórmula implica una evaporación de 24 a 33 °C, más alta que el ambiente: con esa succión el evaporador no podría enfriar. No la uses como referencia." }
  },

  // Referencia de succión (psi) para un gas y una temperatura ambiente
  referenciaFrio(gas, tamb) {
    const k = this._key(gas);
    const F = this.FORMULAS[k];
    if (!F || !isFinite(tamb)) return null;
    const psi = Math.round(F.f(tamb) * 10) / 10;
    const Te = this.tsatDePsi(gas, psi);
    return { gas: k, nombre: F.nombre, formula: F.texto, psi, Te, valida: F.valida, nota: F.nota || "" };
  },

  // Evaluación de la presión de succión medida frente a la referencia (modo frío)
  evaluarFrio({ gas, tamb, presion }) {
    const ref = this.referenciaFrio(gas, tamb);
    if (!ref) return { valido: false, error: "Gas no reconocido o temperatura inválida." };
    if (presion === "" || presion === null || presion === undefined || !isFinite(Number(presion)))
      return { valido: false, error: "Ingresá la presión de succión medida." };
    const medida = Number(presion);
    const d = Math.round(((medida - ref.psi) / ref.psi) * 1000) / 10;
    let estado;
    if (d > 15) estado = "ALTA";
    else if (d > 5) estado = "LEVEMENTE ALTA";
    else if (d >= -5) estado = "CORRECTA";
    else if (d >= -15) estado = "LEVEMENTE BAJA";
    else estado = "BAJA";
    return { valido: true, ref, medida, desvPct: d, estado };
  },

  // Tabla de referencia de succión por temperatura ambiente
  tablaFrio(gas, desde = 15, hasta = 45, paso = 5) {
    const filas = [];
    for (let t = desde; t <= hasta; t += paso) {
      const ref = this.referenciaFrio(gas, t);
      if (ref) filas.push({ tamb: t, psi: ref.psi, Te: ref.Te, valida: ref.valida });
    }
    return filas;
  },

  // Tabla de referencia: alta esperada por temperatura ambiente, baja esperada (Te)
  generarTablaReferencia(gas, desde = 15, hasta = 45, paso = 5, dT = this.DELTA_TC_DEFAULT, Te = this.TE_DEFAULT) {
    const baja = this.calcularPSIBaja(gas, Te);
    const filas = [];
    for (let t = desde; t <= hasta; t += paso) {
      const alta = this.calcularPSIAlta(gas, t, dT);
      if (alta === null) continue;
      filas.push({
        temperatura: t,
        alta_esperada: alta,
        alta_min: Math.round(alta * (1 - this.TOLERANCIA) * 10) / 10,
        alta_max: Math.round(alta * (1 + this.TOLERANCIA) * 10) / 10,
        baja_esperada: baja
      });
    }
    return filas;
  }
};

window.LeyMas30 = LeyMas30;
window.Mas30 = LeyMas30;

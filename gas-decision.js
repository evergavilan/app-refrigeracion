// =====================================================
// DECISIÓN: ¿RECARGAR, RECUPERAR Y CARGAR, O NO CARGAR?
// Lógica pura (sin HTML) para poder probarla por separado.
// Orienta al técnico; la decisión final la toma él con la ficha del fabricante.
// =====================================================

const GasDecision = {

  // datos: { gas, tipo, reparada, perdida, grande, contaminado }
  //   tipo:      "puro" | "casi_azeotropica" | "zeotropica"
  //   perdida:   "ninguna" | "poca" | "mucha" | "vacio"
  //   reparada:  true si la fuga está ubicada y reparada (o no hay fuga)
  //   grande:    true si el sistema se abrió (compresor, filtro grande, evaporador...)
  //   contaminado: true si hay aire, humedad, aceite quemado o mezcla
  evaluar(datos) {
    const gas = (datos.gas || "").toUpperCase();
    const esR22 = gas.startsWith("R22");
    const esR600a = gas.startsWith("R600A");
    const { tipo, perdida, reparada, grande, contaminado } = datos;

    // 1) Gas contaminado: no se recarga nunca
    if (contaminado) return this._res("DESCARTAR", "No recargues: el gas está contaminado", "stop",
      ["Aire, humedad, aceite quemado o mezcla con otro gas arruinan el gas y dañan el equipo.",
       "Recargar con gas contaminado puede dejar el equipo fallado aunque la presión parezca normal."],
      ["Recuperá el gas en un cilindro separado y rotulado como contaminado.",
       "Entregalo a un centro autorizado para reciclado o destrucción, según la normativa vigente.",
       "Después hacé vacío y cargá gas nuevo, siguiendo el caso que corresponda."], []);

    // 2) Fuga activa: cargar es tirar el gas
    if (perdida !== "ninguna" && !reparada) return this._res("REPARAR_PRIMERO", "Primero reparar la fuga", "stop",
      ["Si hay fuga activa, cualquier carga se escapa.",
       "Recargar sin reparar gasta gas y dinero, y el equipo vuelve a perder."],
      ["Ubicá la fuga con detector electrónico o espuma.",
       "Reparala y hacé prueba de presión con nitrógeno.",
       "Volvé a esta herramienta cuando la fuga esté confirmada como cerrada."], []);

    // 3) Sin pérdida y sin apertura: la carga no es el problema
    if (perdida === "ninguna" && !grande) return this._res("SIN_CARGA", "No hace falta cargar", "ok",
      ["Sin pérdida de gas, la falla de rendimiento tiene otra causa.",
       "Cargar sin motivo puede dejar el sistema sobrecargado."],
      ["Volvé al diagnóstico del equipo.",
       "Revisá amperaje, condensador sucio, ventilador y flujo de aire antes de tocar el gas.",
       "Si después aparece una pérdida real de gas, volvé a evaluar."], []);

    // 4) Gas de R600a: sistema sellado, se consulta al fabricante
    if (esR600a) return this._res("FABRICANTE", "En R600a no se recarga en campo", "warn",
      ["Es inflamable (A3) y la carga es muy pequeña (50 a 120 g).",
       "La reparación depende de lo que indique el fabricante del equipo."],
      ["Consultá la ficha del fabricante.",
       "Si el sistema está abierto, no lo cargues con cualquier gas: seguí la indicación del fabricante."], []);

    // 5) Vacío, apertura del sistema o pérdida grande o desconocida: recuperar y cargar desde cero
    const avisosR22 = esR22 ? [
      "R22: no se produce gas nuevo en Argentina desde 2020. Solo podés cargar con gas reciclado certificado.",
      "Si no conseguís reciclado, evaluá con el cliente un reemplazo que indique el fabricante."] : [];

    if (perdida === "vacio" || grande || perdida === "mucha") {
      const razones = [];
      if (perdida === "vacio") razones.push("El equipo está sin gas: no sabés qué queda ni en qué proporción.");
      if (grande) razones.push("Abriste el sistema: entró aire y humedad, y hay que vaciarlo antes de cargar.");
      if (perdida === "mucha") razones.push("La pérdida fue grande o desconocida: no podés calcular cuánto agregar.");
      if (tipo === "zeotropica") razones.push("Mezcla zeotrópica: al perder gas, el componente más liviano escapa primero y la mezcla cambia. Completarla con gas nuevo la deja fuera de especificación.");
      return this._res("RECUPERAR_CARGAR", "Recuperar, hacer vacío y cargar desde cero", "warn", razones,
        ["Reparar la fuga y probar con nitrógeno.",
         "Recuperar todo el gas con la recuperadora. Si estaba mezclado, en cilindro separado.",
         "Hacer vacío hasta el objetivo (por debajo de 500 micrones; el Mentor lo explica).",
         "Cargar la carga de la placa más la corrección de cañería, pesando el gas y en fase líquida.",
         "Verificar SH, SC y amperaje al final y anotar la carga en la ficha."], avisosR22);
    }

    // 6) Pérdida pequeña y conocida, sin apertura
    if (tipo === "zeotropica") return this._res("RECUPERAR_CARGAR", "Recuperar, hacer vacío y cargar desde cero", "warn",
      ["Mezcla zeotrópica: aunque la pérdida sea pequeña, la composición cambió. Completar con gas nuevo deja la mezcla fuera de especificación.",
       "Lo más seguro es recuperar todo y cargar por peso."],
      ["Reparar la fuga y probar con nitrógeno.",
       "Recuperar todo el gas con la recuperadora.",
       "Hacer vacío hasta el objetivo (por debajo de 500 micrones).",
       "Cargar la carga de la placa más la corrección de cañería, pesando el gas y en fase líquida.",
       "Verificar SH, SC y amperaje al final."], avisosR22);

    const pasosRecarga = [
      "Confirmá que la fuga está reparada.",
      "Pesá con balanza digital el gas que vas a agregar.",
      "Cargá en fase líquida, según la posición del cilindro indicada en su etiqueta.",
      "Verificá SH, SC y amperaje al final y anotá lo cargado en la ficha."];
    if (tipo === "casi_azeotropica") return this._res("RECARGAR", "Podés recargar, en fase líquida y pesando", "ok",
      ["Es una mezcla casi azeotrópica (como el R410A): cambia muy poco al perder gas, así que completar la carga es aceptable.",
       "La pérdida es pequeña y el sistema no se abrió."], pasosRecarga, avisosR22);

    return this._res("RECARGAR", "Podés recargar, pesando el gas", "ok",
      ["Es un gas puro: su composición no cambia, así que completar la carga es aceptable.",
       "La pérdida es pequeña y el sistema no se abrió."], pasosRecarga, avisosR22);
  },

  _res(codigo, titulo, nivel, razones, pasos, avisos) {
    return { codigo, titulo, nivel, razones, pasos, avisos };
  }
};

// =====================================================
// ESTIMACIÓN DESDE LA PRESIÓN DE REPOSO
// Equipo apagado 30 min o más, a la temperatura ambiente: la presión
// se iguala y debe ser la de saturación de ese gas a esa temperatura.
// Bandas ORIENTATIVAS: validalas con tu experiencia de campo.
// No dice cuánto gas falta; orienta si hay pérdida y de qué tamaño.
// =====================================================
GasDecision.estimarReposo = function ({ esperado, medido }) {
  const desv = ((medido - esperado) / esperado) * 100;
  const d = Math.round(desv * 10) / 10;
  let banda, perdida, contaminado = false, texto;
  if (d > 5) {
    banda = "alta"; perdida = "ninguna"; contaminado = true;
    texto = "Presión más alta de la esperada: sospechá aire (incondensables) o un gas distinto al que elegiste. Confirmá el gas y no cargues antes de revisar.";
  } else if (d >= -5) {
    banda = "coherente"; perdida = "ninguna";
    texto = "Presión coherente con el gas y la temperatura: no se ve pérdida apreciable.";
  } else if (d >= -15) {
    banda = "baja_moderada"; perdida = "poca";
    texto = "Presión algo baja: pérdida probable, pequeña o moderada. La presión no dice cuánto falta: para saberlo, recuperá y pesá el gas contra la carga de placa.";
  } else if (d >= -40) {
    banda = "baja_fuerte"; perdida = "mucha";
    texto = "Presión bastante baja: falta mucho gas o hay una fuga grande.";
  } else {
    banda = "muy_baja"; perdida = "vacio";
    texto = "Presión muy baja: el equipo está casi sin gas.";
  }
  return { desvPct: d, banda, perdida, contaminado, esperado, medido, texto };
};

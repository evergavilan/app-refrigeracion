// =====================================================
// PANTALLA "HERRAMIENTAS": buscador, favoritos y categorías.
// Solo enlaza a pantallas existentes (Router.go).
// =====================================================

const HerramientasMenu = {

  KEY_FAV: "hvac_favoritos",
  filtro: "todas",     // "todas" | "favoritas"
  busqueda: "",

  CATEGORIAS: [
    { titulo: "Diagnóstico", items: [
      { ruta: "pt",           icono: "🌡️", nombre: "Tabla presión / temperatura", desc: "Presión y temperatura por gas" },
      { ruta: "shsc",         icono: "❄️", nombre: "Recalentamiento y subenfriamiento", desc: "SH y SC: cómo medirlos y leerlos" },
      { ruta: "mas30",        icono: "⚖️", nombre: "Ley del +30", desc: "Referencia de succión en frío" },
      { ruta: "amp",          icono: "⚡", nombre: "Amperaje", desc: "Consumo del compresor frente a la placa" },
      { ruta: "capacitor",    icono: "🔋", nombre: "Capacitor", desc: "Medición y criterio de reemplazo" },
      { ruta: "ntc",          icono: "📡", nombre: "Sensores NTC", desc: "Verificación de sensores de temperatura" },
      { ruta: "relay",        icono: "🔴", nombre: "Relé / PTC", desc: "Verificación de relés y arranque" },
      { ruta: "resistencias", icono: "🌀", nombre: "Resistencias", desc: "Calefactoras y de deshielo" },
      { ruta: "temp",         icono: "🌡️", nombre: "Temperatura", desc: "Medición de temperaturas en el equipo" },
      { ruta: "ruidos",       icono: "🔊", nombre: "¿Qué ruido hace?", desc: "Ruidos típicos y su causa" },
      { ruta: "split",        icono: "🏠", nombre: "Split", desc: "Diagnóstico de equipos split" },
      { ruta: "ciclica",      icono: "🔁", nombre: "Cíclica", desc: "Diagnóstico de heladeras cíclicas" },
      { ruta: "nofrost",      icono: "🧊", nombre: "No Frost", desc: "Diagnóstico de heladeras No Frost" },
      { ruta: "comercial",    icono: "🏪", nombre: "Comercial", desc: "Diagnóstico de equipos comerciales" }
    ]},
    { titulo: "Cálculos", items: [
      { ruta: "calc",         icono: "🧮", nombre: "Calculadoras", desc: "Delta T, carga de gas y conversor de potencia", nuevo: true },
      { ruta: "btu",          icono: "📐", nombre: "BTU / capacidad", desc: "Capacidad necesaria del ambiente" },
      { ruta: "caneria",      icono: "🔧", nombre: "Cañerías", desc: "Caños y tuercas por capacidad", nuevo: true },
      { ruta: "presupuesto",  icono: "🧾", nombre: "Presupuesto", desc: "Armado de presupuesto" }
    ]},
    { titulo: "Proveedores", items: [
      { ruta: "ext-ayp", url: "https://www.refrigeracionayp.com/catalogo", icono: "🛒", nombre: "Catálogo A&P Refrigeración", desc: "Repuestos y kits de instalación", externo: true }
    ]},
    { titulo: "Refrigerantes y seguridad", items: [
      { ruta: "gases",        icono: "⚗️", nombre: "Gases refrigerantes", desc: "Recargar o recuperar, según la mezcla", nuevo: true },
      { ruta: "vacio",        icono: "🔬", nombre: "Vacío y carga", desc: "Procedimiento paso a paso con timers" },
      { ruta: "seguridad",    icono: "🛡️", nombre: "Seguridad", desc: "Antes de trabajar, leé esto" },
      { ruta: "referencias",  icono: "📚", nombre: "Referencias", desc: "Circuitos y diagramas" },
      { ruta: "instalacion",  icono: "🛠️", nombre: "Instalación", desc: "Pasos de instalación" }
    ]}
  ],

  _norm(t) {
    return (t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  },

  favoritos() {
    try { return JSON.parse(localStorage.getItem(this.KEY_FAV) || "[]"); } catch { return []; }
  },

  guardarFavoritos(lista) {
    localStorage.setItem(this.KEY_FAV, JSON.stringify(lista));
  },

  toggleFavorito(ruta) {
    const fav = this.favoritos();
    const i = fav.indexOf(ruta);
    if (i >= 0) fav.splice(i, 1); else fav.push(ruta);
    this.guardarFavoritos(fav);
  },

  // Items que pasan el filtro de favoritas y la búsqueda
  _filtrados() {
    const fav = this.favoritos();
    const q = this._norm(this.busqueda.trim());
    return this.CATEGORIAS.map(c => ({
      titulo: c.titulo,
      items: c.items.filter(it => {
        if (this.filtro === "favoritas" && !fav.includes(it.ruta)) return false;
        if (!q) return true;
        return this._norm(it.nombre).includes(q) || this._norm(it.desc).includes(q);
      })
    })).filter(c => c.items.length > 0);
  },

  // Abre una herramienta interna con el router, o un enlace externo en pestaña nueva
  _abrir(b) {
    if (b.dataset.url) window.open(b.dataset.url, "_blank", "noopener");
    else Router.go(b.dataset.ir);
  },

  _itemHTML(it, esFav) {
    return `
      <div class="hf-item" data-ruta="${it.ruta}">
        <button class="hf-main" data-ir="${it.ruta}" ${it.url ? `data-url="${it.url}"` : ""}>
          <span class="hf-ico">${it.icono}</span>
          <span class="hf-texto">
            <span class="hf-nombre">${it.nombre}${it.nuevo ? ' <span class="hf-nuevo">NUEVO</span>' : ""}</span>
            <span class="hf-desc">${it.desc}</span>
          </span>
          <span class="hf-flecha">${it.url ? "↗" : "›"}</span>
        </button>
        <button class="hf-star ${esFav ? "activo" : ""}" data-fav="${it.ruta}" aria-label="Favorita">${esFav ? "★" : "☆"}</button>
      </div>`;
  },

  _html() {
    const fav = this.favoritos();
    const grupos = this._filtrados();
    const cuerpo = grupos.length
      ? grupos.map(c => `
          <div class="hf-titulo">${c.titulo}</div>
          ${c.items.map(it => this._itemHTML(it, fav.includes(it.ruta))).join("")}`).join("")
      : `<div class="hf-vacio">${this.filtro === "favoritas" && !fav.length
          ? "Todavía no marcaste favoritas. Tocá la ☆ de una herramienta."
          : "No encontré herramientas con ese nombre."}</div>`;
    return `
<div class="hf-wrap">
  <div class="hf-header">
    <button class="hf-volver" id="hfVolver" aria-label="Volver">←</button>
    <div>
      <div class="hf-h1">Herramientas técnicas</div>
      <div class="hf-sub">Consultá, calculá y guardá tus favoritas.</div>
    </div>
    <button class="btn-tema" id="toggleTemaHf" aria-label="Cambiar tema" style="margin-left:auto;">${Tema.iconoInicial()}</button>
  </div>
  <input id="hfBuscar" class="hf-buscar" type="search" placeholder="Buscar herramienta…" value="${this.busqueda.replace(/"/g, "&quot;")}" />
  <div class="hf-filtros">
    <button class="hf-pill ${this.filtro === "todas" ? "activo" : ""}" data-filtro="todas">Todas</button>
    <button class="hf-pill ${this.filtro === "favoritas" ? "activo" : ""}" data-filtro="favoritas">★ Favoritas</button>
  </div>
  ${cuerpo}
</div>`;
  },

  render() {
    const app = document.getElementById("app");
    if (!app) return;
    app.innerHTML = this._html();
    this._bind();
  },

  // Favoritos en el inicio: usa el mismo ítem que la pantalla de herramientas
  pintarFavoritosHome() {
    const el = document.getElementById("homeFavoritos");
    if (!el) return;
    const fav = this.favoritos();
    const todos = this.CATEGORIAS.flatMap(c => c.items);
    const items = fav.map(r => todos.find(it => it.ruta === r)).filter(Boolean);
    if (!items.length) {
      el.innerHTML = `
        <div class="hf-vacio" style="padding:14px 6px;">Todavía no tenés favoritas. Tocá ☆ en cualquier herramienta.</div>
        <button class="home-ver-todas" id="homeIrHerramientas" style="padding:0 0 4px;">Elegir favoritas ›</button>`;
    } else {
      el.innerHTML = items.map(it => this._itemHTML(it, true)).join("");
    }
    document.getElementById("homeIrHerramientas")?.addEventListener("click", () => Router.go("herramientas"));
    el.querySelectorAll("[data-ir]").forEach(b => b.addEventListener("click", () => this._abrir(b)));
    el.querySelectorAll("[data-fav]").forEach(b => b.addEventListener("click", e => {
      e.stopPropagation();
      this.toggleFavorito(b.dataset.fav);
      this.pintarFavoritosHome();
    }));
  },

  _bind() {
    const repintar = () => this.render();
    document.getElementById("hfVolver")?.addEventListener("click", () => Router.go("home"));
    document.getElementById("toggleTemaHf")?.addEventListener("click", () => Tema.toggle());
    const buscar = document.getElementById("hfBuscar");
    buscar?.addEventListener("input", e => {
      this.busqueda = e.target.value;
      const pos = e.target.selectionStart;
      this.render();
      const nuevo = document.getElementById("hfBuscar");
      nuevo?.focus(); nuevo?.setSelectionRange(pos, pos);
    });
    document.querySelectorAll("[data-filtro]").forEach(b =>
      b.addEventListener("click", () => { this.filtro = b.dataset.filtro; repintar(); }));
    document.querySelectorAll("[data-ir]").forEach(b =>
      b.addEventListener("click", () => this._abrir(b)));
    document.querySelectorAll("[data-fav]").forEach(b =>
      b.addEventListener("click", e => {
        e.stopPropagation();
        this.toggleFavorito(b.dataset.fav);
        repintar();
      }));
  }
};

window.HerramientasMenu = HerramientasMenu;

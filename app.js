// =====================================================
// HVAC PRO ARGENTINA
// CORE/APP.JS
// =====================================================

// =====================================================
// ROUTER — historial del navegador con #hash
// =====================================================

const Router = {

  routes: {
    "home":       ()      => HVACApp.renderHome(),
    "herramientas": () => HerramientasMenu.render(),
    "split":      ()      => SplitPRO.render(),
    "ciclica":    ()      => CiclicaPRO.render(),
    "nofrost":    ()      => NoFrostPRO.render(),
    "comercial":  ()      => ComercialPRO.render(),
    "referencias":()      => ReferenciasHVAC.render(),
"amp": () => FuncionesTecnicas.render("amp"),
"capacitor": () => FuncionesTecnicas.render("capacitor"),
"temp": () => FuncionesTecnicas.render("temp"),
"pt": () => FuncionesTecnicas.render("pt"),
"shsc": () => FuncionesTecnicas.render("shsc"),
"ntc": () => FuncionesTecnicas.render("ntc"),
"calc": () => FuncionesTecnicas.render("calc"),
"gases": () => FuncionesTecnicas.render("gases"),
"caneria": () => FuncionesTecnicas.render("caneria"),
"relay": () => FuncionesTecnicas.render("relay"),
"resistencias": () => FuncionesTecnicas.render("resistencias"),
    "mas30":     () => FuncionesTecnicas.render("mas30"),
    "historial":  ()      => Historial.render(),
    "dx-historial": ()    => DxHistorial.render(),
    "seguridad":  ()      => SeguridadPRO.render(),
    "ruidos":     ()      => RuidosDx.render(),
    "instalacion":()      => InstalacionDx.render(),
"btu": () => BTUCalc.render(),
"heladera-temp": () => HeladeraTempDx.render(),
"vacio": () => VacioCarga.render(),
"presupuesto": () => PresupuestoPRO.render(),
"novedades": () => Novedades.render(),
// dev-tools eliminado
  },

  go(route) {
    history.pushState({ route }, "", `#${route}`);
    this.render(route);
  },

  back() {
    history.back();
  },

  render(route) {
    const handler = this.routes[route] || this.routes["home"];
    document.body.classList.toggle("pantalla-inicio", route === "home");
    // Esperar a que la pantalla termine de dibujarse (algunas son async)
    // antes de insertar la guía del Mentor; si no, la sobrescriben.
    const FT_ROUTES = ["amp","capacitor","temp","pt","shsc","ntc","calc","gases","caneria","relay","resistencias","mas30"];
    Promise.resolve(handler()).then(() => {
      // Funciones Técnicas gestiona su propia guía (cambia con pestaña y subpestaña)
      if (!FT_ROUTES.includes(route)) Mentor.insertarGuia(route);
    });
  },

  init() {
    // Botón atrás nativo del celular
    window.addEventListener("popstate", e => {
      const route = e.state?.route || "home";
      this.render(route);
    });

    // Cargar ruta inicial desde el hash si existe
    const initial = location.hash.replace("#", "") || "home";
    this.render(initial);
  }

};

// =====================================================
// APP
// =====================================================

const HVACApp = {

  currentModule: null,

  // ===================================================
  // INIT — carga datos JSON antes de renderizar
  // ===================================================

  async init() {

    console.log(`✅ ${APP_CONFIG.name} v${APP_CONFIG.version}`);

    // Inicializar Mentor (carga async el JSON, no bloquea el primer render)
    Mentor.init();

    // Inicializar Novedades — esperamos a que cargue ANTES de pintar
    // el home por primera vez, así el tag de versión aparece de entrada
    if (typeof Novedades !== "undefined") {
      await Novedades.init();
    }

    // Inicializar MarcaDx (carga config de marcas y códigos de error)
    MarcaDx.init();

    // ═══════════════════════════════════════════════
    // Cargar funciones-tecnicas.json (tablas ASHRAE + rangos SH/SC)
    // ═══════════════════════════════════════════════
    try {
      const res = await fetch('./funciones-tecnicas.json');
      if (res.ok) {
        window.FuncionesTecnicasJSON = await res.json();
        console.log('✓ Funciones técnicas cargadas (ASHRAE 2023 + Rangos dinámicos)');
      } else {
        console.warn('⚠️ No se pudo cargar funciones-tecnicas.json');
      }
    } catch (e) {
      console.error('✗ Error cargando funciones-tecnicas.json:', e);
    }

    // Logger de errores en producción
    this._initErrorLogger();

    Router.init();

  },

  // ===================================================
  // ERROR LOGGER — guarda errores para debug remoto
  // ===================================================

  _initErrorLogger() {
    window.onerror = (msg, src, line, col, err) => {
      try {
        const errors = JSON.parse(localStorage.getItem("hvac_errors") || "[]");
        errors.push({
          msg,
          src: src?.split("/").pop(), // solo el nombre del archivo
          line,
          date: new Date().toISOString()
        });
        // Guardar solo los últimos 10 errores
        localStorage.setItem("hvac_errors", JSON.stringify(errors.slice(-10)));
        if (APP_CONFIG.debug) console.error("[HVAC Error]", msg, src, line);
      } catch(_) {}
    };
  },

  // ===================================================
  // HOME
  // ===================================================

  renderHome() {

    const app = document.getElementById("app");
    if (!app) return;

    app.innerHTML = `

<!-- ═══════════════════════════════════════════════ -->
<!-- HEADER                                          -->
<!-- ═══════════════════════════════════════════════ -->

<div class="home-header">
  <div class="home-header-left">
    <img src="./icon-192.png" class="home-logo" alt="Ever PRO"/>
    <div>
      <div class="home-app-name">EVER <span>SCANNER</span></div>
      <div class="home-app-sub">HVAC PRO ARGENTINA</div>
    </div>
  </div>
  <div class="home-header-right">
    <div class="home-status-pill">
      <span class="home-status-dot"></span>
      <span>Listo</span>
    </div>
    ${typeof Novedades !== "undefined" ? Novedades.renderBadgeHome() : ""}
  </div>
</div>

<!-- ═══════════════════════════════════════════════ -->
<!-- DIAGNÓSTICO PRO — sección principal             -->
<!-- ═══════════════════════════════════════════════ -->

<div class="home-tema-row"><button class="btn-tema" id="toggleTema" aria-label="Cambiar tema">☀️</button></div>
<div class="home-section-label">DIAGNÓSTICO PRO</div>

<div class="home-dx-grid">

  <button class="home-dx-card home-dx-split"   id="openSplit">
    <span class="home-dx-ico">❄️</span>
    <span class="home-dx-name">Split</span>
    <span class="home-dx-sub">Aire acondicionado</span>
  </button>

  <button class="home-dx-card home-dx-ciclica"  id="openCiclica">
    <span class="home-dx-ico">🧊</span>
    <span class="home-dx-name">Cíclica</span>
    <span class="home-dx-sub">Heladera doméstica</span>
  </button>

  <button class="home-dx-card home-dx-nofrost"  id="openNoFrost">
    <span class="home-dx-ico">🌬️</span>
    <span class="home-dx-name">No Frost</span>
    <span class="home-dx-sub">Con deshielo auto</span>
  </button>

  <button class="home-dx-card home-dx-comercial" id="openComercial">
    <span class="home-dx-ico">🏭</span>
    <span class="home-dx-name">Comercial</span>
    <span class="home-dx-sub">Refrigeración comercial</span>
  </button>

</div>

<!-- ═════════════════════════════════════
<!-- FAVORITOS                                       -->
<!-- ═════════════════════════════════════ -->

<div class="home-section-label">FAVORITOS</div>
<button class="home-ver-todas" id="openHerramientas">Ver todas ›</button>
<div id="homeFavoritos" class="home-fav-wrap"></div>

<!-- ═══════════════════════════════════════════════ -->
<!-- CONTACTO                                        -->
<!-- ═══════════════════════════════════════════════ -->

<a href="https://wa.me/541168495693" target="_blank" class="home-contact-card">
  <img src="./logo-dyf.webp" class="home-contact-logo" alt="D&F"/>
  <div class="home-contact-info">
    <div class="home-contact-label">¿Necesitás servicio técnico?</div>
    <div class="home-contact-tel">📲 +54 11 6849 5693</div>
  </div>
  <span class="home-contact-arrow">›</span>
</a>

<div style="height:32px;"></div>

`;

    this.bindHomeEvents();

  },

  // ===================================================
  // EVENTS — todos los listeners en un solo lugar
  // ===================================================

  bindHomeEvents() {

    const nav = (route) => () => Router.go(route);
    if (typeof HerramientasMenu !== "undefined") HerramientasMenu.pintarFavoritosHome();

    const bindings = {
      // Diagnóstico PRO
      "openSplit":         nav("split"),
      "openCiclica":       nav("ciclica"),
      "openNoFrost":       nav("nofrost"),
      "openComercial":     nav("comercial"),
      // Herramientas (nueva barra)
      "openPT":            nav("pt"),
      "openPSI":           nav("shsc"),
      "openMas30":         nav("mas30"),
      "openAMP":           nav("amp"),
      "openCapacitor":     nav("capacitor"),
      "openNTC":           nav("ntc"),
      "openTemp":          nav("temp"),
      "openGases":         nav("gases"),
      "openCaneria":       nav("caneria"),
      "openCalc":          nav("calc"),
      "openBTU":           nav("btu"),
      "openRelay":         nav("relay"),
      "openResistencias":  nav("resistencias"),
      "openReferencias":   nav("referencias"),
      "openElectricas":    nav("referencias"),
      // Utilidades
      "openVacio":          nav("vacio"),
      "openSeguridad":     nav("seguridad"),
      "openRuidos":        nav("ruidos"),
      "openInstalacion":   nav("instalacion"),
      "openHistorialHome": nav("historial"),
      "openCatalogoAyP":    () => window.open("https://www.refrigeracionayp.com", "_blank"),
      "openPreciosCAR":     () => window.open("https://www.camaraargentinaderefrigeracion.com/precios-sugeridos-2019-2020", "_blank"),
      "openNovedades":      nav("novedades"),
      "openHerramientas":   nav("herramientas"),
      "toggleTema":         () => Tema.toggle(),
      // openDevTools eliminado
      // Legacy
      "openQuick":         nav("referencias"),
      "openReferences":    nav("referencias")
    };

    Object.entries(bindings).forEach(([id, handler]) => {
      document.getElementById(id)?.addEventListener("click", handler);
    });

  }

};

// =====================================================
// START
// =====================================================

document.addEventListener("DOMContentLoaded", () => {
  HVACApp.init();
});

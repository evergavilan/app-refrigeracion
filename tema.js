// =====================================================
// TEMA: oscuro (por defecto) o claro. Se guarda en el celular.
// En claro se invierte la página y se vuelven a invertir imágenes
// e íconos, así todas las pantallas cambian sin reescribir estilos.
// =====================================================
const Tema = {
  KEY: "hvac_tema",

  esClaro() {
    return document.documentElement.classList.contains("tema-claro");
  },

  aplicar(claro) {
    document.documentElement.classList.toggle("tema-claro", claro);
    localStorage.setItem(this.KEY, claro ? "claro" : "oscuro");
    document.querySelectorAll(".btn-tema").forEach(b => {
      b.textContent = claro ? "🌙" : "☀️";
      b.setAttribute("aria-label", claro ? "Usar modo oscuro" : "Usar modo claro");
    });
  },

  toggle() {
    this.aplicar(!this.esClaro());
  },

  iconoInicial() {
    return this.esClaro() ? "🌙" : "☀️";
  }
};

// Aplicar el tema guardado apenas carga la página
Tema.aplicar(localStorage.getItem(Tema.KEY) === "claro");
window.Tema = Tema;

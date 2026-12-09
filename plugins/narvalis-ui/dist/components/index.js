import { jsx } from "preact/jsx-runtime"

// Paneles plegables: convierte el título de cada panel lateral en un botón
// para plegarlo o desplegarlo. El estado se guarda en localStorage, así que
// se mantiene al navegar y al volver otro día a la web.
// Los paneles y su estado inicial (si el visitante aún no ha elegido):
//   .graph     → plegado
//   .backlinks → desplegado

const script = `
const PANELES = [
  { selector: ".graph", clave: "grafo", plegadoPorDefecto: true },
  { selector: ".backlinks", clave: "retroenlaces", plegadoPorDefecto: false },
]

const FLECHA = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="fold"><polyline points="6 9 12 15 18 9"></polyline></svg>'

const clave = (p) => "narvalis-panel-" + p.clave

function aplicar(panel, titulo, plegado) {
  panel.classList.toggle("panel-plegado", plegado)
  titulo.setAttribute("aria-expanded", String(!plegado))
}

// En cada carga o navegación: marcar los títulos y aplicar el estado guardado.
// Se repite siempre (no se salta nada), porque la navegación sin recarga
// puede conservar o sustituir los paneles.
function preparar() {
  for (const p of PANELES) {
    for (const panel of document.querySelectorAll(p.selector)) {
      const titulo = panel.querySelector(":scope > h3")
      if (!titulo) continue
      titulo.dataset.plegable = "1"
      // misma flecha que la tabla de contenidos
      if (!titulo.querySelector("svg.fold")) {
        titulo.insertAdjacentHTML("beforeend", FLECHA)
      }
      titulo.setAttribute("role", "button")
      titulo.setAttribute("tabindex", "0")
      const guardado = localStorage.getItem(clave(p))
      aplicar(panel, titulo, guardado === null ? p.plegadoPorDefecto : guardado === "1")
    }
  }
}

function alternar(titulo) {
  const p = PANELES.find((p) => titulo.parentElement?.matches(p.selector))
  if (!p) return
  const panel = titulo.parentElement
  const plegado = !panel.classList.contains("panel-plegado")
  aplicar(panel, titulo, plegado)
  localStorage.setItem(clave(p), plegado ? "1" : "0")
  // el grafo se dibuja con el tamaño de su contenedor: redibujar al abrirlo
  if (!plegado) window.dispatchEvent(new Event("resize"))
}

// Un único detector para toda la página: sobrevive a la navegación sin recarga.
if (!window.__narvalisPaneles) {
  window.__narvalisPaneles = true
  document.addEventListener("click", (e) => {
    const t = e.target.closest?.("h3[data-plegable]")
    if (t) alternar(t)
  })
  document.addEventListener("keydown", (e) => {
    const t = e.target.closest?.("h3[data-plegable]")
    if (t && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); alternar(t) }
  })
}

document.addEventListener("nav", preparar)
preparar()
`

const css = `
.graph > h3[data-plegable],
.backlinks > h3[data-plegable] {
  cursor: pointer;
  user-select: none;
  display: flex;
  align-items: center;
  margin: 0;
}
h3[data-plegable] > svg.fold {
  flex-shrink: 0;
  opacity: 0.8;
  margin-left: 0.5rem;
  transition: transform 0.3s;
}
.panel-plegado > h3[data-plegable] > svg.fold {
  transform: rotate(-90deg);
}
.panel-plegado > :not(h3) {
  display: none !important;
}
.panel-plegado-ancla { display: none; }
`

export const PanelesPlegables = () => {
  const Component = () => jsx("span", { class: "panel-plegado-ancla", "aria-hidden": "true" })
  Component.afterDOMLoaded = script
  Component.css = css
  return Component
}

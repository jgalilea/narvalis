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

// Índice del mundo: pulsar el nombre de una carpeta que tiene nota propia
// (Notia/Notia.md, Ferales/Ferales.md…) abre esa nota; si no la tiene
// (Atlas, Introducción…), solo se pliega o despliega. La flecha siempre pliega.
let notasCarpeta = null
async function cargarNotasCarpeta() {
  if (notasCarpeta) return notasCarpeta
  const datos = await fetchData
  const contenido = datos.content || datos
  notasCarpeta = new Set(
    Object.entries(contenido)
      .filter(([slug, e]) => slug.endsWith("/index") && e.filePath && e.filePath !== "index.md" && !e.filePath.endsWith("/index.md"))
      .map(([slug]) => slug),
  )
  return notasCarpeta
}
if (!window.__narvalisCarpetas) {
  window.__narvalisCarpetas = true
  document.addEventListener("click", async (e) => {
    const fila = e.target.closest?.(".explorer .folder-container")
    if (!fila || e.target.closest(".folder-icon") || e.ctrlKey || e.metaKey || e.shiftKey) return
    const slug = fila.dataset.folderpath
    if (!slug || !notasCarpeta?.has(slug)) return
    e.preventDefault()
    e.stopPropagation()
    const url = new URL((document.body.dataset.basepath || "") + "/" + slug.replace(/index$/, ""), location.origin)
    if (window.spaNavigate) window.spaNavigate(url)
    else location.href = url.href
  }, true)
}

// Tablas generadas (bases): el plugin solo trae textos en inglés.
function traducirBases() {
  for (const el of document.querySelectorAll(".bases-view-meta")) {
    const m = el.textContent.match(/^Showing (\\d+) of (\\d+) entries$/)
    if (m) el.textContent = m[1] === m[2] ? m[2] + (m[2] === "1" ? " entrada" : " entradas") : m[1] + " de " + m[2] + " entradas"
  }
  for (const el of document.querySelectorAll(".bases-table-group-label")) {
    if (el.textContent.trim() === "None") el.textContent = "Sin valor"
  }
}

document.addEventListener("nav", () => { preparar(); traducirBases(); cargarNotasCarpeta() })
preparar()
traducirBases()
cargarNotasCarpeta()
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

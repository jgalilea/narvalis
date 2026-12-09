import { jsx } from "preact/jsx-runtime"

// Ficha de Narvalis: entradilla (description) y panel de datos bajo el título,
// generados desde el frontmatter de la nota. Una sola fuente de datos: lo que
// aquí se ve no se repite en el cuerpo de la nota.

const h = (tag, props, ...children) =>
  jsx(tag, { ...(props || {}), children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) })

// ---------- rutas y enlaces ----------
const baseName = (p) => (p || "").split("/").pop().replace(/\.md$/, "")
const linkName = (v) => {
  if (typeof v !== "string") return null
  const m = v.match(/^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]$/)
  return m ? m[1].trim() : null
}
const linkText = (v) => {
  const m = typeof v === "string" && v.match(/^\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|([^\]]*))?\]\]$/)
  return m ? (m[2] || m[1]).trim() : v
}
function relativo(actual, destino) {
  const raiz = actual.split("/").filter(Boolean).slice(0, -1).map(() => "..").join("/") || "."
  let t = destino === "index" ? "" : destino.endsWith("/index") ? destino.slice(0, -5) : destino
  return (raiz + "/" + t).replace(/\/{2,}/g, "/")
}

let cacheFiles = null
let cacheIndice = null
function indice(allFiles) {
  if (cacheFiles === allFiles && cacheIndice) return cacheIndice
  const porNombre = new Map()
  for (const f of allFiles) {
    if (!f.slug || !f.frontmatter) continue
    const nombre = baseName(f.relativePath || f.filePath)
    if (!nombre) continue
    if (!porNombre.has(nombre)) porNombre.set(nombre, f)
    for (const a of f.frontmatter.aliases || []) if (!porNombre.has(a)) porNombre.set(a, f)
  }
  cacheFiles = allFiles
  cacheIndice = { porNombre }
  return cacheIndice
}

function enlace(valor, ctx, texto) {
  const nombre = linkName(valor)
  if (!nombre) return String(valor)
  const f = ctx.idx.porNombre.get(nombre)
  const visible = texto || linkText(valor)
  if (!f) return h("span", { class: "ficha-roto" }, visible)
  return h("a", { href: relativo(ctx.slug, f.slug), class: "internal internal-link", "data-slug": f.slug }, visible)
}

// texto con [[enlaces]] dentro
function conEnlaces(texto, ctx) {
  if (typeof texto !== "string") return String(texto)
  const partes = []
  let ultimo = 0
  for (const m of texto.matchAll(/\[\[[^\]]+\]\]/g)) {
    if (m.index > ultimo) partes.push(texto.slice(ultimo, m.index))
    partes.push(enlace(m[0], ctx))
    ultimo = m.index + m[0].length
  }
  if (ultimo < texto.length) partes.push(texto.slice(ultimo))
  return partes
}

const lista = (v) => (Array.isArray(v) ? v : v === undefined || v === null || v === "" ? [] : [v])
function enlaces(v, ctx) {
  const items = lista(v)
  const out = []
  items.forEach((x, i) => {
    if (i) out.push(", ")
    out.push(linkName(x) ? enlace(x, ctx) : String(x))
  })
  return out
}

// ---------- formatos ----------
function poblacion(n) {
  if (typeof n !== "number") return null
  if (n >= 1e6) {
    const m = Math.round((n / 1e6) * 10) / 10
    return { cifra: String(m).replace(".", ","), unidad: m === 1 ? "millón" : "millones" }
  }
  return { cifra: n.toLocaleString("es-ES", { useGrouping: true }).replace(/,/g, "."), unidad: "habitantes" }
}
const pct = (a, b) => {
  const p = (a / b) * 100
  return (p < 1 ? p.toFixed(1) : Math.round(p).toString()).replace(".", ",") + " %"
}
const anio = (v) => (v === undefined || v === null || v === "" ? null : `${v} A.F.`)

function claseTipoPostura(p) {
  const s = String(p || "")
  if (s.startsWith("Ferales")) return "ferales"
  if (s.startsWith("Mixta")) return "mixta"
  if (s.startsWith("Mecánica")) return "mecanica"
  return "otra"
}
function postura(p) {
  if (!p) return null
  const m = String(p).match(/^(.*?)\s*\((.*)\)$/)
  const base = m ? m[1] : String(p)
  return h("span", { class: `ficha-postura ficha-postura--${claseTipoPostura(p)}` },
    h("span", { class: "ficha-postura-punto", "aria-hidden": "true" }),
    base,
    m ? h("span", { class: "ficha-postura-matiz" }, m[2]) : null)
}

const NIVELES = ["Bajo", "Medio-bajo", "Medio", "Medio-alto", "Alto", "Muy alto"]
function desarrollo(d) {
  if (!d) return null
  const n = NIVELES.indexOf(d) + 1
  if (n === 0) return String(d)
  return h("span", { class: "ficha-desarrollo", title: `Desarrollo: ${d}` },
    h("span", { class: "ficha-medidor", "aria-hidden": "true" },
      NIVELES.map((_, i) => h("span", { class: i < n ? "lleno" : "" }))),
    h("span", { class: "ficha-desarrollo-texto" }, d))
}

const GLIFOS = {
  fuego: "M8 1.5c.6 2.2 3.6 3.9 3.6 7.4A3.6 3.6 0 0 1 8 12.6a3.6 3.6 0 0 1-3.6-3.7c0-1.6.8-2.6 1.6-3.4.1 1.1.6 1.9 1.3 2.2C7 5.9 7.4 3.4 8 1.5Z",
  agua: "M8 1.8c2.2 3 4 5.3 4 7.6a4 4 0 0 1-8 0c0-2.3 1.8-4.6 4-7.6Z",
  tierra: "M1.5 12.8 5.6 5l2.6 4.2 1.7-2.6 4.6 6.2Z",
  viento: "M2 5.5h7.2a1.9 1.9 0 1 0-1.8-2.4M2 8.5h10.3a2 2 0 1 1-1.9 2.6M2 11.2h5",
  fisicos: "M4 2.5 6.4 13.5M7.8 2 10 13.2M11.6 2.8l1.6 9.4",
  pocos: "M3 8h10",
}
function glifoDe(nombre) {
  const s = nombre.toLowerCase()
  if (s.startsWith("fuego")) return "fuego"
  if (s.startsWith("agua")) return "agua"
  if (s.startsWith("tierra")) return "tierra"
  if (s.startsWith("viento")) return "viento"
  if (s.startsWith("físic") || s.startsWith("fisic")) return "fisicos"
  return "pocos"
}
function ferales(v) {
  const items = lista(v)
  if (!items.length) return null
  return h("span", { class: "ficha-ferales" },
    items.map((x) => {
      const g = glifoDe(String(x))
      const m = String(x).match(/^(.*?)\s*\((.*)\)$/)
      const trazo = g === "viento" || g === "fisicos" || g === "pocos"
      return h("span", { class: `ficha-feral ficha-feral--${g}` },
        h("svg", { viewBox: "0 0 16 16", width: "14", height: "14", "aria-hidden": "true" },
          h("path", trazo
            ? { d: GLIFOS[g], fill: "none", stroke: "currentColor", "stroke-width": "1.6", "stroke-linecap": "round" }
            : { d: GLIFOS[g], fill: "currentColor" })),
        m ? m[1] : String(x),
        m ? h("span", { class: "ficha-feral-matiz" }, m[2]) : null)
    }))
}

// ---------- datos por tipo ----------
const ETIQUETA = {
  continente: "Continente", "región": "Región", asentamiento: "Asentamiento", lugar: "Lugar",
  "organización": "Organización", "religión": "Religión", personaje: "Personaje", conflicto: "Conflicto",
  suceso: "Suceso", "tradición": "Tradición", feral: "Feral", objeto: "Objeto", documento: "Documento",
  concepto: "Concepto", "término": "Término", "guía": "Guía",
}

// [clave, etiqueta, formato]
const CAMPOS = {
  "región": [["idioma_real", "Lengua"], ["gobierno", "Gobierno"], ["religion", "Religión", "enlaces"], ["capital", "Capital", "enlaces"]],
  asentamiento: [["postura", "Postura", "postura"], ["gobierno", "Gobierno"], ["religion", "Religión", "enlaces"], ["conocida_por", "Conocida por"]],
  lugar: [["clase", "Qué es"], ["control", "Bajo control de", "enlaces"]],
  "organización": [["clase", "Qué es"], ["sede", "Sede", "enlaces"], ["ambito", "Ámbito"], ["religion", "Religión", "enlaces"],
    ["postura", "Postura", "postura"], ["fundacion", "Fundación", "anio"], ["lider", "Líder", "enlaces"],
    ["aliados", "Aliados", "enlaces"], ["rivales", "Rivales", "enlaces"]],
  "religión": [["sede", "Sede", "enlaces"], ["ambito", "Ámbito"], ["postura", "Postura", "postura"],
    ["fundacion", "Fundación", "anio"], ["rivales", "Rivales", "enlaces"]],
  personaje: [["oficio", "Oficio"], ["afiliacion", "Afiliación", "enlaces"], ["vinculo", "Vínculo", "enlaces"], ["feral", "Feral"]],
  conflicto: [["inicio", "Desde", "anio"], ["fin", "Hasta", "anio"], ["situacion", "Situación"],
    ["lugar", "Dónde", "enlaces"], ["bandos", "Bandos", "enlaces"]],
  suceso: [["anio", "Año", "anio"], ["lugar", "Dónde", "enlaces"], ["bandos", "Partes", "enlaces"], ["resultado", "Resultado"]],
  "tradición": [["ambito", "Ámbito"], ["religion", "Religión", "enlaces"], ["anio", "Fecha"]],
  feral: [["categoria", "Categoría"], ["tamano", "Tamaño"], ["rareza", "Rareza"], ["habitat", "Hábitat"]],
  objeto: [["clase", "Qué es"], ["origen", "Origen"]],
  documento: [["autor", "Autor", "enlaces"], ["anio", "Año", "anio"], ["idioma", "Lengua"]],
}

function valor(fm, clave, formato, ctx) {
  const v = fm[clave]
  if (v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)) return null
  switch (formato) {
    case "enlaces": return enlaces(v, ctx)
    case "postura": return postura(v)
    case "anio": return anio(v)
    default: return conEnlaces(String(v), ctx)
  }
}

const dato = (etiqueta, contenido, extra) =>
  contenido === null || contenido === undefined ? null
    : h("div", { class: "ficha-dato" + (extra ? " " + extra : "") }, h("dt", null, etiqueta), h("dd", null, contenido))

function datoPoblacion(n, nota) {
  const p = poblacion(n)
  if (!p) return null
  return dato("Población", [
    h("span", { class: "ficha-cifra" }, p.cifra), " ", h("span", { class: "ficha-unidad" }, p.unidad),
    nota ? h("span", { class: "ficha-nota" }, nota) : null,
  ], "ficha-dato--poblacion")
}

function regionesDe(continente, allFiles) {
  return allFiles.filter((f) => f.frontmatter?.tipo === "región" && linkName(f.frontmatter.continente) === continente)
}

function barraPosturas(regiones) {
  const tot = { ferales: 0, mixta: 0, mecanica: 0 }
  let suma = 0
  for (const r of regiones) {
    const n = Number(r.frontmatter.poblacion) || 0
    const c = claseTipoPostura(r.frontmatter.postura)
    if (c in tot) { tot[c] += n; suma += n }
  }
  if (!suma) return null
  const nombres = { ferales: "Ferales", mixta: "Mixta", mecanica: "Mecánica Antigua" }
  const orden = ["ferales", "mixta", "mecanica"].filter((k) => tot[k] > 0)
  return h("div", { class: "ficha-reparto" },
    h("div", { class: "ficha-reparto-titulo" }, "Población por postura ante los Ferales"),
    h("div", { class: "ficha-reparto-barra", role: "img",
      "aria-label": orden.map((k) => `${nombres[k]} ${pct(tot[k], suma)}`).join(", ") },
      orden.map((k) => h("span", { class: `ficha-reparto--${k}`, style: `width:${(tot[k] / suma) * 100}%` }))),
    h("div", { class: "ficha-reparto-leyenda" },
      orden.map((k) => h("span", { class: `ficha-leyenda ficha-leyenda--${k}` },
        h("span", { class: "ficha-postura-punto", "aria-hidden": "true" }), `${nombres[k]} ${pct(tot[k], suma)}`))))
}

// notas que cuelgan de esta (lugares, organizaciones, personajes…)
function hijos(fm, nombre, allFiles) {
  const t = fm.tipo
  let filtro = null
  if (t === "región") filtro = (f) => linkName(f.frontmatter.region) === nombre
  else if (t === "continente")
    filtro = (f) => f.frontmatter.tipo !== "región" && linkName(f.frontmatter.continente) === nombre && !f.frontmatter.region
  else if (t === "religión")
    filtro = (f) => lista(f.frontmatter.religion).some((x) => linkName(x) === nombre) && f.frontmatter.tipo !== "región"
  else if (t === "asentamiento" || t === "lugar")
    filtro = (f) => lista(f.frontmatter.sede).some((x) => linkName(x) === nombre) || linkName(f.frontmatter.control) === nombre
  if (!filtro) return []
  return allFiles.filter((f) => f.frontmatter && f.frontmatter.tipo && baseName(f.relativePath || f.filePath) !== nombre && filtro(f))
}

const TITULO_HIJOS = {
  "región": (n) => `En ${n}`, continente: (n) => `En ${n}, fuera de sus regiones`,
  "religión": () => "Órdenes, escuelas y fiestas", asentamiento: () => "Con sede aquí", lugar: () => "Con sede aquí",
}

// ---------- componente ----------
const css = `
.ficha { margin: 0.2rem 0 1.8rem; }
.ficha-lead {
  font-family: var(--headerFont);
  font-style: italic;
  font-size: 1.2rem;
  line-height: 1.5;
  color: var(--darkgray);
  margin: 0.4rem 0 1rem;
  max-width: 48rem;
}
.ficha-panel {
  --ficha-ferales: #c0502a;
  --ficha-mixta: var(--tertiary);
  --ficha-mecanica: #4f6679;
  --ficha-agua: #3a7fb0;
  --ficha-fuego: #c9502a;
  --ficha-tierra: #8d6a3a;
  --ficha-viento: #4f9686;
  --ficha-fisicos: #8a5476;
  background: color-mix(in srgb, var(--lightgray) 24%, var(--light));
  border: 1px solid var(--lightgray);
  border-radius: 12px;
  padding: 0.9rem 1.2rem 1.1rem;
}
:root[saved-theme="dark"] .ficha-panel {
  --ficha-ferales: #e8825a;
  --ficha-mecanica: #9db4c8;
  --ficha-agua: #79b4dc;
  --ficha-fuego: #ef8a5d;
  --ficha-tierra: #c9a46b;
  --ficha-viento: #86c7b6;
  --ficha-fisicos: #c993b5;
  background: color-mix(in srgb, var(--lightgray) 35%, var(--light));
}
.ficha-cabecera {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.35rem 0.5rem;
  font-family: var(--bodyFont);
  font-size: 0.74rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.13em;
  color: var(--label, var(--gray));
}
.ficha-cabecera a.internal { font-weight: 700; color: var(--label, var(--gray)); }
.ficha-cabecera a.internal:hover { color: var(--secondary); }
.ficha-tipo { color: var(--secondary); }
.ficha-sep { opacity: 0.5; }
.ficha-borrador {
  margin-left: auto;
  border: 1px dashed var(--tertiary);
  color: var(--tertiary);
  border-radius: 999px;
  padding: 0.05rem 0.6rem;
  letter-spacing: 0.1em;
  font-size: 0.68rem;
  cursor: help;
}
.ficha-sola { display: flex; padding: 0 0 0.2rem; }
.ficha-sola .ficha-borrador { margin-left: 0; }
.ficha-datos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(10.5rem, 1fr));
  gap: 1rem 1.6rem;
  margin: 0.9rem 0 0;
}
.ficha-dato { min-width: 0; }
.ficha-dato dt {
  font-family: var(--bodyFont);
  font-size: 0.68rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.12em;
  color: var(--gray);
  margin: 0 0 0.3rem;
}
.ficha-dato dd {
  margin: 0;
  font-family: var(--headerFont);
  font-size: 1rem;
  line-height: 1.35;
  color: var(--dark);
}
.ficha-dato dd a.internal { font-weight: 600; }
.ficha-dato--poblacion dd { line-height: 1.1; }
.ficha-cifra { font-size: 1.85rem; font-weight: 700; letter-spacing: -0.02em; }
.ficha-unidad { font-size: 0.95rem; }
.ficha-nota { display: block; font-family: var(--bodyFont); font-size: 0.82rem; color: var(--gray); margin-top: 0.3rem; }
.ficha-postura {
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0.15rem 0.4rem;
  font-family: var(--bodyFont);
  font-size: 0.9rem;
  font-weight: 700;
  line-height: 1.2;
  padding: 0.2rem 0.7rem 0.2rem 0.55rem;
  border-radius: 999px;
  color: var(--pc);
  background: color-mix(in srgb, var(--pc) 13%, transparent);
  border: 1px solid color-mix(in srgb, var(--pc) 35%, transparent);
}
.ficha-postura--ferales, .ficha-leyenda--ferales { --pc: var(--ficha-ferales); }
.ficha-postura--mixta, .ficha-leyenda--mixta { --pc: var(--ficha-mixta); }
.ficha-postura--mecanica, .ficha-leyenda--mecanica { --pc: var(--ficha-mecanica); }
.ficha-postura--otra { --pc: var(--gray); }
.ficha-postura-punto { width: 0.5rem; height: 0.5rem; border-radius: 50%; background: var(--pc); flex-shrink: 0; }
.ficha-postura-matiz { font-weight: 500; opacity: 0.85; }
.ficha-postura-matiz::before { content: "· "; }
.ficha-desarrollo { display: inline-flex; flex-direction: column; gap: 0.35rem; }
.ficha-medidor { display: inline-flex; gap: 3px; }
.ficha-medidor > span { width: 1.05rem; height: 0.42rem; border-radius: 2px; background: var(--lightgray); }
.ficha-medidor > span.lleno { background: var(--tertiary); }
.ficha-desarrollo-texto { font-size: 0.95rem; }
.ficha-ferales { display: flex; flex-wrap: wrap; gap: 0.3rem; }
.ficha-feral {
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
  font-family: var(--bodyFont);
  font-size: 0.88rem;
  font-weight: 600;
  padding: 0.1rem 0.5rem 0.1rem 0.4rem;
  border-radius: 6px;
  border: 1px solid var(--lightgray);
  background: var(--light);
  color: var(--darkgray);
}
.ficha-feral svg { color: var(--fc, var(--gray)); flex-shrink: 0; }
.ficha-feral--fuego { --fc: var(--ficha-fuego); }
.ficha-feral--agua { --fc: var(--ficha-agua); }
.ficha-feral--tierra { --fc: var(--ficha-tierra); }
.ficha-feral--viento { --fc: var(--ficha-viento); }
.ficha-feral--fisicos { --fc: var(--ficha-fisicos); }
.ficha-feral-matiz { font-weight: 400; color: var(--gray); }
.ficha-reparto { grid-column: 1 / -1; }
.ficha-reparto-titulo {
  font-family: var(--bodyFont); font-size: 0.68rem; font-weight: 700; text-transform: uppercase;
  letter-spacing: 0.12em; color: var(--gray); margin-bottom: 0.4rem;
}
.ficha-reparto-barra { display: flex; height: 0.55rem; border-radius: 999px; overflow: hidden; background: var(--lightgray); gap: 2px; }
.ficha-reparto-barra > span { display: block; height: 100%; }
.ficha-reparto--ferales { background: var(--ficha-ferales); }
.ficha-reparto--mixta { background: var(--ficha-mixta); }
.ficha-reparto--mecanica { background: var(--ficha-mecanica); }
.ficha-reparto-leyenda { display: flex; flex-wrap: wrap; gap: 0.3rem 1.1rem; margin-top: 0.45rem; font-family: var(--bodyFont); font-size: 0.85rem; color: var(--darkgray); }
.ficha-leyenda { display: inline-flex; align-items: center; gap: 0.35rem; }
.ficha-hijos {
  margin-top: 1rem;
  padding-top: 0.8rem;
  border-top: 1px solid var(--lightgray);
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.3rem 0.9rem;
  font-family: var(--bodyFont);
}
.ficha-hijos-titulo {
  font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.12em; color: var(--gray);
  flex-basis: 100%;
}
.ficha-hijo { font-size: 0.98rem; }
.ficha-hijo-tipo { font-size: 0.78rem; color: var(--gray); margin-left: 0.3rem; }
.ficha-roto { color: var(--gray); }
@media (max-width: 800px) {
  .ficha-panel { padding: 0.8rem 0.9rem 1rem; }
  .ficha-datos { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 0.9rem 1rem; }
  .ficha-cifra { font-size: 1.6rem; }
}
`

export const NarvalisFicha = () => {
  const Component = ({ fileData, allFiles }) => {
    const fm = fileData?.frontmatter
    if (!fm || !fm.tipo || fileData.slug === "index") return null
    const ctx = { slug: fileData.slug, idx: indice(allFiles) }
    const nombre = baseName(fileData.relativePath || fileData.filePath)
    const tipo = fm.tipo
    const borrador = fm.estado === "borrador"
      ? h("span", { class: "ficha-borrador", title: "Contenido en construcción: puede cambiar." }, "Borrador")
      : null
    const lead = fm.description ? h("p", { class: "ficha-lead" }, conEnlaces(fm.description, ctx)) : null

    // ubicación en la cabecera
    const donde = []
    if (fm.region) donde.push(enlace(fm.region, ctx))
    if (fm.continente && tipo !== "continente") donde.push(enlace(fm.continente, ctx))
    const cabecera = h("div", { class: "ficha-cabecera" },
      h("span", { class: "ficha-tipo" }, ETIQUETA[tipo] || tipo),
      donde.flatMap((d) => [h("span", { class: "ficha-sep", "aria-hidden": "true" }, "·"), d]),
      borrador)

    const datos = []
    if (tipo === "región") {
      const hermanas = regionesDe(linkName(fm.continente), allFiles)
      const total = hermanas.reduce((s, r) => s + (Number(r.frontmatter.poblacion) || 0), 0)
      datos.push(datoPoblacion(fm.poblacion, total ? `${pct(fm.poblacion, total)} de ${linkText(fm.continente)}` : null))
      datos.push(dato("Postura ante los Ferales", postura(fm.postura)))
      datos.push(dato("Desarrollo", desarrollo(fm.desarrollo)))
      datos.push(dato("Ferales principales", ferales(fm.ferales)))
    } else if (tipo === "continente") {
      const regiones = regionesDe(nombre, allFiles)
      const total = regiones.reduce((s, r) => s + (Number(r.frontmatter.poblacion) || 0), 0)
      const mundo = allFiles.filter((f) => f.frontmatter?.tipo === "región")
        .reduce((s, r) => s + (Number(r.frontmatter.poblacion) || 0), 0)
      datos.push(datoPoblacion(total, mundo ? `${pct(total, mundo)} del mundo` : null))
      datos.push(dato("Regiones", h("span", { class: "ficha-cifra" }, String(regiones.length))))
      datos.push(dato("Familia de lenguas", fm.idioma_real ? String(fm.idioma_real) : null))
      datos.push(dato("Nombre", fm.nombre_traducido ? `«${fm.nombre_traducido}»` : null))
      datos.push(dato("Clima", fm.clima ? String(fm.clima) : null))
      datos.push(barraPosturas(regiones))
    } else if (tipo === "asentamiento") {
      datos.push(datoPoblacion(fm.poblacion))
    }
    for (const [clave, etiqueta, formato] of CAMPOS[tipo] || []) {
      datos.push(dato(etiqueta, valor(fm, clave, formato, ctx)))
    }
    const llenos = datos.filter(Boolean)

    const listaHijos = hijos(fm, nombre, allFiles)
    const bloqueHijos = listaHijos.length
      ? h("div", { class: "ficha-hijos" },
          h("span", { class: "ficha-hijos-titulo" }, (TITULO_HIJOS[tipo] || (() => "Relacionado"))(nombre)),
          listaHijos
            .sort((a, b) => baseName(a.relativePath || a.filePath).localeCompare(baseName(b.relativePath || b.filePath), "es"))
            .map((f) => h("span", { class: "ficha-hijo" },
              enlace(`[[${baseName(f.relativePath || f.filePath)}]]`, ctx),
              h("span", { class: "ficha-hijo-tipo" }, (ETIQUETA[f.frontmatter.tipo] || "").toLowerCase()))))
      : null

    if (!llenos.length && !bloqueHijos) {
      // conceptos, términos, guías: solo entradilla y marca de borrador
      return h("section", { class: "ficha ficha--sola", "aria-label": "Resumen" },
        borrador ? h("div", { class: "ficha-cabecera ficha-sola" }, borrador) : null,
        lead)
    }
    return h("section", { class: `ficha ficha--${tipo}`, "aria-label": "Ficha" },
      lead,
      h("div", { class: "ficha-panel" },
        cabecera,
        llenos.length ? h("dl", { class: "ficha-datos" }, llenos) : null,
        bloqueHijos))
  }
  Component.css = css
  return Component
}

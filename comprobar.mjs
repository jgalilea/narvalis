#!/usr/bin/env node
// Comprobación de las notas de Narvalis antes de publicar.
// Lee content/ (lo que se va a publicar) y AVISA, nunca bloquea:
// tipo y description, campos obligatorios, valores controlados,
// enlaces rotos y enlaces a material privado o legado.
import fs from "node:fs"
import path from "node:path"
import matter from "gray-matter"

const RAIZ = path.join(path.dirname(new URL(import.meta.url).pathname), "content")

const TIPOS = ["continente", "región", "asentamiento", "lugar", "organización", "religión", "personaje", "conflicto",
  "suceso", "tradición", "feral", "objeto", "documento", "concepto", "término", "guía"]
const PROBLEMAS = ["problema_vigente", "problema_vigente_texto", "problema_inminente", "problema_inminente_texto"]
const OBLIGATORIOS = {
  continente: ["idioma_real", "clima", ...PROBLEMAS],
  "región": ["continente", "idioma_real", "clima", "recursos", "poblacion", "gobierno", "postura", "desarrollo", "ferales", ...PROBLEMAS],
  asentamiento: ["region"],
  lugar: [],
  personaje: [],
  conflicto: ["inicio"],
  suceso: ["anio"],
}
const POSTURAS = ["Ferales", "Mixta", "Mecánica Antigua"]
const DESARROLLO = ["Bajo", "Medio-bajo", "Medio", "Medio-alto", "Alto", "Muy alto"]
const FERALES = ["Físicos", "Fuego", "Agua", "Agua (hielo)", "Tierra", "Tierra (placas)", "Viento", "Pocos"]

const recorrer = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name)
  return e.isDirectory() ? recorrer(p) : [p]
})

if (!fs.existsSync(RAIZ)) {
  console.log("comprobar: no existe content/; ejecuta antes sincronizar.sh")
  process.exit(0)
}
const archivos = recorrer(RAIZ)
const notas = archivos.filter((f) => f.endsWith(".md"))

// nombres que resuelven un enlace: archivos (sin extensión de nota), alias
const nombres = new Set()
for (const f of archivos) {
  const base = path.basename(f)
  nombres.add(base.replace(/\.md$/, ""))
  nombres.add(base)
}
const datos = notas.map((f) => {
  const txt = fs.readFileSync(f, "utf8")
  let fm = {}, cuerpo = txt
  try { ({ data: fm, content: cuerpo } = matter(txt)) } catch (e) { fm = { __error: String(e.message || e) } }
  for (const a of fm.aliases || []) nombres.add(String(a))
  return { f: path.relative(RAIZ, f), fm, cuerpo, txt }
})

const avisos = []
const avisar = (nota, msg) => avisos.push(`${nota}: ${msg}`)
const vacio = (v) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length)

for (const { f, fm, txt } of datos) {
  if (fm.__error) { avisar(f, `frontmatter ilegible (${fm.__error})`); continue }
  if (vacio(fm.tipo)) avisar(f, "sin «tipo»")
  else if (!TIPOS.includes(fm.tipo)) avisar(f, `tipo desconocido «${fm.tipo}»`)
  if (vacio(fm.description)) avisar(f, "sin «description»")
  for (const c of OBLIGATORIOS[fm.tipo] || []) if (vacio(fm[c])) avisar(f, `falta «${c}» (obligatorio en ${fm.tipo})`)
  if (!vacio(fm.postura) && !POSTURAS.some((p) => String(fm.postura).startsWith(p)))
    avisar(f, `postura «${fm.postura}» no empieza por ${POSTURAS.join(", ")}`)
  if (!vacio(fm.desarrollo) && !DESARROLLO.includes(fm.desarrollo)) avisar(f, `desarrollo «${fm.desarrollo}» no válido`)
  for (const x of [].concat(fm.ferales || [])) if (!FERALES.includes(x)) avisar(f, `Feral «${x}» no válido`)
  if (!vacio(fm.estado) && fm.estado !== "borrador") avisar(f, `estado «${fm.estado}» (solo vale «borrador»)`)
  if (/^## Problemas\s*$/m.test(txt)) avisar(f, "tiene sección «## Problemas»: los problemas van en el frontmatter")
  if (/> \[!warning\] Pendiente de revisión/.test(txt)) avisar(f, "aún tiene el aviso «Pendiente de revisión»")

  // enlaces (cuerpo y frontmatter)
  for (const m of txt.matchAll(/!?\[\[([^\]|#]+)(?:#[^\]|]*)?(?:\|[^\]]*)?\]\]/g)) {
    const destino = m[1].trim().replace(/\\$/, "")
    if (destino.startsWith("_") || destino.includes("00_private"))
      avisar(f, `enlace a material privado o legado: [[${destino}]]`)
    else if (!nombres.has(destino) && !nombres.has(path.basename(destino)))
      avisar(f, `enlace roto: [[${destino}]]`)
  }
}

const rotos = avisos.filter((a) => a.includes("enlace roto"))
const resto = avisos.filter((a) => !a.includes("enlace roto"))
console.log(`\nComprobación de ${datos.length} notas`)
if (!avisos.length) console.log("  Todo en orden.")
for (const a of resto) console.log("  ⚠ " + a)
if (rotos.length) {
  console.log(`  ${rotos.length} enlaces a notas que aún no existen (pueden ser intencionados):`)
  for (const a of rotos) console.log("    · " + a)
}
console.log("")

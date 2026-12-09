import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import * as ExternalPlugin from "./.quartz/plugins"

// Orden del explorador: las secciones principales del mundo en orden de lectura,
// y dentro de cada carpeta, primero su nota propia (si la tiene), luego las
// carpetas y después las notas por título.
// Las funciones se serializan al navegador: no pueden usar variables de fuera.
ExternalPlugin.Explorer({
  // Nota-carpeta (Notia/Notia.md): Quartz la usa como página de la carpeta y no
  // la lista dentro. Se añade como primera entrada de su carpeta, para que se
  // vea y se marque al abrirla. Las carpetas sin nota propia (Atlas,
  // Introducción…) tienen una página virtual «…/index.md» y no se tocan.
  mapFn: (node) => {
    if (!node.isFolder || !node.data || node.slugSegments.length === 0) return
    const ruta = node.data.filePath || ""
    if (!ruta || ruta === "index.md" || ruta.endsWith("/index.md")) return
    if (node.children.some((c) => c.notaCarpeta)) return
    const nota = new node.constructor([...node.slugSegments, "nota-carpeta"], node.data)
    nota.notaCarpeta = true
    node.children.unshift(nota)
  },
  sortFn: (a, b) => {
    if (a.notaCarpeta || b.notaCarpeta) return a.notaCarpeta ? -1 : 1
    const orden = [
      "Introducción",
      "Atlas",
      "Ferales",
      "Vinculadores y Amalgamados",
      "Tecnología",
      "Religiones",
      "Organizaciones",
      "Sociedad",
      "Historia",
      "Política y conflictos",
      "Personajes",
      "Libros del mundo",
      "Jugar en Narvalis",
      "Listas",
    ]
    const ia = orden.indexOf(a.displayName)
    const ib = orden.indexOf(b.displayName)
    if (ia !== -1 || ib !== -1) {
      if (ia === -1) return 1
      if (ib === -1) return -1
      return ia - ib
    }
    if (a.isFolder !== b.isFolder) return a.isFolder ? -1 : 1
    return a.displayName.localeCompare(b.displayName, "es", { numeric: true, sensitivity: "base" })
  },
})

const config = await loadQuartzConfig()
export default config
export const layout = await loadQuartzLayout()

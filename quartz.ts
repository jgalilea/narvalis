import { loadQuartzConfig, loadQuartzLayout } from "./quartz/plugins/loader/config-loader"
import * as ExternalPlugin from "./.quartz/plugins"

// Orden del explorador: las secciones principales del mundo en orden de lectura,
// y dentro de cada carpeta, carpetas primero y luego notas por título.
// La función se serializa al navegador: no puede usar variables de fuera.
ExternalPlugin.Explorer({
  sortFn: (a, b) => {
    const orden = [
      "Atlas",
      "Ferales",
      "Sistemas de Poder",
      "Culturas y Sociedades",
      "Alianzas y Conflictos",
      "Historia y Eras",
      "Cosmología y Origen",
      "Personajes y Linajes",
      "Grimorios y Crónicas",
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

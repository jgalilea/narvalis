import { jsx } from "preact/jsx-runtime"

// Bloque «Problemas» de Narvalis: el problema vigente y el inminente de la nota
// (aspectos de Fate), leídos del frontmatter. Va al final del cuerpo.

const h = (tag, props, ...children) =>
  jsx(tag, { ...(props || {}), children: children.flat().filter((c) => c !== null && c !== undefined && c !== false) })

// [[Nota]] y [[Nota|texto]] dentro del texto se muestran como texto plano
const plano = (s) => String(s).replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2").replace(/\[\[([^\]]+)\]\]/g, "$1")

const tarjeta = (clase, etiqueta, aspecto, texto) =>
  aspecto
    ? h("div", { class: `problema problema--${clase}` },
        h("div", { class: "problema-etiqueta" }, etiqueta),
        h("p", { class: "problema-aspecto" }, `«${plano(aspecto)}»`),
        texto ? h("p", { class: "problema-texto" }, plano(texto)) : null)
    : null

const css = `
.problemas { margin: 2.4rem 0 1rem; }
.problemas > h2 { margin: 0 0 0.9rem; }
.problemas-tarjetas {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(15rem, 1fr));
  gap: 1rem;
}
.problema {
  border: 1px solid var(--lightgray);
  border-top: 3px solid var(--secondary);
  border-radius: 10px;
  padding: 0.85rem 1.1rem 1rem;
  background: color-mix(in srgb, var(--lightgray) 18%, var(--light));
}
.problema--inminente { border-top-color: var(--tertiary); }
.problema-etiqueta {
  font-family: var(--bodyFont);
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.13em;
  color: var(--secondary);
}
.problema--inminente .problema-etiqueta { color: var(--tertiary); }
.problema-aspecto {
  font-family: var(--headerFont);
  font-size: 1.2rem;
  font-weight: 600;
  line-height: 1.3;
  color: var(--dark);
  margin: 0.35rem 0 0.5rem;
}
.problema-texto { margin: 0; font-size: 1.02rem; line-height: 1.5; color: var(--darkgray); }
`

export const NarvalisProblemas = () => {
  const Component = ({ fileData }) => {
    const fm = fileData?.frontmatter
    if (!fm || (!fm.problema_vigente && !fm.problema_inminente)) return null
    return h("section", { class: "problemas", "aria-labelledby": "problemas" },
      h("h2", { id: "problemas" }, "Problemas"),
      h("div", { class: "problemas-tarjetas" },
        tarjeta("vigente", "Vigente", fm.problema_vigente, fm.problema_vigente_texto),
        tarjeta("inminente", "Inminente", fm.problema_inminente, fm.problema_inminente_texto)))
  }
  Component.css = css
  return Component
}

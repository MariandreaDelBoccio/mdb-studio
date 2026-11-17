import { useI18n } from "../../i18n";
import { ACCENTS, useCraft, type CraftDensity, type CraftFont } from "./craftStore";

export function CraftPanel() {
  const { t, lang } = useI18n();
  const { font, accent, density, setFont, setAccent, setDensity } = useCraft();

  return (
    <section id="craft" className="craft-panel section">
      <header className="section-head">
        <h2>{t.atelier.craft.title}</h2>
        <p className="lead">{t.atelier.craft.lead}</p>
      </header>

      <div className="craft-grid">
        <fieldset className="craft-field">
          <legend>{t.atelier.craft.font}</legend>
          <div className="craft-options">
            {(
              [
                ["display", t.atelier.craft.fonts.display],
                ["brand", t.atelier.craft.fonts.brand],
                ["script", t.atelier.craft.fonts.script],
              ] as [CraftFont, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={font === id ? "is-active" : undefined}
                onClick={() => setFont(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset className="craft-field">
          <legend>{t.atelier.craft.color}</legend>
          <div className="craft-swatches">
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={accent === a.hex ? "is-active" : undefined}
                style={{ background: a.hex }}
                aria-label={a.label[lang]}
                onClick={() => setAccent(a.hex)}
              />
            ))}
          </div>
        </fieldset>

        <fieldset className="craft-field">
          <legend>{t.atelier.craft.density}</legend>
          <div className="craft-options">
            {(
              [
                ["air", t.atelier.craft.densities.air],
                ["balanced", t.atelier.craft.densities.balanced],
                ["dense", t.atelier.craft.densities.dense],
              ] as [CraftDensity, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={density === id ? "is-active" : undefined}
                onClick={() => setDensity(id)}
              >
                {label}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <div
        className={`craft-preview font-${font} density-${density}`}
        style={{ ["--craft-accent" as string]: accent }}
      >
        <p className="craft-preview-kicker">mdb+</p>
        <h3>{t.atelier.craft.previewTitle}</h3>
        <p>{t.atelier.craft.previewText}</p>
        <span className="craft-preview-chip">{t.atelier.craft.live}</span>
      </div>
    </section>
  );
}

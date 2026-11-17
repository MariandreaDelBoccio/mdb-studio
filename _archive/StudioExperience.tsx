import { useEffect } from "react";
import { useI18n } from "../i18n";
import { WorkStage } from "./WorkStage";
import { Chapter } from "./atelier/Chapter";
import { CraftPanel } from "./atelier/CraftPanel";
import { CraftProvider, useCraft } from "./atelier/craftStore";
import { HumanNotes } from "./atelier/HumanNotes";
import { IntroStage } from "./atelier/IntroStage";
import { ScrollVelocityContext } from "./atelier/ScrollVelocityContext";
import { TemplateWipe } from "./atelier/TemplateWipe";
import { useLenisScroll } from "./atelier/useLenisScroll";
import { useReducedMotion } from "./atelier/useReducedMotion";

function ExperienceBody() {
  const { t } = useI18n();
  const { accent, font, density } = useCraft();
  const reduced = useReducedMotion();
  const { velocity } = useLenisScroll({ enabled: !reduced });

  useEffect(() => {
    document.documentElement.style.setProperty("--craft-accent", accent);
    document.documentElement.dataset.craftFont = font;
    document.documentElement.dataset.craftDensity = density;
    document.documentElement.classList.add("cine-done");
    return () => {
      document.documentElement.classList.remove("cine-done");
    };
  }, [accent, font, density]);

  return (
    <ScrollVelocityContext.Provider value={velocity}>
      <div className="studio-experience is-live">
        <IntroStage />
        <WorkStage />

        <CraftPanel />
        <TemplateWipe />
        <HumanNotes />

        <Chapter id="cases" className="cases" pinExtra={40}>
          <header className="section-head">
            <h2>{t.cases.title}</h2>
            <p className="lead">{t.cases.lead}</p>
          </header>
          <ul className="case-grid case-grid-atelier">
            {t.cases.items.map((item) => (
              <li key={item.id} className="case-card">
                <p className="case-name">{item.name}</p>
                <div className="case-body">
                  <h3>{item.proves}</h3>
                  <p>{item.why}</p>
                </div>
                <p className="case-metric">{item.metric}</p>
              </li>
            ))}
          </ul>
        </Chapter>

        <Chapter id="services" className="services" pinExtra={35}>
          <header className="section-head">
            <h2>{t.services.title}</h2>
            <p className="lead">{t.services.lead}</p>
          </header>
          <ul className="service-grid service-grid-atelier">
            {t.services.items.slice(0, 3).map((item) => (
              <li key={item.name}>
                <h3>{item.name}</h3>
                <p>{item.text}</p>
              </li>
            ))}
          </ul>
        </Chapter>

        <Chapter id="about" className="about" pinExtra={30}>
          <div className="about-card about-card-atelier">
            <div className="stamp" aria-hidden>
              <span>mdb+</span>
              <small>Make · Design · Build</small>
            </div>
            <div>
              <h2>{t.about.title}</h2>
              <p className="lead">{t.about.text}</p>
              <p className="script about-script">{t.about.script}</p>
            </div>
          </div>
        </Chapter>

        <Chapter id="contact" className="contact contact-atelier" pinExtra={35}>
          <h2>{t.contact.title}</h2>
          <p className="lead">{t.contact.text}</p>
          <a className="btn solid mail" href="mailto:hello@mdb.studio">
            {t.contact.email}
          </a>
          <p className="note">{t.contact.note}</p>
        </Chapter>
      </div>
    </ScrollVelocityContext.Provider>
  );
}

export function StudioExperience() {
  return (
    <CraftProvider>
      <ExperienceBody />
    </CraftProvider>
  );
}

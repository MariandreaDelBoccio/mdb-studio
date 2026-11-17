import { useEffect, useRef, useState } from "react";
import { useI18n } from "../../i18n";

export function TemplateWipe() {
  const { t } = useI18n();
  const ref = useRef<HTMLDivElement>(null);
  const [amount, setAmount] = useState(35);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onScroll = () => {
      const rect = el.getBoundingClientRect();
      const total = el.offsetHeight - window.innerHeight;
      const raw = Math.min(1, Math.max(0, -rect.top / Math.max(1, total)));
      setAmount(20 + raw * 70);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="template-wipe" id="compare" ref={ref}>
      <div className="template-wipe-sticky">
        <header className="section-head">
          <h2>{t.atelier.wipe.title}</h2>
          <p className="lead">{t.atelier.wipe.lead}</p>
        </header>

        <div className="wipe-stage">
          <div className="wipe-side wipe-template">
            <p className="wipe-label">{t.atelier.wipe.template}</p>
            <div className="wipe-fake">
              <div className="wipe-nav" />
              <div className="wipe-hero" />
              <div className="wipe-row">
                <i />
                <i />
                <i />
              </div>
            </div>
          </div>

          <div
            className="wipe-side wipe-craft"
            style={{ clipPath: `inset(0 ${100 - amount}% 0 0)` }}
          >
            <p className="wipe-label">{t.atelier.wipe.craft}</p>
            <div className="wipe-real">
              <p className="wipe-brand">mdb+</p>
              <h3>{t.atelier.wipe.craftLine}</h3>
              <p>{t.atelier.wipe.craftNote}</p>
            </div>
          </div>

          <div
            className="wipe-handle"
            style={{ left: `${amount}%` }}
            aria-hidden
          />
        </div>
      </div>
    </section>
  );
}

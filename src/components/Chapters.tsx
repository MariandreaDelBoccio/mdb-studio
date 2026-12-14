import { useEffect, useState, type FormEvent } from "react";
import { BOOKING_URL } from "../data";
import { useI18n } from "../i18n";

function useReveal() {
  useEffect(() => {
    const root = document.documentElement;
    const els = Array.from(document.querySelectorAll<HTMLElement>("[data-reveal]"));
    if (!("IntersectionObserver" in window)) return;
    root.classList.add("reveal-ready");
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: "0px 0px -12% 0px", threshold: 0.05 },
    );
    els.forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      root.classList.remove("reveal-ready");
    };
  }, []);
}

function ContactForm() {
  const { t } = useI18n();
  const f = t.contact.form;
  const [error, setError] = useState(false);

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const name = String(d.get("name") ?? "").trim();
    const email = String(d.get("email") ?? "").trim();
    if (!name || !email) {
      setError(true);
      return;
    }
    setError(false);
    const body = [
      f.hello,
      "",
      `${f.name}: ${name}`,
      `${f.email}: ${email}`,
      `${f.when.label} ${d.get("when")}`,
      `${f.budget.label}: ${d.get("budget")}`,
      "",
      `${f.about}`,
      String(d.get("about") ?? "").trim(),
    ].join("\n");
    window.location.href = `mailto:${t.contact.email}?subject=${encodeURIComponent(f.subject)}&body=${encodeURIComponent(body)}`;
  };

  return (
    <form className="cform" onSubmit={onSubmit} noValidate>
      <label>
        <span>{f.name}</span>
        <input name="name" autoComplete="name" required />
      </label>
      <label>
        <span>{f.email}</span>
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label className="wide">
        <span>{f.about}</span>
        <textarea name="about" rows={4} placeholder={f.aboutPh} />
      </label>
      <label>
        <span>{f.when.label}</span>
        <select name="when">
          {f.when.items.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </label>
      <label>
        <span>{f.budget.label}</span>
        <select name="budget">
          {f.budget.items.map((i) => (
            <option key={i}>{i}</option>
          ))}
        </select>
      </label>
      <div className="wide cform-end">
        <button className="btn blush" type="submit">
          {f.send}
        </button>
        <p role="status" className={error ? "cform-err" : ""}>
          {error ? f.required : f.note}
        </p>
      </div>
    </form>
  );
}

const HL = ["blush", "lilac", "sage"] as const; // mapped to burgundy / stone accents in CSS

export function Chapters() {
  const { t } = useI18n();
  useReveal();

  return (
    <>
      <section className="proof" id="proof" data-surface="light">
        <div className="proof-head">
          <h2 data-reveal="rise">{t.proof.title}</h2>
          <p className="lead" data-reveal="rise">
            {t.proof.lead}
          </p>
        </div>
        <ul className="proof-list">
          {t.proof.items.map((item) => (
            <li key={item.id} className="proof-row" data-reveal="hair">
              <h3>{item.name}</h3>
              <div className="proof-body">
                <p className="proves">{item.proves}</p>
                <p className="why">{item.why}</p>
              </div>
              <p className="metric">{item.metric}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="make" id="services" data-surface="light">
        <h2 className="sr-only">{t.services.title}</h2>
        <ol className="make-list">
          {t.services.items.map((item, i) => (
            <li key={item.word} className="make-row" data-reveal="hair">
              <span className={`make-word hl-${HL[i]}`} data-reveal="rise">
                {item.word}
              </span>
              <div className="make-body">
                <h3>{item.name}</h3>
                <p>{item.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section className="process" id="process" data-surface="light">
        <div className="process-head">
          <h2 data-reveal="rise">{t.process.title}</h2>
          <p className="lead" data-reveal="rise">
            {t.process.lead}
          </p>
        </div>
        <ol className="process-steps">
          {t.process.steps.map((st, i) => (
            <li key={st.name} data-reveal="hair">
              <span className="process-num">0{i + 1}</span>
              <h3>{st.name}</h3>
              <p>{st.text}</p>
            </li>
          ))}
        </ol>
        <dl className="process-facts" data-reveal="rise">
          <div>
            <dt>{t.process.timing.label}</dt>
            <dd>{t.process.timing.value}</dd>
          </div>
        </dl>
        <div className="process-prices" data-reveal="rise">
          <h3>{t.process.prices.label}</h3>
          <ul>
            {t.process.prices.tiers.map((tier) => (
              <li key={tier.name}>
                <p className="tier-name">{tier.name}</p>
                <p className="tier-price">
                  <span>{t.process.prices.from}</span> {tier.price}
                </p>
                <p className="tier-text">{tier.text}</p>
              </li>
            ))}
          </ul>
          <p className="process-note">{t.process.prices.note}</p>
        </div>
      </section>

      <section className="about" id="about" data-surface="dark">
        <h2 data-reveal="rise">{t.about.title}</h2>
        <div className="about-side">
          <p>{t.about.text}</p>
          <ul className="about-points">
            {t.about.points.map((pt) => (
              <li key={pt}>{pt}</li>
            ))}
          </ul>
          <p className="script" lang="en">
            {t.about.script}
          </p>
        </div>
      </section>

      <section className="contact" id="contact" data-surface="dark">
        <h2 data-reveal="rise">{t.contact.title}</h2>
        <p className="lead">{t.contact.text}</p>
        {BOOKING_URL && (
          <div className="contact-book">
            <a className="btn blush" href={BOOKING_URL} target="_blank" rel="noreferrer">
              {t.contact.book} ↗
            </a>
            <p>{t.contact.or}</p>
          </div>
        )}
        <ContactForm />
        <p className="contact-mail">
          {t.contact.cta}: <a href={`mailto:${t.contact.email}`}>{t.contact.email}</a>
        </p>
      </section>
    </>
  );
}

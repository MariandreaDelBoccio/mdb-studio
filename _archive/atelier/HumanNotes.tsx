import { useI18n } from "../../i18n";

export function HumanNotes() {
  const { t } = useI18n();

  return (
    <section className="human-notes section" id="notes">
      <header className="section-head">
        <h2>{t.atelier.notes.title}</h2>
        <p className="lead">{t.atelier.notes.lead}</p>
      </header>
      <ul className="notes-grid">
        {t.atelier.notes.items.map((note) => (
          <li key={note.title} className="note-card">
            <p className="note-hand">{note.hand}</p>
            <h3>{note.title}</h3>
            <p>{note.text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

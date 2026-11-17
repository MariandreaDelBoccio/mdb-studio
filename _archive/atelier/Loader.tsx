import { useEffect, useState } from "react";
import { useI18n } from "../../i18n";

type Props = {
  ready: boolean;
  onDone: () => void;
  reduced: boolean;
};

export function Loader({ ready, onDone, reduced }: Props) {
  const { t } = useI18n();
  const [progress, setProgress] = useState(reduced ? 100 : 0);
  const [fade, setFade] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (reduced) {
      setProgress(100);
      const id = window.setTimeout(() => {
        setFade(true);
        window.setTimeout(onDone, 200);
      }, 120);
      return () => window.clearTimeout(id);
    }

    let raf = 0;
    let start = performance.now();
    const tick = (now: number) => {
      const elapsed = now - start;
      // Ease toward ~92 until assets ready, then finish
      const base = Math.min(92, (elapsed / 1400) * 92);
      setProgress((p) => Math.max(p, base));
      if (!ready || base < 92) {
        raf = requestAnimationFrame(tick);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [ready, reduced, onDone]);

  useEffect(() => {
    if (!ready || reduced) return;
    setProgress(100);
    const a = window.setTimeout(() => setFade(true), 280);
    const b = window.setTimeout(() => {
      setGone(true);
      onDone();
    }, 900);
    return () => {
      window.clearTimeout(a);
      window.clearTimeout(b);
    };
  }, [ready, reduced, onDone]);

  if (gone) return null;

  return (
    <div
      className={`atelier-loader${fade ? " is-done" : ""}`}
      aria-busy={!fade}
      aria-live="polite"
    >
      <div className="atelier-loader-mark">
        <span className="atelier-loader-mdb">mdb</span>
        <span className="atelier-loader-plus" aria-hidden>
          ✦
        </span>
      </div>
      <div className="atelier-loader-bar" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
        <i style={{ width: `${progress}%` }} />
      </div>
      <p className="atelier-loader-label">{t.atelier.loading}</p>
    </div>
  );
}

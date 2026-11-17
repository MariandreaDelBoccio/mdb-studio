import { useEffect, useRef, useState, type ReactNode } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

type Props = {
  id?: string;
  className?: string;
  children: ReactNode;
  pinExtra?: number;
};

export function Chapter({ id, className = "", children, pinExtra = 40 }: Props) {
  const pinRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const el = pinRef.current;
    if (!el) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mobile = window.matchMedia("(max-width: 720px)").matches;

    if (reduced || mobile) {
      setProgress(1);
      return;
    }

    const st = ScrollTrigger.create({
      trigger: el,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.35,
      onUpdate: (self) => setProgress(self.progress),
    });

    return () => st.kill();
  }, [pinExtra]);

  const enter = Math.min(1, progress / 0.22);
  const hold = progress > 0.12 && progress < 0.88 ? 1 : enter;

  return (
    <div
      className={`chapter-pin ${className}`}
      id={id}
      ref={pinRef}
      style={{ height: `${100 + pinExtra}vh` }}
    >
      <div
        className="chapter-sticky"
        style={{
          opacity: 0.4 + hold * 0.6,
          transform: `translateY(${(1 - enter) * 28}px)`,
        }}
      >
        <div className="chapter-inner section">{children}</div>
      </div>
    </div>
  );
}

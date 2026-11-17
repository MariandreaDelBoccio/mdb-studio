import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

type Value = {
  /** 0–1 over ~10s opening shot */
  cine: number;
  done: boolean;
  reduced: boolean;
};

const CinematicContext = createContext<Value>({
  cine: 1,
  done: true,
  reduced: false,
});

export function useCinematic() {
  return useContext(CinematicContext);
}

const DURATION_MS = 10000;

export function CinematicProvider({
  children,
  reduced,
}: {
  children: ReactNode;
  reduced: boolean;
}) {
  const [cine, setCine] = useState(reduced ? 1 : 0);
  const [done, setDone] = useState(reduced);

  useEffect(() => {
    if (reduced) {
      setCine(1);
      setDone(true);
      return;
    }

    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / DURATION_MS);
      setCine(t);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDone(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced]);

  // Lock page scroll during cinematic
  useEffect(() => {
    if (done) {
      document.documentElement.classList.remove("cine-lock");
      document.body.classList.remove("cine-lock");
      return;
    }
    document.documentElement.classList.add("cine-lock");
    document.body.classList.add("cine-lock");
    return () => {
      document.documentElement.classList.remove("cine-lock");
      document.body.classList.remove("cine-lock");
    };
  }, [done]);

  const value = useMemo(() => ({ cine, done, reduced }), [cine, done, reduced]);
  return (
    <CinematicContext.Provider value={value}>{children}</CinematicContext.Provider>
  );
}

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type Lang = "en" | "es";

const en = {
  nav: {
    work: "Work",
    proof: "Cases",
    services: "Services",
    process: "Process",
    about: "About",
    contact: "Contact",
  },
  menu: { open: "Menu", close: "Close" },
  langLabel: "Language",
  hero: {
    kicker: "Independent designer & developer · Barcelona",
    tagline: "Websites people remember.",
    sub: "I design and build custom websites for founders who don’t want a site like everyone else’s.",
    cta: "See the work",
    cta2: "Let’s talk",
    hint: "Push the pieces. Click for a shockwave.",
    spiralHint: "Every piece on the spiral is a real project. Open one.",
    cardsLabel: "Projects",
    made: "Drawn live in code · TypeScript, SVG, CSS 3D",
  },

  work: {
    title: "Every project, its own world.",
    open: "Enter",
    hint: "Hover a name. Click to open it.",
    visit: "Visit the site",
    close: "Close",
    dots: "dots",
    labTag: "Lab",
    lab: {
      kicker: "Lab",
      title: "Where I test what comes next.",
      text: "Five interactive 3D experiments with no client brief — liquid metal, the real Earth, particles. This is where the ideas behind the work above start.",
    },
  },
  proof: {
    title: "What each piece does for its brand.",
    lead: "Every project solves a different problem. None of them is a theme with a new logo.",
    items: [
      {
        id: "kai",
        name: "KAI",
        proves: "A ramen bar people remember before they visit.",
        why: "The bowl comes apart layer by layer and ends served under a lantern. A menu you can feel hungry reading.",
        metric: "One scroll, one 3D scene · fallback without WebGL",
      },
      {
        id: "nucleo",
        name: "núcleo",
        proves: "A pilates studio where booking already feels like being there.",
        why: "You pick the day, the class and your own reformer inside the room, lit by the real sun at that hour: afternoon light through the windows, lamps at night. Every class and teacher on the page books its next real session.",
        metric: "3D booking · sun computed for each date and time · ES / EN",
      },
      {
        id: "muse",
        name: "MUSE",
        proves: "A fashion shop that sells by how the fabric falls.",
        why: "Garments hang on a rail and move like their real cloth. Filter by weight, compare two fabrics, then buy. Fewer surprises, fewer returns.",
        metric: "Fabric simulation · filters · bag · reduced-motion safe",
      },
      {
        id: "brote",
        name: "Brote",
        proves: "A subscription dashboard that shows where money leaks.",
        why: "The customer journey is a live transit line: you watch people pile up at checkout, see the cost in euros, and switch on the fix.",
        metric: "Live data model · every number reconciles · ES / EN",
      },
    ],
  },
  services: {
    title: "Design · Build · Detail · Harmony",
    items: [
      {
        word: "Design",
        name: "Web design and UI / UX",
        text: "Type, color and rhythm — and the parts people touch: carts, booking, empty states.",
      },
      {
        word: "Build",
        name: "Development",
        text: "Fast sites that work on any phone, built to last and easy to keep growing.",
      },
      {
        word: "Detail",
        name: "Custom interaction",
        text: "Product builders, 3D scenes and motion that make visitors stay, play and buy. Built for your brand, not picked from a theme.",
      },
    ],
  },
  process: {
    title: "How we work together.",
    lead: "I’m opening my calendar to my first studio projects. If you have a brand and an idea, let’s talk.",
    steps: [
      { name: "We talk", text: "A free 30-minute call about your brand, your customers and what the site has to do." },
      { name: "I send a proposal", text: "Scope, timeline and a fixed quote. No surprises along the way." },
      { name: "I design and build", text: "You see progress every week and give feedback while it is still easy to change." },
      { name: "Launch and handover", text: "I put it live, teach you to manage it and stay around for questions." },
    ],
    timing: { label: "Typical timeline", value: "3 to 6 weeks, depending on scope" },
    price: { label: "Price", value: "Every project is different. The quote is closed after the first call, with no commitment." },
  },
  about: {
    title: "One person. Design and code. Your brand.",
    text: "AUREA is Mariandrea Del Boccio. Based in Barcelona, working worldwide. I design and build websites for brands that want to be remembered.",
    points: [
      "You talk to the person who designs and builds your site. No middle layers.",
      "Every site is made for your brand. It doesn’t come from a theme or an AI prompt.",
      "Designed for the phone first, then for everything else.",
    ],
    script: "Quiet digital spaces.",
  },
  contact: {
    title: "Let’s make something lasting.",
    text: "New shops, hotels, and brand sites. Tell me what you’re building.",
    email: "maridelboccio@gmail.com",
    cta: "Write to me",
    form: {
      name: "Your name",
      email: "Your email",
      about: "What are you building?",
      aboutPh: "A shop, a restaurant, a brand site… tell me what you have in mind.",
      when: { label: "When do you need it?", items: ["As soon as possible", "In 1–2 months", "No rush"] },
      budget: { label: "Budget (optional)", items: ["Not sure yet", "Under €1,500", "€1,500–4,000", "Over €4,000"] },
      send: "Prepare my email",
      note: "This opens your email app with everything filled in. Nothing is sent until you press send.",
      subject: "A new website",
      hello: "Hi Mariandrea, I'd like to talk about a website.",
      required: "Please add your name and email.",
    },
  },
  footer: {
    rights: "All rights reserved.",
    location: "Barcelona / Worldwide",
  },
  projects: {
    nucleo: {
      category: "Pilates studio",
      blurb: "Book your own reformer in a 3D room lit by the real Barcelona sun at the time of your class.",
    },
    brote: {
      category: "Analytics",
      blurb: "The subscription journey as a live transit line: see the jam, price it, fix it.",
    },
    muse: {
      category: "Fashion shop",
      blurb: "Clothes you choose by how they fall: live fabric simulation on a rail.",
    },
    kai: {
      category: "Ramen bar",
      blurb: "The bowl comes apart, comes back together and lands on a counter under a lantern that lights up. A template cannot fake it.",
    },
    aether: {
      category: "3D lab",
      blurb: "Five playable worlds — liquid metal, the real Earth, an exploding watch, particles, organic form — in a dark studio hub.",
    },
  },
};

const es: typeof en = {
  nav: {
    work: "Trabajo",
    proof: "Casos",
    services: "Servicios",
    process: "Proceso",
    about: "Sobre mí",
    contact: "Contacto",
  },
  menu: { open: "Menú", close: "Cerrar" },
  langLabel: "Idioma",
  hero: {
    kicker: "Diseñadora y desarrolladora web · Barcelona",
    tagline: "Webs que se recuerdan.",
    sub: "Diseño y programo webs a medida para emprendedores que no quieren una web como cualquier otra.",
    cta: "Ver el trabajo",
    cta2: "Hablemos",
    hint: "Empuja las piezas. Haz clic y salen volando.",
    spiralHint: "Cada pieza de la espiral es un proyecto real. Abre una.",
    cardsLabel: "Proyectos",
    made: "Trazada en vivo con código · TypeScript, SVG, CSS 3D",
  },
  work: {
    title: "Cada proyecto, un mundo.",
    open: "Entrar",
    hint: "Pasa por un nombre. Haz clic para abrirlo.",
    visit: "Visitar la web",
    close: "Cerrar",
    dots: "puntos",
    labTag: "Laboratorio",
    lab: {
      kicker: "Laboratorio",
      title: "Donde pruebo lo que viene.",
      text: "Cinco experimentos 3D interactivos sin encargo — metal líquido, la Tierra real, partículas. Aquí nacen las ideas del trabajo de arriba.",
    },
  },
  proof: {
    title: "Lo que cada pieza consigue para su marca.",
    lead: "Cada proyecto resuelve un problema distinto. Ninguno es una plantilla con otro logo.",
    items: [
      {
        id: "kai",
        name: "KAI",
        proves: "Un ramen bar que se recuerda antes de visitarlo.",
        why: "El bowl se desarma capa a capa y termina servido bajo un farol. Una carta que da hambre solo con mirarla.",
        metric: "Un scroll, una escena 3D · alternativa sin WebGL",
      },
      {
        id: "nucleo",
        name: "núcleo",
        proves: "Un estudio de pilates donde reservar ya se siente como estar allí.",
        why: "Eliges día, clase y tu reformer dentro de la sala, con la luz del sol real a esa hora: sol de tarde por los ventanales, lámparas de noche. Cada clase y cada instructor de la página reservan su próxima sesión real.",
        metric: "Reserva en 3D · sol calculado para cada fecha y hora · ES / EN",
      },
      {
        id: "muse",
        name: "MUSE",
        proves: "Una tienda de moda que vende por cómo cae la tela.",
        why: "Las prendas cuelgan de un perchero y se mueven como su tela real. Filtras por peso, comparas dos tejidos y compras. Menos sorpresas, menos devoluciones.",
        metric: "Simulación de tela · filtros · bolsa · movimiento reducido",
      },
      {
        id: "brote",
        name: "Brote",
        proves: "Un panel de suscripciones que enseña dónde se pierde el dinero.",
        why: "El recorrido del cliente es una línea de metro en directo: ves cómo se amontona la gente en el pago, el coste en euros y activas la solución.",
        metric: "Modelo de datos vivo · todas las cifras cuadran · ES / EN",
      },
    ],
  },
  services: {
    title: "Diseño · Construcción · Detalle · Armonía",
    items: [
      {
        word: "Diseño",
        name: "Diseño web y UI / UX",
        text: "Tipo, color y ritmo — y lo que la gente toca: carritos, reservas, estados vacíos.",
      },
      {
        word: "Construcción",
        name: "Desarrollo",
        text: "Webs rápidas que funcionan en cualquier móvil, hechas para durar y para seguir creciendo.",
      },
      {
        word: "Detalle",
        name: "Interacción a medida",
        text: "Configuradores, escenas 3D y animación que hacen que el visitante se quede, juegue y compre. Hechos para tu marca, no sacados de un tema.",
      },
    ],
  },
  process: {
    title: "Cómo trabajamos juntos.",
    lead: "Estoy abriendo mi agenda a los primeros proyectos del estudio. Si tienes una marca y una idea, hablemos.",
    steps: [
      { name: "Hablamos", text: "Una llamada gratuita de 30 minutos sobre tu marca, tus clientes y lo que tiene que lograr la web." },
      { name: "Te envío una propuesta", text: "Alcance, plazos y un presupuesto cerrado. Sin sorpresas por el camino." },
      { name: "Diseño y construyo", text: "Ves avances cada semana y das tu opinión cuando aún es fácil cambiar cosas." },
      { name: "Lanzamiento y entrega", text: "La pongo en marcha, te enseño a gestionarla y sigo disponible para dudas." },
    ],
    timing: { label: "Plazo habitual", value: "De 3 a 6 semanas, según el alcance" },
    price: { label: "Precio", value: "Cada proyecto es distinto. El presupuesto se cierra tras la primera llamada, sin compromiso." },
  },
  about: {
    title: "Una persona. Diseño y código. Tu marca.",
    text: "AUREA es Mariandrea Del Boccio. Desde Barcelona, para cualquier sitio. Diseño y construyo webs para marcas que quieren que se las recuerde.",
    points: [
      "Hablas con la persona que diseña y construye tu web. Sin intermediarios.",
      "Cada web se hace para tu marca. No sale de una plantilla ni de una IA.",
      "Pensada primero para el móvil y después para todo lo demás.",
    ],
    script: "Espacios digitales serenos.",
  },
  contact: {
    title: "Hagamos algo que dure.",
    text: "Tiendas nuevas, hoteles y sitios de marca. Cuéntame qué estás construyendo.",
    email: "maridelboccio@gmail.com",
    cta: "Escríbeme",
    form: {
      name: "Tu nombre",
      email: "Tu correo",
      about: "¿Qué estás construyendo?",
      aboutPh: "Una tienda, un restaurante, una web de marca… cuéntame qué tienes en mente.",
      when: { label: "¿Para cuándo lo necesitas?", items: ["Lo antes posible", "En 1–2 meses", "Sin prisa"] },
      budget: { label: "Presupuesto (opcional)", items: ["Aún no lo sé", "Menos de 1.500 €", "1.500–4.000 €", "Más de 4.000 €"] },
      send: "Preparar mi correo",
      note: "Se abre tu programa de correo con todo rellenado. No se envía nada hasta que pulses enviar.",
      subject: "Una web nueva",
      hello: "Hola Mariandrea, me gustaría hablar sobre una web.",
      required: "Añade tu nombre y tu correo.",
    },
  },
  footer: {
    rights: "Todos los derechos reservados.",
    location: "Barcelona / Worldwide",
  },
  projects: {
    nucleo: {
      category: "Estudio de pilates",
      blurb: "Reservas tu reformer en una sala 3D iluminada por el sol real de Barcelona a la hora de tu clase.",
    },
    brote: {
      category: "Analítica",
      blurb: "El recorrido del cliente como una línea de metro en directo: ve el atasco, ponle precio, arréglalo.",
    },
    muse: {
      category: "Tienda de moda",
      blurb: "Ropa que se elige por cómo cae: simulación de tela en vivo sobre un perchero.",
    },
    kai: {
      category: "Ramen bar",
      blurb: "El bowl se desarma, se vuelve a armar y aterriza en una barra bajo un farol que se enciende. Una plantilla no lo finge.",
    },
    aether: {
      category: "Lab 3D",
      blurb: "Cinco mundos jugables — metal líquido, la Tierra real, un reloj que se desarma, partículas, forma orgánica — en un hub de estudio oscuro.",
    },
  },
};

const dicts = { en, es };

type I18nValue = {
  lang: Lang;
  t: typeof en;
  setLang: (lang: Lang) => void;
};

const I18nContext = createContext<I18nValue | null>(null);

function readLang(): Lang {
  if (typeof window === "undefined") return "es";
  const saved = window.localStorage.getItem("aurea-lang");
  if (saved === "en" || saved === "es") return saved;
  return navigator.language.toLowerCase().startsWith("es") ? "es" : "en";
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readLang);

  const setLang = (next: Lang) => {
    window.localStorage.setItem("aurea-lang", next);
    setLangState(next);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(() => ({ lang, t: dicts[lang], setLang }), [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}

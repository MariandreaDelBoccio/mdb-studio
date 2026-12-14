export type ProjectId = "kai" | "nucleo" | "brote" | "muse" | "aether";

export type Project = {
  id: ProjectId;
  number: string;
  name: string;
  href: string;
  port: number;
  tone: "lilac" | "ember" | "soy" | "ink";
  image: string;
  /** Shown in the mono captions: what it is built with. */
  stack: string;
};

const pages = (repo: string) =>
  `https://mariandreadelboccio.github.io/${repo}/`;

const shot = (id: ProjectId) => `${import.meta.env.BASE_URL}work/${id}.jpg`;

export const projects: Project[] = [
  { id: "kai", number: "01", name: "KAI", href: pages("mdb-kai"), port: 5183, tone: "soy", image: shot("kai"), stack: "React · R3F" },
  { id: "nucleo", number: "02", name: "núcleo", href: pages("mdb-nucleo"), port: 5189, tone: "lilac", image: shot("nucleo"), stack: "React · Three.js" },
  { id: "muse", number: "03", name: "MUSE", href: pages("mdb-muse"), port: 5176, tone: "ember", image: shot("muse"), stack: "React · Three.js" },
  { id: "brote", number: "04", name: "Brote", href: pages("mdb-brote"), port: 5188, tone: "ink", image: shot("brote"), stack: "React · SVG" },
];

/** Experiments, shown apart from client-style work. */
export const lab: Project = {
  id: "aether",
  number: "05",
  name: "AETHER",
  href: pages("mdb-aether"),
  port: 5184,
  tone: "ink",
  image: shot("aether"),
  stack: "R3F · GLSL",
};

/**
 * Free 30-minute call (Cal.com, Calendly…). Empty = the booking button stays
 * hidden and the contact form is the only way in, so it never shows a dead link.
 */
export const BOOKING_URL = "https://cal.com/mariandrea/30min";

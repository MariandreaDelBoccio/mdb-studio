export type ProjectId = "miga" | "brasa" | "kai" | "aether";

export type Project = {
  id: ProjectId;
  number: string;
  name: string;
  href: string;
  port: number;
  tone: "lilac" | "ember" | "soy" | "ink";
  image: string;
};

const pages = (repo: string) =>
  `https://mariandreadelboccio.github.io/${repo}/`;

const shot = (id: ProjectId) => `${import.meta.env.BASE_URL}work/${id}.jpg`;

export const projects: Project[] = [
  {
    id: "miga",
    number: "01",
    name: "miga.",
    href: pages("mdb-miga"),
    port: 5181,
    tone: "lilac",
    image: shot("miga"),
  },
  {
    id: "brasa",
    number: "02",
    name: "MERIDIAN",
    href: pages("mdb-brasa"),
    port: 5182,
    tone: "ember",
    image: shot("brasa"),
  },
  {
    id: "kai",
    number: "03",
    name: "KAI",
    href: pages("mdb-kai"),
    port: 5183,
    tone: "soy",
    image: shot("kai"),
  },
  {
    id: "aether",
    number: "04",
    name: "AETHER",
    href: pages("mdb-aether"),
    port: 5184,
    tone: "ink",
    image: shot("aether"),
  },
];

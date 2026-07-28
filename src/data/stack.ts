/** What actually gets used on projects. No proficiency ratings — see §5.5. */

export type StackItem = { name: string; icon: string };
export type StackGroup = { title: string; items: StackItem[] };

/** Logos live in `public/logo/`. Filenames are case-sensitive on deploy. */
const logo = (file: string) => `/logo/${file}`;

export const stack: StackGroup[] = [
  {
    title: "Frontend",
    items: [
      { name: "JavaScript", icon: logo("js.png") },
      { name: "TypeScript", icon: logo("ts.png") },
      { name: "React", icon: logo("react.png") },
      { name: "Next.js", icon: logo("next.png") },
      { name: "Redux", icon: logo("redux.png") },
      { name: "Tailwind CSS", icon: logo("tailwind.png") },
      { name: "GSAP", icon: logo("gsap.png") },
      { name: "Framer Motion", icon: logo("framer-motion.svg") },
      { name: "Sass", icon: logo("sass.png") },
      { name: "Bootstrap", icon: logo("bootstrap.svg") },
    ],
  },
  {
    title: "Backend",
    items: [
      { name: "Node.js", icon: logo("node.png") },
      { name: "NestJS", icon: logo("nest.svg") },
      { name: "Express.js", icon: logo("express.png") },
    ],
  },
  {
    title: "Database",
    items: [
      { name: "MySQL", icon: logo("mysql.svg") },
      { name: "PostgreSQL", icon: logo("postgreSQL.png") },
      { name: "MongoDB", icon: logo("mongodb.svg") },
      { name: "Prisma", icon: logo("prisma.png") },
    ],
  },
  {
    title: "Tools",
    items: [
      { name: "Git", icon: logo("git.png") },
      { name: "Vite", icon: logo("Vite.js.png") },
      { name: "Docker", icon: logo("docker.svg") },
      { name: "AWS", icon: logo("aws.png") },
      { name: "WordPress", icon: logo("wordpress.png") },
    ],
  },
];

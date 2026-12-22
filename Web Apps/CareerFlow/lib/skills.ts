// Plain word lookup, no AI: which skills a posting names, and which of them the resume names too.
// This sits beside the Postgres scores (lib/matching.ts) and doesn't change them.

/** Skill name → the ways people write it. Matching ignores case, except where noted below. */
const SKILLS: Record<string, string[]> = {
  JavaScript: ["javascript"],
  TypeScript: ["typescript"],
  Python: ["python"],
  Java: ["java"],
  Kotlin: ["kotlin"],
  Swift: ["swift"],
  "C++": ["c++"],
  "C#": ["c#"],
  Rust: ["rust"],
  Ruby: ["ruby"],
  PHP: ["php"],
  SQL: ["sql"],
  HTML: ["html"],
  CSS: ["css"],
  Tailwind: ["tailwind"],
  React: ["react", "react.js", "reactjs"],
  "Next.js": ["next.js", "nextjs"],
  Vue: ["vue", "vue.js"],
  Angular: ["angular"],
  Svelte: ["svelte"],
  "Node.js": ["node.js", "nodejs", "node"],
  Django: ["django"],
  Flask: ["flask"],
  FastAPI: ["fastapi"],
  Spring: ["spring boot"],
  ".NET": [".net"],
  REST: ["rest api", "rest apis", "restful", "rest and graphql"],
  GraphQL: ["graphql"],
  PostgreSQL: ["postgresql", "postgres"],
  MySQL: ["mysql"],
  MongoDB: ["mongodb"],
  Redis: ["redis"],
  Kafka: ["kafka"],
  Docker: ["docker"],
  Kubernetes: ["kubernetes", "k8s"],
  Terraform: ["terraform"],
  AWS: ["aws"],
  Azure: ["azure"],
  "Google Cloud": ["google cloud", "gcp"],
  Linux: ["linux"],
  Bash: ["bash"],
  Git: ["git"],
  "CI/CD": ["ci/cd"],
  Testing: ["unit tests", "unit testing", "automated tests", "automated testing", "jest", "vitest", "playwright", "cypress"],
  Accessibility: ["accessible", "accessibility", "wcag"],
  "Design Systems": ["design system", "design systems"],
  Figma: ["figma"],
  Microservices: ["microservices"],
  Observability: ["observability", "opentelemetry"],
  "Machine Learning": ["machine learning"],
  PyTorch: ["pytorch"],
  Pandas: ["pandas"],
  Tableau: ["tableau"],
  Excel: ["excel"],
};

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Not a letter, digit, + or # on either side, so "java" isn't found in "javascript" or "c" in "c++"
const PATTERNS = Object.entries(SKILLS).map(
  ([name, words]) => [name, new RegExp(`(?<![\\w+#])(?:${words.map(escape).join("|")})(?![\\w+#])`, "i")] as const,
);

export function findSkills(text: string): string[] {
  return PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([name]) => name);
}

export type SkillMatch = { have: string[]; missing: string[]; percent: number };

/** null when the posting names no skill we know, so there's nothing to compare */
export function compareSkills(resumeText: string, postingText: string): SkillMatch | null {
  const wanted = findSkills(postingText);
  if (wanted.length === 0) return null;
  const owned = new Set(findSkills(resumeText));
  const have = wanted.filter((s) => owned.has(s));
  return {
    have,
    missing: wanted.filter((s) => !owned.has(s)),
    percent: Math.round((have.length / wanted.length) * 100),
  };
}

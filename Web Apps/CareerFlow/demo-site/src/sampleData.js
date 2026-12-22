// Made-up companies and people. Dates are relative, so the demo always looks current.
const DAY = 86_400_000;

export function makeSampleData(now = Date.now()) {
  const at = (days) => new Date(now + days * DAY).toISOString();
  const posting = (id, title, company, days, description) => ({ id, title, company, description, createdAt: at(days), updatedAt: at(days) });

  const resumes = [
    { id: "r1", label: "Backend", createdAt: at(-40), updatedAt: at(-40), text: "Backend engineer building services in Node.js and TypeScript. PostgreSQL schema design and query tuning, Redis caching and job queues, REST APIs, Docker and CI/CD pipelines. Set up observability with OpenTelemetry and wrote automated tests for every service. Some Python and Bash for tooling, with Git and Linux every day." },
    { id: "r2", label: "Full-Stack", createdAt: at(-39), updatedAt: at(-39), text: "Full-stack developer shipping web apps in React, Next.js and TypeScript, with Node.js, GraphQL and PostgreSQL behind them. Accessible, responsive interfaces in HTML, CSS and Tailwind, built on a shared design system. Works in Figma with designers, and tests with Vitest and Playwright." },
  ];

  const postings = [
    posting("p1", "Backend Engineer", "Riverbed Systems", -24, "Design and build services in Node.js and TypeScript on PostgreSQL and Redis. You will own REST APIs, query tuning and observability across our microservices. Docker and Kubernetes experience helps, and you will take part in incident response."),
    posting("p2", "Frontend Engineer", "Copperline Health", -20, "Build accessible interfaces in React and TypeScript with our design system. You will work closely with designers in Figma and care about automated tests. Next.js and GraphQL are a plus."),
    posting("p3", "Full-Stack Developer", "Tidewater Maps", -15, "Ship features across React, TypeScript, Node.js and PostgreSQL. You will design REST APIs, build responsive pages and help run everything on AWS with Docker and CI/CD."),
    posting("p4", "Platform Engineer", "Ironwood Freight", -9, "Look after our Kubernetes clusters, Terraform setup and AWS accounts. You will write Python and Bash tooling, improve CI/CD and build observability dashboards on Linux."),
    posting("p5", "Web Developer", "Juniper Press", -5, "Make our reading site fast and accessible with HTML, CSS and JavaScript. Vue and PHP knowledge helps. You will work with editors and one designer."),
    posting("p6", "Software Engineer, Payments", "Harbour Transit", -2, "Build ticketing and payment services in TypeScript and Node.js with Kafka, PostgreSQL and Redis. Strong automated testing and clear writing matter to us."),
    posting("p7", "Data Engineer", "Saltmarsh Energy", -1, "Move meter readings through Python, Kafka and SQL pipelines on Google Cloud, with Pandas for analysis."),
  ];

  const applications = [];
  const statusLog = [];
  const apply = (n, resumeId, notes, ...steps) => {
    const { title, company } = postings[n - 1];
    const id = `a${n}`;
    steps.forEach(([status, days], i) => statusLog.push({ id: `s${n}-${i}`, applicationId: id, status, changedAt: at(days) }));
    applications.push({ id, company, role: title, notes, status: steps.at(-1)[0], jobPostingId: `p${n}`, resumeId, createdAt: at(steps[0][1]), updatedAt: at(steps.at(-1)[1]) });
  };
  apply(1, "r1", "Second interview is a system design talk. Revise queues and retries.", ["saved", -24], ["applied", -22], ["interviewing", -10]);
  apply(2, "r2", "Offer came with a start date in spring. Reply this week.", ["saved", -20], ["applied", -19], ["interviewing", -12], ["offer", -1]);
  apply(3, "r2", "Found through a former classmate.", ["saved", -15], ["applied", -14]);
  apply(4, "r1", "They wanted more Kubernetes experience.", ["saved", -9], ["applied", -9], ["rejected", -3]);
  apply(5, "r2", null, ["saved", -5], ["applied", -4]);
  apply(6, "r1", "Closes at the end of the month. Mention the job queue project.", ["saved", -2]);

  const reminders = [
    { id: "m1", applicationId: "a1", status: "sent", scheduledFor: at(-6), sentAt: at(-6), failureReason: null },
    { id: "m2", applicationId: "a3", status: "pending", scheduledFor: at(1), sentAt: null, failureReason: null },
    { id: "m3", applicationId: "a2", status: "pending", scheduledFor: at(3), sentAt: null, failureReason: null },
    { id: "m4", applicationId: "a4", status: "cancelled", scheduledFor: at(2), sentAt: null, failureReason: null },
  ];

  return { resumes, postings, applications, statusLog, reminders, results: [] };
}

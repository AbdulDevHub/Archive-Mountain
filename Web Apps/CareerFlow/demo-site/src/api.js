import { ftsScore, trigramScore } from "./scores.js";

// The same calls as server/routers/*, working on a plain object instead of Postgres.
// Reads are pure; writes change `db` and return what the server would.

const now = () => new Date().toISOString();
const newId = () => crypto.randomUUID();
const newest = (field) => (a, b) => (a[field] < b[field] ? 1 : -1);

function find(list, id) {
  const row = list.find((r) => r.id === id);
  if (!row) throw new Error("NOT_FOUND");
  return row;
}
const set = (row, changes) => {
  for (const [key, value] of Object.entries(changes)) if (value !== undefined) row[key] = value;
  row.updatedAt = now();
  return row;
};
const create = (list, data) => {
  const row = { id: newId(), createdAt: now(), updatedAt: now(), ...data };
  list.push(row);
  return row;
};
const withApplication = (db) => (r) => ({ ...r, application: find(db.applications, r.applicationId) });
const results = (db, { resumeId, jobPostingId }) => db.results.filter((m) => m.resumeId === resumeId && m.jobPostingId === jobPostingId).reverse();

function score(db, resumeId, jobPostingId) {
  const resume = find(db.resumes, resumeId);
  const posting = find(db.postings, jobPostingId);
  const result = {
    id: newId(),
    resumeId,
    jobPostingId,
    ftsScore: ftsScore(resume.text, posting.description),
    trigramScore: trigramScore(resume.text, posting.description),
    resumeSeen: resume.updatedAt,
    postingSeen: posting.updatedAt,
    computedAt: now(),
  };
  db.results.push(result);
  return result;
}

function removeApplications(db, test) {
  const gone = new Set(db.applications.filter(test).map((a) => a.id));
  db.applications = db.applications.filter((a) => !gone.has(a.id));
  db.statusLog = db.statusLog.filter((s) => !gone.has(s.applicationId));
  db.reminders = db.reminders.filter((r) => !gone.has(r.applicationId));
}

export const queries = {
  "application.list": (db) => [...db.applications].sort(newest("createdAt")),
  "application.getById": (db, { id }) => ({ ...find(db.applications, id), statusLog: db.statusLog.filter((s) => s.applicationId === id) }),
  "jobPosting.list": (db) => [...db.postings].sort(newest("createdAt")),
  "jobPosting.getDeleteImpact": (db, { id }) => ({ applicationCount: db.applications.filter((a) => a.jobPostingId === id).length }),
  "resume.list": (db) => [...db.resumes].sort(newest("createdAt")),
  "resume.getDeleteImpact": (db, { id }) => ({
    applicationCount: db.applications.filter((a) => a.resumeId === id).length,
    matchResultCount: db.results.filter((m) => m.resumeId === id).length,
  }),
  "match.getLatest": (db, input) => {
    const [latest] = results(db, input);
    if (!latest) return null;
    const isStale = latest.resumeSeen !== find(db.resumes, input.resumeId).updatedAt || latest.postingSeen !== find(db.postings, input.jobPostingId).updatedAt;
    return { ...latest, isStale };
  },
  "match.getHistory": results,
  "reminder.list": (db, input) =>
    db.reminders
      .filter((r) => !input?.status || r.status === input.status)
      .sort((a, b) => (a.scheduledFor > b.scheduledFor ? 1 : -1))
      .map(withApplication(db)),
  "reminder.recent": (db) => db.reminders.filter((r) => r.status === "sent").sort(newest("sentAt")).slice(0, 5).map(withApplication(db)),
};

export const mutations = {
  "application.create": (db, input) => {
    const row = create(db.applications, { notes: null, jobPostingId: null, resumeId: null, ...input, status: "saved" });
    db.statusLog.push({ id: newId(), applicationId: row.id, status: "saved", changedAt: now() });
    return row;
  },
  "application.update": (db, { id, ...changes }) => set(find(db.applications, id), changes),
  "application.updateStatus": (db, { id, status }) => {
    db.statusLog.push({ id: newId(), applicationId: id, status, changedAt: now() });
    // Nothing left to follow up on, as in the full app
    if (status === "rejected" || status === "withdrawn") for (const r of db.reminders) if (r.applicationId === id && r.status === "pending") r.status = "cancelled";
    return set(find(db.applications, id), { status });
  },
  "application.delete": (db, { id }) => (removeApplications(db, (a) => a.id === id), { id }),
  "jobPosting.create": (db, input) => create(db.postings, input),
  "jobPosting.update": (db, { id, ...changes }) => set(find(db.postings, id), changes),
  "jobPosting.delete": (db, { id }) => {
    removeApplications(db, (a) => a.jobPostingId === id);
    db.postings = db.postings.filter((p) => p.id !== id);
    db.results = db.results.filter((m) => m.jobPostingId !== id);
    return { id };
  },
  "resume.create": (db, input) => create(db.resumes, input),
  "resume.update": (db, { id, ...changes }) => set(find(db.resumes, id), changes),
  "resume.delete": (db, { id }) => {
    for (const a of db.applications) if (a.resumeId === id) a.resumeId = null;
    db.resumes = db.resumes.filter((r) => r.id !== id);
    db.results = db.results.filter((m) => m.resumeId !== id);
    return { id };
  },
  "match.compute": (db, { resumeId, jobPostingId }) => score(db, resumeId, jobPostingId),
  "match.computeBatch": (db, { resumeId, jobPostingIds }) => jobPostingIds.map((id) => score(db, resumeId, id)),
  "reminder.schedule": (db, { applicationId, scheduledFor }) =>
    create(db.reminders, { applicationId, scheduledFor: new Date(scheduledFor).toISOString(), status: "pending", sentAt: null, failureReason: null }),
  "reminder.cancel": (db, { id }) => set(find(db.reminders, id), { status: "cancelled" }),
};

/** The background worker's job: mark reminders as sent once they're due. Returns whether any were. */
export function sendDueReminders(db, at = now()) {
  const due = db.reminders.filter((r) => r.status === "pending" && r.scheduledFor <= at);
  for (const r of due) Object.assign(r, { status: "sent", sentAt: r.scheduledFor });
  return due.length > 0;
}

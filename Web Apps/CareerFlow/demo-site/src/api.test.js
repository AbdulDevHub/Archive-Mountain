import { describe, expect, it } from "vitest";
import { mutations, queries, sendDueReminders } from "./api.js";
import { makeSampleData } from "./sampleData.js";
import { ftsScore, trigramScore } from "./scores.js";

describe("demo data", () => {
  it("scores the matching resume higher", () => {
    const db = makeSampleData();
    const [backend, fullStack] = db.resumes.map((r) => r.text);
    const posting = db.postings[0].description;
    expect(ftsScore(backend, posting)).toBeGreaterThan(ftsScore(fullStack, posting));
    expect(trigramScore(posting, posting)).toBe(1);
  });

  it("marks a score as stale after the resume changes", async () => {
    const db = makeSampleData();
    const pair = { resumeId: "r1", jobPostingId: "p1" };
    mutations["match.compute"](db, pair);
    expect(queries["match.getLatest"](db, pair).isStale).toBe(false);
    mutations["resume.update"](db, { id: "r1", text: "New" });
    expect(queries["match.getLatest"](db, pair).isStale).toBe(true);
  });

  it("deletes everything linked to a posting, and cancels reminders on rejection", () => {
    const db = makeSampleData();
    mutations["jobPosting.delete"](db, { id: "p1" });
    expect(db.applications.some((a) => a.id === "a1")).toBe(false);
    expect(queries["reminder.list"](db).some((r) => r.applicationId === "a1")).toBe(false);
    mutations["application.updateStatus"](db, { id: "a2", status: "rejected" });
    expect(db.reminders.find((r) => r.id === "m3").status).toBe("cancelled");
  });

  it("sends reminders once they're due", () => {
    const db = makeSampleData();
    expect(sendDueReminders(db)).toBe(false);
    expect(sendDueReminders(db, new Date(Date.now() + 2 * 86_400_000).toISOString())).toBe(true);
    expect(db.reminders.find((r) => r.id === "m2").status).toBe("sent");
  });
});

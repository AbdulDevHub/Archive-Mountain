"use client";

import { Check } from "lucide-react";
import { trpc } from "@/lib/trpc/client";
import { compareSkills, type SkillMatch } from "@/lib/skills";
import { Card, CardBody, CardHeader } from "./ui/Card";

/** Share of the posting's skills that the resume names, as a bar and a number */
export function SkillBar({ match }: { match: SkillMatch }) {
  return (
    <div className="flex items-center gap-3">
      <progress
        value={match.percent}
        max={100}
        aria-label="Skill Match"
        className="h-2 w-full appearance-none overflow-hidden rounded-full bg-slate-200 [&::-moz-progress-bar]:bg-accent-600 [&::-webkit-progress-bar]:bg-slate-200 [&::-webkit-progress-value]:bg-accent-600"
      />
      <span className="shrink-0 text-sm font-medium tabular-nums text-slate-700">{match.percent}%</span>
    </div>
  );
}

function SkillList({ title, skills, className }: { title: string; skills: string[]; className: string }) {
  return (
    <div>
      <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
      <ul className="mt-2 flex flex-wrap gap-2">
        {skills.length === 0 && <li className="text-sm text-slate-600">None</li>}
        {skills.map((skill) => (
          <li key={skill} className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-sm font-medium ring-1 ring-inset ${className}`}>
            {title === "You Have" && <Check className="h-3.5 w-3.5" />}
            {skill}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SkillMatchCard({ resumeId, jobPostingId }: { resumeId: string; jobPostingId: string }) {
  const resume = trpc.resume.list.useQuery().data?.find((r) => r.id === resumeId);
  const posting = trpc.jobPosting.list.useQuery().data?.find((p) => p.id === jobPostingId);
  if (!resume || !posting) return null;

  const match = compareSkills(resume.text, posting.description);

  return (
    <Card>
      <CardHeader title="Skill Match" description={`Your "${resume.label}" resume against this posting`} />
      <CardBody>
        {match ? (
          <div className="space-y-5">
            <SkillBar match={match} />
            <div className="grid gap-5 sm:grid-cols-2">
              <SkillList title="You Have" skills={match.have} className="bg-emerald-50 text-emerald-800 ring-emerald-600/20" />
              <SkillList title="Missing" skills={match.missing} className="bg-amber-50 text-amber-800 ring-amber-600/20" />
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-600">This posting doesn&apos;t name any skills we recognise.</p>
        )}
      </CardBody>
    </Card>
  );
}

"use client";

import Link from "next/link";
import { useState } from "react";
import { Search } from "lucide-react";
import { Card, CardBody } from "@/app/components/ui/Card";
import { StatusBadge } from "@/app/components/ui/StatusBadge";
import { Select, TextInput } from "@/app/components/ui/FormFields";
import { SkillBar } from "@/app/components/SkillMatch";
import type { SkillMatch } from "@/lib/skills";

export type ListedApplication = {
  id: string;
  company: string;
  role: string;
  notes: string | null;
  status: string;
  createdAt: string | Date;
  match: SkillMatch | null;
};

const STAGES = ["saved", "applied", "interviewing", "offer", "accepted", "rejected", "withdrawn"];

const SORTS = {
  newest: (a: ListedApplication, b: ListedApplication) => +new Date(b.createdAt) - +new Date(a.createdAt),
  match: (a: ListedApplication, b: ListedApplication) => (b.match?.percent ?? -1) - (a.match?.percent ?? -1),
  company: (a: ListedApplication, b: ListedApplication) => a.company.localeCompare(b.company),
};

/** The applications with stage filters, search and sorting. The stage counts double as a pipeline overview. */
export function ApplicationList({ applications }: { applications: ListedApplication[] }) {
  const [stage, setStage] = useState("all");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<keyof typeof SORTS>("newest");

  const count = (s: string) => applications.filter((a) => a.status === s).length;
  const stages = ["all", ...STAGES.filter((s) => count(s) > 0 || s === stage)];
  const needle = query.trim().toLowerCase();
  const shown = applications
    .filter((a) => stage === "all" || a.status === stage)
    .filter((a) => `${a.role} ${a.company} ${a.notes ?? ""}`.toLowerCase().includes(needle))
    .sort(SORTS[sort]);

  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter by stage">
        {stages.map((s) => (
          <button
            key={s}
            onClick={() => setStage(s)}
            aria-pressed={stage === s}
            className={`min-h-11 rounded-full px-4 text-sm font-medium capitalize transition-colors ${
              stage === s ? "bg-brand-600 text-white" : "bg-white text-slate-700 ring-1 ring-inset ring-slate-300 hover:bg-slate-100"
            }`}
          >
            {s} <span className="ml-1 tabular-nums">{s === "all" ? applications.length : count(s)}</span>
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-3 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <TextInput
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search role, company or notes"
            aria-label="Search applications"
            className="min-h-11 pl-9"
          />
        </div>
        <Select value={sort} onChange={(e) => setSort(e.target.value as keyof typeof SORTS)} aria-label="Sort applications" className="min-h-11 sm:w-48">
          <option value="newest">Newest first</option>
          <option value="match">Best match first</option>
          <option value="company">Company A to Z</option>
        </Select>
      </div>

      {shown.length === 0 && (
        <Card>
          <CardBody className="text-sm text-slate-600">
            Nothing matches.{" "}
            <button
              onClick={() => {
                setStage("all");
                setQuery("");
              }}
              className="font-medium text-brand-600 hover:text-brand-700"
            >
              Show all applications
            </button>
          </CardBody>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2">
        {shown.map((app) => (
          <Card key={app.id} hover className="relative">
            <CardBody className="flex h-full flex-col">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  {/* The link covers the whole card */}
                  <Link href={`/applications/${app.id}`} className="font-medium text-slate-900 after:absolute after:inset-0 hover:text-brand-600">
                    {app.role}
                  </Link>
                  <p className="text-sm text-slate-600">{app.company}</p>
                </div>
                <StatusBadge status={app.status} />
              </div>
              {app.notes && <p className="mt-3 line-clamp-2 text-sm text-slate-600">{app.notes}</p>}
              <div className="mt-auto flex items-center justify-between gap-6 pt-4">
                <span className="shrink-0 text-sm text-slate-500">{new Date(app.createdAt).toLocaleDateString()}</span>
                {app.match && (
                  <div className="w-40">
                    <SkillBar match={app.match} />
                  </div>
                )}
              </div>
            </CardBody>
          </Card>
        ))}
      </div>
    </>
  );
}

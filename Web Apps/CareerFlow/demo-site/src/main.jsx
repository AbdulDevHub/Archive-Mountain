import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { Briefcase, RotateCcw } from "lucide-react";
import { ApplicationDetail } from "@/app/applications/[id]/ApplicationDetail";
import NewApplicationPage from "@/app/applications/new/page";
import { PageContainer, PageHeader } from "@/app/components/ui/PageContainer";
import { DashboardContent } from "@/app/dashboard/DashboardContent";
import { BatchMatchContent } from "@/app/match/BatchMatchContent";
import { RemindersContent } from "@/app/reminders/RemindersContent";
import { resetDemo } from "./fakeTrpc.js";
import Link, { usePathname } from "./router.jsx";
import "./demo.css";

const LINKS = [
  ["/dashboard", "Dashboard"],
  ["/match", "Match"],
  ["/reminders", "Reminders"],
];

function Screen({ path }) {
  if (path === "/applications/new") return <NewApplicationPage />;
  if (path.startsWith("/applications/")) return <ApplicationDetail applicationId={path.split("/")[2]} />;
  if (path === "/match") return <BatchMatchContent />;
  if (path === "/reminders") return <RemindersContent />;
  return (
    <PageContainer>
      <PageHeader title="Dashboard" description="Your job search at a glance." />
      <DashboardContent />
    </PageContainer>
  );
}

function App() {
  const path = usePathname();
  useEffect(() => {
    scrollTo({ top: 0, behavior: "instant" });
  }, [path]);

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white">
        <nav className="mx-auto flex h-16 w-full max-w-7xl items-center gap-1 px-4 sm:px-6 lg:px-8">
          <Link href="/dashboard" aria-label="CareerFlow" className="mr-1 flex min-h-11 items-center gap-2 font-semibold text-slate-900 sm:mr-4">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-600 text-white">
              <Briefcase className="h-4 w-4" />
            </span>
            <span className="hidden sm:inline">CareerFlow</span>
          </Link>
          {LINKS.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              aria-current={path === href ? "page" : undefined}
              className={`flex min-h-11 items-center rounded-lg px-3 text-sm font-medium transition-colors ${
                path === href ? "bg-brand-50 text-brand-700" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}
            >
              {label}
            </Link>
          ))}
        </nav>
      </header>

      <div className="border-b border-brand-200 bg-brand-50">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center gap-x-4 px-4 py-1 text-sm text-brand-900 sm:px-6 lg:px-8">
          <p className="py-2">This is a demo with made-up jobs. Your changes stay in this browser.</p>
          <button
            onClick={() => {
              resetDemo();
              location.hash = "/dashboard";
            }}
            className="inline-flex min-h-11 items-center gap-1.5 font-medium text-brand-700 hover:text-brand-900"
          >
            <RotateCcw className="h-4 w-4" /> Start Over
          </button>
        </div>
      </div>

      <Screen key={path} path={path} />

      <footer className="border-t border-slate-200 bg-white">
        <p className="mx-auto w-full max-w-7xl px-4 py-6 text-sm text-slate-600 sm:px-6 lg:px-8">
          The full app adds accounts, a Postgres database and a background worker for reminders.{" "}
          <a className="font-medium text-brand-600 hover:text-brand-700" href="https://github.com/AbdulDevHub/Archive-Mountain/tree/main/Web%20Apps/CareerFlow">
            See the code
          </a>
        </p>
      </footer>
    </>
  );
}

createRoot(document.getElementById("root")).render(<App />);

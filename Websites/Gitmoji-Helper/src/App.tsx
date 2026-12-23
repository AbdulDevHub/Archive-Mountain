import { useEffect, useMemo, useRef, useState } from "react";
import { preloadEmbedder } from "./lib/embeddings";
import { rankGitmojis, type RankedMatch } from "./lib/rank";
import "./App.css";

type ModelState = "loading" | "ready" | "error";

const EXAMPLES = ["Fix the menu closing on scroll", "Add a dark theme", "Rename the settings page"];

/** "fix menu" → "Fix menu". Leaves names such as `useState` alone. */
function sentenceCase(text: string): string {
  const [first = "", ...rest] = text.trim().replace(/\.$/, "").split(" ");
  const isName = /[A-Z_./]/.test(first.slice(1));
  return [isName ? first : first.charAt(0).toUpperCase() + first.slice(1), ...rest].join(" ");
}

const THEME_KEY = "gitmoji-helper:theme";

/** The page opens in light colours; index.html applies a remembered choice before the first paint */
function ThemeToggle() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");

  function toggle() {
    const next = !dark;
    setDark(next);
    document.documentElement.dataset.theme = next ? "dark" : "light";
    try {
      localStorage.setItem(THEME_KEY, next ? "dark" : "light");
    } catch {
      // Not remembered, but it still works for this visit
    }
  }

  return (
    <button type="button" className="theme" onClick={toggle}>
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {dark ? (
          <path d="M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.3 5.3l1.4 1.4M17.3 17.3l1.4 1.4M5.3 18.7l1.4-1.4M17.3 6.7l1.4-1.4" />
        ) : (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.500 8.500 0 1 0 10.500 10.500Z" />
        )}
      </svg>
      {dark ? "Light Mode" : "Dark Mode"}
    </button>
  );
}

export default function App() {
  const [modelState, setModelState] = useState<ModelState>("loading");
  const [loadPct, setLoadPct] = useState(0);
  const [input, setInput] = useState("");
  const [scope, setScope] = useState("");
  const [matches, setMatches] = useState<RankedMatch[]>([]);
  const [matchedInput, setMatchedInput] = useState("");
  const [chosen, setChosen] = useState(0);
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef(0);

  useEffect(() => {
    preloadEmbedder(setLoadPct)
      .then(() => setModelState("ready"))
      .catch((err) => {
        console.error(err);
        setModelState("error");
      });
  }, []);

  // Match shortly after typing stops. `stale` drops answers to older text.
  useEffect(() => {
    if (modelState !== "ready") return;
    let stale = false;
    const timer = setTimeout(async () => {
      const results = await rankGitmojis(input, 6);
      if (stale) return;
      setMatches(results);
      setMatchedInput(input);
      setChosen(0);
    }, 220);
    return () => {
      stale = true;
      clearTimeout(timer);
    };
  }, [input, modelState]);

  const selected = matches[chosen];
  const commitMessage = useMemo(() => {
    if (!selected || !input.trim()) return "";
    const type = scope.trim() ? `${selected.type}(${scope.trim()})` : selected.type;
    return `${selected.emoji} ${type}: ${sentenceCase(input)}`;
  }, [selected, input, scope]);

  async function copy() {
    // Until the new text is matched, the emoji still belongs to the old text
    if (!commitMessage || input !== matchedInput) return;
    await navigator.clipboard.writeText(commitMessage);
    setCopied(true);
    clearTimeout(copiedTimer.current);
    copiedTimer.current = window.setTimeout(() => setCopied(false), 1800);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter") {
      e.preventDefault();
      copy();
    } else if (matches.length && (e.key === "ArrowDown" || e.key === "ArrowUp")) {
      e.preventDefault();
      setChosen((i) => (i + (e.key === "ArrowDown" ? 1 : -1) + matches.length) % matches.length);
    }
  }

  const unsure = matches.length > 0 && matches[0].confidence < 0.75;

  return (
    <main>
      <ThemeToggle />
      <div className="write">
        <h1>Gitmoji Helper</h1>
        <p className="intro">Say what you changed. Get the commit message.</p>

        <div className="fields">
          <label className="change">
            What Changed?
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Fix the menu closing on scroll"
              autoComplete="off"
              autoFocus
            />
          </label>
          <label className="scope">
            Scope
            <input
              type="text"
              value={scope}
              onChange={(e) => setScope(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Optional"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
            />
          </label>
        </div>

        <section className={`message ${commitMessage ? "has-message" : ""}`} aria-label="Commit message">
          <output>
            {commitMessage ||
              (modelState === "loading"
                ? `Getting ready… ${loadPct}%`
                : modelState === "error"
                  ? "The matcher didn't load. Check your connection and reload the page."
                  : "Your commit message will appear here.")}
          </output>
          <button type="button" onClick={copy} disabled={!commitMessage}>
            {copied ? "Copied" : "Copy"}
          </button>
        </section>
        <p className="note">The matching runs in your browser, so your text isn't sent anywhere.</p>
      </div>

      {matches.length > 0 && input.trim() ? (
        <section className="pick" aria-labelledby="matches-title">
          <h2 id="matches-title">{unsure ? "Not Sure About These" : "Best Matches"}</h2>
          {unsure && <p className="hint">Try naming the thing you changed, such as a button, a test or a file.</p>}
          <ul>
            {matches.map((m, i) => (
              <li key={m.emoji}>
                <button type="button" className="match" aria-pressed={i === chosen} onClick={() => setChosen(i)}>
                  <span className="emoji" aria-hidden="true">
                    {m.emoji}
                  </span>
                  <span className="type">{m.type}</span>
                  <span className="desc">{m.description}</span>
                </button>
              </li>
            ))}
          </ul>
          <p className="keys">
            <kbd>↑</kbd> <kbd>↓</kbd> to choose, <kbd>Enter</kbd> to copy
          </p>
        </section>
      ) : (
        <section className="pick" aria-labelledby="examples-title">
          <h2 id="examples-title">Try One Of These</h2>
          <div className="examples">
            {EXAMPLES.map((text) => (
              <button type="button" key={text} onClick={() => setInput(text)}>
                {text}
              </button>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

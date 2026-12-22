import { useSyncExternalStore } from "react";

// Hash addresses (#/dashboard), so the demo works from any folder without server rules
const subscribe = (fn) => {
  addEventListener("hashchange", fn);
  return () => removeEventListener("hashchange", fn);
};

export const usePathname = () => useSyncExternalStore(subscribe, () => location.hash.slice(1) || "/dashboard");

const router = { push: (href) => (location.hash = href) };
export const useRouter = () => router;

export default function Link({ href, ...props }) {
  return <a href={`#${href}`} {...props} />;
}

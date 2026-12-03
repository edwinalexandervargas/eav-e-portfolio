import { useEffect, useState, type ReactNode } from "react";
import { BorderBeam } from "border-beam";

type Theme = "dark" | "light";

// The site sets data-theme="light" on <html> for light mode; dark is the default.
const readTheme = (): Theme =>
  typeof document !== "undefined" && document.documentElement.dataset.theme === "light" ? "light" : "dark";

/** Gold beam rotating around the contact form that follows the site's theme toggle. */
export default function ContactBeam({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<Theme>("dark");

  useEffect(() => {
    setTheme(readTheme());
    const observer = new MutationObserver(() => setTheme(readTheme()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  return (
    <BorderBeam size="md" colorVariant="gold" staticColors strength={0.7} theme={theme} borderRadius={16}>
      {children}
    </BorderBeam>
  );
}

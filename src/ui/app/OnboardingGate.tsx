import { useEffect, useState } from "react";
import { useAppContext } from "./AppProvider";
import "./OnboardingGate.css";

type OnboardingMode = "none" | "web";

const WEB_ONBOARDING_KEY = "budgeting_onboarding_web_v1";

export function OnboardingGate() {
  const { loading } = useAppContext();
  const [mode, setMode] = useState<OnboardingMode>("none");

  useEffect(() => {
    if (loading) return;

    const standalone =
      window.matchMedia?.("(display-mode: standalone)")?.matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    const webDone = localStorage.getItem(WEB_ONBOARDING_KEY) === "done";
    if (!standalone && !webDone) {
      setMode("web");
      return;
    }

    setMode("none");
  }, [loading]);

  const closeWebOnboarding = () => {
    localStorage.setItem(WEB_ONBOARDING_KEY, "done");
    setMode("none");
  };

  if (mode === "none") return null;

  return (
    <div className="onboarding-overlay" role="dialog" aria-modal="true">
      <div className="onboarding-card">
        {mode === "web" ? (
          <>
            <h2>Install this app on iPhone</h2>
            <ol>
              <li>Open this page in Safari.</li>
              <li>Tap Share.</li>
              <li>Choose Add to Home Screen.</li>
              <li>Open the installed app from the icon.</li>
            </ol>
            <button type="button" className="onboarding-btn" onClick={closeWebOnboarding}>
              I understood
            </button>
          </>
        ) : null}
      </div>
    </div>
  );
}


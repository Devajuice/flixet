"use client";

import { useEffect, useState } from "react";
import { Film } from "lucide-react";

export default function LoadingScreen() {
  const [visible, setVisible] = useState(true);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    const reduceMotion =
      window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches ?? false;

    // Hold briefly for the branded splash, then fade out.
    const hold = reduceMotion ? 0 : 700;
    const exit = reduceMotion ? 0 : 1200;
    const t1 = window.setTimeout(() => setLeaving(true), hold);
    const t2 = window.setTimeout(() => setVisible(false), exit);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, []);

  if (!visible) return null;

  return (
    <div className={`loading-screen${leaving ? " is-leaving" : ""}`} aria-hidden="true">
      <div className="loading-screen-inner">
        <div className="loading-screen-logo">
          <div className="loading-screen-icon">
            <Film size={30} fill="white" color="white" strokeWidth={0} />
          </div>
          <span className="loading-screen-wordmark">Flixet</span>
        </div>
        <div className="loading-screen-bar" role="presentation">
          <div className="loading-screen-bar-fill" />
        </div>
      </div>
    </div>
  );
}

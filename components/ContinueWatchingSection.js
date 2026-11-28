"use client";
import { useContinueWatching } from "@/context/ContinueWatchingContext";
import ContinueWatchingCard from "./ContinueWatchingCard";

export default function ContinueWatchingSection() {
  const { continueWatching } = useContinueWatching();
  if (continueWatching.length === 0) return null;

  return (
    <section className="cw-section">
      <div className="cw-header">
        <div>
          <p className="cw-eyebrow">Keep watching</p>
          <h2 className="cw-heading">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <polygon points="5 3 19 12 5 21 5 3" />
            </svg>
            Continue Watching
          </h2>
        </div>
        <p className="cw-subtitle">Pick up where you left off</p>
      </div>

      <div className="cw-row" role="list" aria-label="Continue watching">
        {continueWatching.map((item) => (
          <div role="listitem" key={`${item.type}-${item.id}`} className="cw-row-item">
            <ContinueWatchingCard item={item} />
          </div>
        ))}
      </div>

      <style jsx>{`
        .cw-section {
          margin: 32px 0 40px;
        }
        .cw-header {
          display: flex;
          align-items: flex-end;
          justify-content: space-between;
          gap: 16px;
          margin-bottom: 18px;
        }
        .cw-eyebrow {
          margin: 0 0 6px;
          font-size: 11px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: uppercase;
          color: var(--accent);
        }
        .cw-heading {
          margin: 0;
          display: inline-flex;
          align-items: center;
          gap: 10px;
          font-size: clamp(1.25rem, 2.4vw, 1.75rem);
          font-weight: 800;
          letter-spacing: -0.02em;
          color: var(--text-primary);
        }
        .cw-heading svg {
          color: var(--accent);
          flex-shrink: 0;
        }
        .cw-subtitle {
          margin: 0;
          font-size: 0.875rem;
          color: var(--text-tertiary);
          white-space: nowrap;
        }
        .cw-row {
          display: flex;
          gap: 16px;
          overflow-x: auto;
          padding: 2px 2px 8px;
          scroll-snap-type: x proximity;
          -webkit-overflow-scrolling: touch;
          scrollbar-width: thin;
        }
        .cw-row::-webkit-scrollbar {
          height: 8px;
        }
        .cw-row::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.18);
          border-radius: 999px;
        }
        .cw-row-item {
          scroll-snap-align: start;
        }
        @media (max-width: 640px) {
          .cw-header {
            flex-direction: column;
            align-items: flex-start;
            gap: 4px;
            margin-bottom: 14px;
          }
          .cw-subtitle { white-space: normal; }
          .cw-row { gap: 12px; }
        }
      `}</style>
    </section>
  );
}

"use client";
import Link from "next/link";
import Image from "next/image";
import { Play, Trash2 } from "lucide-react";
import { useContinueWatching } from "@/context/ContinueWatchingContext";

export default function ContinueWatchingCard({ item }) {
  const { removeFromContinueWatching } = useContinueWatching();

  const handleRemove = (e) => {
    e.preventDefault();
    e.stopPropagation();
    removeFromContinueWatching(item.id, item.type);
  };

  const episodeInfo =
    item.type === "tv" && item.season && item.episode
      ? `S${item.season} · E${item.episode}`
      : null;

  const progressPercent = Math.min(Math.max(item.progress || 0, 0), 100);
  const runtimeMinutes = Number(item.runtime) || 0;
  const remainingMinutes =
    runtimeMinutes > 0 ? Math.max(0, Math.round(runtimeMinutes * (1 - progressPercent / 100))) : null;

  const imageUrl = item.backdrop_path
    ? `https://image.tmdb.org/t/p/w780${item.backdrop_path}`
    : item.poster_path
      ? `https://image.tmdb.org/t/p/w500${item.poster_path}`
      : "/placeholder.png";

  const linkUrl =
    item.type === "tv"
      ? `/tv/${item.id}?season=${item.season}&episode=${item.episode}`
      : `/movie/${item.id}`;

  const title = item.title || item.name || "Untitled";

  return (
    <article className="cw-card">
      <Link href={linkUrl} className="cw-media-link" aria-label={`Continue watching ${title}${episodeInfo ? ` ${episodeInfo}` : ""}`}>
        <div className="cw-media">
          <Image
            src={imageUrl}
            alt={title}
            fill
            sizes="(max-width: 640px) 80vw, (max-width: 1024px) 320px, 360px"
            style={{ objectFit: "cover" }}
          />
          <div className="cw-media-overlay" />
          <div className="cw-badges">
            <span className="cw-type">{item.type === "tv" ? "TV Series" : "Movie"}</span>
            {episodeInfo && <span className="cw-episode">{episodeInfo}</span>}
          </div>
          <div className="cw-play">
            <span className="cw-play-circle">
              <Play size={18} fill="currentColor" color="currentColor" style={{ marginLeft: 2 }} />
            </span>
          </div>
        </div>
      </Link>

      <div className="cw-progress" aria-hidden="true">
        <div className="cw-progress-fill" style={{ width: `${progressPercent}%` }} />
      </div>

      <div className="cw-body">
        <div className="cw-info">
          <h3 className="cw-title" title={title}>{title}</h3>
          <p className="cw-meta">
            {episodeInfo ? episodeInfo : item.type === "tv" ? "Series" : "Movie"}
            {remainingMinutes != null && remainingMinutes > 0 ? ` • ${remainingMinutes} min left` : progressPercent > 0 ? ` • ${progressPercent}% watched` : ""}
          </p>
        </div>

        <div className="cw-actions">
          <button type="button" className="cw-remove" onClick={handleRemove} aria-label={`Remove ${title} from continue watching`}>
            <Trash2 size={14} />
            Remove
          </button>
        </div>
      </div>

      <style jsx>{`
        .cw-card {
          flex: 0 0 280px;
          width: 280px;
          display: flex;
          flex-direction: column;
          background: linear-gradient(180deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.025) 100%);
          border: 1px solid rgba(255,255,255,0.1);
          border-radius: 18px;
          overflow: hidden;
          box-shadow: 0 10px 30px rgba(0,0,0,0.28);
          transition: transform 0.25s ease, border-color 0.25s ease, box-shadow 0.25s ease;
        }
        .cw-card:hover {
          transform: translateY(-4px);
          border-color: rgba(255,255,255,0.18);
          box-shadow: 0 18px 40px rgba(0,0,0,0.38);
        }
        .cw-media-link {
          display: block;
          color: inherit;
          text-decoration: none;
        }
        .cw-media {
          position: relative;
          aspect-ratio: 16 / 9;
          background: var(--bg-tertiary);
          overflow: hidden;
        }
        .cw-media :global(img) {
          transition: transform 0.45s ease, filter 0.35s ease;
        }
        .cw-card:hover .cw-media :global(img) {
          transform: scale(1.04);
          filter: brightness(0.74);
        }
        .cw-media-overlay {
          position: absolute;
          inset: 0;
          background: linear-gradient(to top, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.05) 45%, rgba(0,0,0,0.15) 100%);
          pointer-events: none;
        }
        .cw-badges {
          position: absolute;
          left: 12px;
          top: 12px;
          display: flex;
          gap: 8px;
          z-index: 2;
        }
        .cw-type, .cw-episode {
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 0.05em;
          text-transform: uppercase;
          padding: 5px 9px;
          border-radius: 999px;
          backdrop-filter: blur(8px);
          -webkit-backdrop-filter: blur(8px);
        }
        .cw-type {
          color: #fff;
          background: rgba(0,0,0,0.5);
          border: 1px solid rgba(255,255,255,0.14);
        }
        .cw-episode {
          color: #fff;
          background: rgba(229,9,20,0.82);
          border: 1px solid rgba(229,9,20,0.35);
        }
        .cw-play {
          position: absolute;
          inset: 0;
          display: flex;
          align-items: center;
          justify-content: center;
          pointer-events: none;
        }
        .cw-play-circle {
          width: 50px;
          height: 50px;
          border-radius: 50%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          background: rgba(255,255,255,0.95);
          color: #0a0a0a;
          box-shadow: 0 8px 24px rgba(0,0,0,0.35);
          transition: transform 0.25s ease;
        }
        .cw-card:hover .cw-play-circle { transform: scale(1.05); }
        .cw-progress {
          height: 4px;
          background: rgba(255,255,255,0.12);
        }
        .cw-progress-fill {
          height: 100%;
          background: linear-gradient(90deg, #e50914, #ff5a67);
          box-shadow: 0 0 12px rgba(229,9,20,0.35);
        }
        .cw-body {
          padding: 14px;
          display: flex;
          flex-direction: column;
          gap: 14px;
          flex: 1;
        }
        .cw-title {
          margin: 0 0 6px;
          font-size: 1rem;
          font-weight: 700;
          line-height: 1.3;
          color: var(--text-primary);
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }
        .cw-meta {
          margin: 0;
          font-size: 0.82rem;
          color: var(--text-tertiary);
          line-height: 1.4;
        }
        .cw-actions {
          display: flex;
          gap: 10px;
          margin-top: auto;
        }
        .cw-remove {
          width: 100%;
          display: inline-flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          padding: 10px 12px;
          border-radius: 10px;
          font-size: 0.82rem;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          background: rgba(255,255,255,0.04);
          color: var(--text-secondary);
          border: 1px solid rgba(255,255,255,0.12);
        }
        .cw-remove:hover {
          background: rgba(220,38,38,0.12);
          border-color: rgba(220,38,38,0.35);
          color: #ff6b6b;
        }
        @media (max-width: 768px) {
          .cw-card { flex-basis: 260px; width: 260px; }
        }
        @media (max-width: 480px) {
          .cw-card { flex-basis: 76vw; width: 76vw; max-width: 280px; }
          .cw-body { padding: 12px; gap: 12px; }
          .cw-actions { gap: 8px; }
          .cw-remove { padding: 10px 8px; font-size: 0.8rem; gap: 6px; }
        }
      `}</style>
    </article>
  );
}

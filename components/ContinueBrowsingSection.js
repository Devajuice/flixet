"use client";
import { useMemo } from "react";
import { useHistory } from "@/context/HistoryContext";
import { useContinueWatching } from "@/context/ContinueWatchingContext";
import MediaCard from "@/components/MediaCard";
import ScrollRow from "@/components/ScrollRow";

export default function ContinueBrowsingSection() {
  const { history } = useHistory();
  const { continueWatching } = useContinueWatching();

  const items = useMemo(() => {
    const playingKeys = new Set(
      (continueWatching || []).map((i) => `${i.type}-${i.id}`)
    );
    return (history || [])
      .filter((i) => i && i.id && i.type && !playingKeys.has(`${i.type}-${i.id}`))
      .slice(0, 20);
  }, [history, continueWatching]);

  if (items.length === 0) return null;

  return (
    <ScrollRow title="Continue Browsing" subtitle="Visited titles you haven't played yet">
      {items.map((item, index) => (
        <MediaCard
          key={`${item.type}-${item.id}`}
          item={item}
          type={item.type}
          index={index}
        />
      ))}
    </ScrollRow>
  );
}

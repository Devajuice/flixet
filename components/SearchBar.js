"use client";
import { useState, useEffect, useMemo, useRef } from "react";
import { Search, X, Film, Tv, Star } from "lucide-react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import { searchMulti } from "@/lib/tmdbClient";

const IMG = "https://image.tmdb.org/t/p";

function createDebounced(fn, delay) {
  let timer;
  const debounced = function (...args) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), delay);
  };
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

export default function SearchBar({ autoFocus }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [focused, setFocused] = useState(false);
  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const router = useRouter();
  const requestIdRef = useRef(0);
  const abortRef = useRef(null);
  const cacheRef = useRef(new Map());

  useEffect(() => {
    if (!autoFocus) return;
    const isDesktop = window.matchMedia?.("(hover: hover) and (pointer: fine)").matches;
    if (isDesktop) inputRef.current?.focus();
  }, [autoFocus]);

  const runSearch = useMemo(
    () =>
      async (searchQuery) => {
        const normalizedQuery = searchQuery.trim().toLowerCase();
        const cached = cacheRef.current.get(normalizedQuery);
        if (cached) {
          requestIdRef.current++;
          abortRef.current?.abort();
          setResults(cached);
          setIsOpen(true);
          setLoading(false);
          return;
        }

        const requestId = ++requestIdRef.current;
        const controller = new AbortController();
        abortRef.current?.abort();
        abortRef.current = controller;

        setLoading(true);
        try {
          const data = await searchMulti(searchQuery, 1, {
            signal: controller.signal,
          });

          // Ignore responses that a newer keystroke has already superseded.
          if (requestId !== requestIdRef.current) return;

          const filtered = (data.results || [])
            .filter(
              (item) => item.media_type === "movie" || item.media_type === "tv",
            )
            .filter((item) => item.poster_path)
            .slice(0, 8);
          cacheRef.current.set(normalizedQuery, filtered);
          setResults(filtered);
          setIsOpen(true);
        } catch (error) {
          if (error.name === "AbortError") return;
          if (requestId !== requestIdRef.current) return;
          console.error("Search error:", error);
          setResults([]);
        } finally {
          if (requestId === requestIdRef.current) setLoading(false);
        }
      },
    [],
  );

  const debouncedSearch = useMemo(
    () =>
      createDebounced((searchQuery) => {
        const normalizedQuery = searchQuery.trim();
        if (normalizedQuery.length >= 2) {
          runSearch(normalizedQuery);
        } else {
          requestIdRef.current++;
          abortRef.current?.abort();
          setResults([]);
          setIsOpen(false);
          setLoading(false);
        }
      }, 300),
    [runSearch],
  );

  useEffect(() => {
    debouncedSearch(query);
  }, [query, debouncedSearch]);

  useEffect(
    () => () => {
      debouncedSearch.cancel();
      abortRef.current?.abort();
    },
    [debouncedSearch],
  );

  useEffect(() => {
    function handleClickOutside(event) {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsOpen(false);
        setFocused(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleResultClick = (item) => {
    const path =
      item.media_type === "movie" ? `/movie/${item.id}` : `/tv/${item.id}`;
    router.push(path);
    setQuery("");
    setResults([]);
    setIsOpen(false);
    setFocused(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (query.trim().length >= 2) {
      router.push(`/search?q=${encodeURIComponent(query.trim())}`);
      setIsOpen(false);
    }
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setIsOpen(false);
  };

  return (
    <div ref={searchRef} style={{ position: "relative", width: "100%" }}>
      <form onSubmit={handleSubmit}>
        <div
          style={{
            position: "relative",
            display: "flex",
            alignItems: "center",
          }}
        >
          <Search
            size={16}
            style={{
              position: "absolute",
              left: 12,
              color: focused ? "var(--accent)" : "var(--text-tertiary)",
              pointerEvents: "none",
              zIndex: 1,
              transition: "color 0.2s ease",
            }}
          />
          <input
            ref={inputRef}
            type="text"
            placeholder="Search movies, TV shows..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onFocus={() => {
              setFocused(true);
              if (results.length > 0) setIsOpen(true);
            }}
            onBlur={(e) => {
              if (!searchRef.current?.contains(e.relatedTarget)) {
                setFocused(false);
              }
            }}
            // Enter submits via the form onSubmit handler.
            autoComplete="off"
            aria-label="Search movies and TV shows"
            role="searchbox"
            aria-autocomplete="list"
            style={{
              width: "100%",
              padding: "8px 36px 8px 36px",
              background: focused
                ? "rgba(255,255,255,0.06)"
                : "rgba(255,255,255,0.04)",
              border: `1px solid ${focused ? "var(--accent-border)" : "var(--border)"}`,
              borderRadius: "var(--radius-lg)",
              color: "var(--text-primary)",
              fontSize: "var(--text-sm)",
              fontFamily: "var(--font-sans)",
              transition: "all 0.2s ease",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={clearSearch}
              aria-label="Clear search"
              style={{
                position: "absolute",
                right: 10,
                color: "var(--text-tertiary)",
                cursor: "pointer",
                padding: 4,
                display: "flex",
                transition: "color 0.2s ease",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.color = "var(--text-secondary)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.color = "var(--text-tertiary)")
              }
            >
              <X size={14} />
            </button>
          )}
        </div>
      </form>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.15 }}
            style={{
              position: "absolute",
              top: "calc(100% + 8px)",
              left: -12,
              right: -12,
              background: "rgba(10, 10, 10, 0.88)",
              backdropFilter: "blur(20px) saturate(1.4)",
              WebkitBackdropFilter: "blur(20px) saturate(1.4)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 18,
              maxHeight: "min(480px, 60vh)",
              overflowY: "auto",
              zIndex: 1000,
              boxShadow: "var(--shadow-xl)",
              padding: 6,
            }}
          >
            {loading ? (
              <div
                style={{
                  padding: "24px 16px",
                  textAlign: "center",
                  color: "var(--text-tertiary)",
                  fontSize: "var(--text-sm)",
                }}
              >
                Searching...
              </div>
            ) : results.length > 0 ? (
              results.map((item, index) => (
                <SearchResult
                  key={`${item.media_type}-${item.id}`}
                  item={item}
                  onClick={() => handleResultClick(item)}
                  isLast={index === results.length - 1}
                />
              ))
            ) : (
              <div
                style={{
                  padding: "24px 16px",
                  textAlign: "center",
                  color: "var(--text-tertiary)",
                  fontSize: "var(--text-sm)",
                }}
              >
                No results found
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function SearchResult({ item, onClick, isLast }) {
  const [hovered, setHovered] = useState(false);
  const isTV = item.media_type === "tv";
  const title = item.title || item.name;
  const year =
    item.release_date || item.first_air_date
      ? new Date(item.release_date || item.first_air_date).getFullYear()
      : null;
  const poster = item.poster_path ? `${IMG}/w92${item.poster_path}` : null;

  return (
    <div
      onClick={onClick}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "10px 10px",
        cursor: "pointer",
        background: hovered ? "rgba(255,255,255,0.06)" : "transparent",
        borderRadius: 12,
        marginBottom: 2,
        borderBottom: isLast ? "none" : "1px solid rgba(255,255,255,0.05)",
        transition: "background 0.15s ease",
      }}
    >
      {poster ? (
        <Image
          src={poster}
          alt=""
          width={44}
          height={62}
          sizes="44px"
          style={{
            objectFit: "cover",
            borderRadius: "var(--radius-sm)",
            flexShrink: 0,
            background: "var(--bg-tertiary)",
          }}
        />
      ) : (
        <div
          style={{
            width: 44,
            height: 62,
            borderRadius: "var(--radius-sm)",
            flexShrink: 0,
            background: "var(--bg-tertiary)",
          }}
        />
      )}

      <div style={{ flex: 1, minWidth: 0 }}>
        <div
          style={{
            fontSize: "var(--text-sm)",
            fontWeight: "var(--font-semibold)",
            color: hovered ? "var(--text-primary)" : "var(--text-secondary)",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
            transition: "color 0.15s ease",
          }}
        >
          {title}
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            marginTop: 3,
          }}
        >
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              fontSize: 10,
              fontWeight: "var(--font-medium)",
              color: isTV ? "#fbbf24" : "var(--accent)",
            }}
          >
            {isTV ? <Tv size={10} /> : <Film size={10} />}
            {isTV ? "TV" : "Movie"}
          </span>
          {year && (
            <span style={{ fontSize: 11, color: "var(--text-tertiary)" }}>
              {year}
            </span>
          )}
          {item.vote_average > 0 && (
            <span
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 2,
                fontSize: 11,
                color: "var(--gold)",
                fontWeight: "var(--font-medium)",
              }}
            >
              <Star size={10} fill="var(--gold)" />{" "}
              {item.vote_average.toFixed(1)}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

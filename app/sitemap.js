import {
  getPopularMovies,
  getPopularTVShows,
  getTrendingMovies,
  getTrendingTVShows,
} from "@/lib/tmdb";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://flixet.devajuice.com";

export default async function sitemap() {
  const staticRoutes = [
    "",
    "/movies",
    "/tv",
    "/coming-soon/movies",
    "/coming-soon/tv",
    "/privacy",
    "/terms",
    "/dmca",
  ].map((route) => ({
    url: `${SITE_URL}${route}`,
    lastModified: new Date(),
    changeFrequency: route === "" ? "daily" : "weekly",
    priority: route === "" ? 1 : 0.7,
  }));

  const dynamicRoutes = [];

  try {
    const [popularMovies, trendingMovies, popularTV, trendingTV] =
      await Promise.all([
        getPopularMovies(1),
        getTrendingMovies(),
        getPopularTVShows(1),
        getTrendingTVShows(),
      ]);

    const movieIds = new Set();
    for (const movie of [
      ...(popularMovies?.results || []),
      ...(trendingMovies?.results || []),
    ]) {
      if (movie?.id && !movieIds.has(movie.id)) {
        movieIds.add(movie.id);
        dynamicRoutes.push({
          url: `${SITE_URL}/movie/${movie.id}`,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    }

    const tvIds = new Set();
    for (const show of [
      ...(popularTV?.results || []),
      ...(trendingTV?.results || []),
    ]) {
      if (show?.id && !tvIds.has(show.id)) {
        tvIds.add(show.id);
        dynamicRoutes.push({
          url: `${SITE_URL}/tv/${show.id}`,
          lastModified: new Date(),
          changeFrequency: "weekly",
          priority: 0.6,
        });
      }
    }
  } catch {
    // Keep static sitemap entries if TMDB is unavailable.
  }

  return [...staticRoutes, ...dynamicRoutes];
}

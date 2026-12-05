import { searchMulti } from "@/lib/tmdb";
import SearchPageWrapper from "@/components/SearchPageWrapper";

export async function generateMetadata({ searchParams }) {
  const params = await searchParams;
  const query = params.q?.trim() || "";

  return {
    title: query ? `Search "${query}" | Flixet` : "Search | Flixet",
    description: query
      ? `Search results for "${query}" on Flixet.`
      : "Search movies and TV shows on Flixet.",
    robots: {
      index: false,
      follow: true,
    },
    alternates: {
      canonical: "/search",
    },
  };
}

export default async function SearchPage({ searchParams }) {
  const params = await searchParams;
  const query = (params.q || "").trim();

  let data = { results: [] };

  if (query) {
    try {
      const rawData = await searchMulti(query);
      const results = Array.isArray(rawData?.results) ? rawData.results : [];
      data = {
        ...rawData,
        results: results.filter(
          (item) => item?.media_type === "movie" || item?.media_type === "tv",
        ),
      };
    } catch (error) {
      console.error("Search page TMDB error:", error);
      data = { results: [] };
    }
  }

  return <SearchPageWrapper query={query} data={data} />;
}

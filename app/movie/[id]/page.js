import MovieDetailsClient from "./MovieDetailsClient";
import { getMovieDetails } from "@/lib/tmdb";

const IMG = "https://image.tmdb.org/t/p";

async function fetchMovie(id) {
  return getMovieDetails(id, {
    append_to_response: "credits,videos,recommendations,watch/providers,external_ids",
  });
}

export async function generateMetadata({ params }) {
  const { id } = await params;
  try {
    const movie = await fetchMovie(id);
    const title = movie?.title ? `${movie.title} - Flixet` : "Movie - Flixet";
    const description =
      movie?.overview?.slice(0, 160)?.trim() ||
      `Watch ${movie?.title || "this movie"} on Flixet.`;
    const image = movie?.backdrop_path
      ? `${IMG}/w1280${movie.backdrop_path}`
      : movie?.poster_path
        ? `${IMG}/w500${movie.poster_path}`
        : "/og-image.png";
    return {
      title,
      description,
      alternates: {
        canonical: `/movie/${id}`,
      },
      openGraph: {
        title,
        description,
        type: "video.movie",
        url: `/movie/${id}`,
        images: [{ url: image, alt: movie?.title || "Movie" }],
      },
      twitter: {
        card: "summary_large_image",
        title,
        description,
        images: [image],
      },
    };
  } catch {
    return {
      title: "Movie - Flixet",
      description: "Watch movies on Flixet.",
    };
  }
}

export default async function MoviePage({ params }) {
  const { id } = await params;
  let initialMovie = null;
  try {
    initialMovie = await fetchMovie(id);
  } catch {
    initialMovie = null;
  }
  return <MovieDetailsClient params={params} initialMovie={initialMovie} />;
}

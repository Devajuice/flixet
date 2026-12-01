export default function robots() {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/"],
      },
    ],
    sitemap: "https://flixet.devajuice.com/sitemap.xml",
    host: "https://flixet.devajuice.com",
  };
}

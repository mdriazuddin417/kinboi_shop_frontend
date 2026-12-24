import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Kinboi.shop — Gadgets Bangladesh",
    short_name: "Kinboi",
    description:
      "Shop audio, wearables, power and everyday gadgets with cash on delivery across Bangladesh.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    background_color: "#f7f9fd",
    theme_color: "#101c34",
    icons: [
      {
        src: "/app-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/app-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}

import type { MetadataRoute } from "next";
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kinboi.shop — Gadgets Bangladesh",
    short_name: "Kinboi",
    start_url: "/",
    display: "standalone",
    background_color: "#f7f9fd",
    theme_color: "#101c34",
    icons: [192, 512].map((size) => ({
      src: "/app-" + size + ".png",
      sizes: size + "x" + size,
      type: "image/png",
    })),
  };
}

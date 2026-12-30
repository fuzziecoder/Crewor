import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Crewor",
    short_name: "Crewor",
    description: "Mobile-first event staffing and crew coordination for India.",
    start_url: "/?app=1",
    display: "standalone",
    background_color: "#FFF7FB",
    theme_color: "#0A0A0A",
    icons: [
      {
        src: "/brand/crewor-app-icon.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/brand/crewor-app-icon-dark.svg",
        sizes: "512x512",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}

import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "GIAT — Community Events, RSVP & Split-Bill",
    short_name: "GIAT",
    description:
      "Modern platform for organizing community activities, RSVP quotas, shared logistics, and transparent split-bills.",
    start_url: "/",
    display: "standalone",
    background_color: "#FAFAFA",
    theme_color: "#EA580C",
    icons: [
      {
        src: "/logo.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}

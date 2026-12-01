import type { HeroPlate } from "@/lib/use-atmosphere";

export interface GlaPlate {
  src: string;
  label: string;
  /** 24px-wide inline JPEG (~380 bytes) shown under the plate from the very
   * first paint, so the stage never shows a black frame or a half-painted one. */
  blurDataURL: string;
}

/** The GLA flagship's three pixel-registered master plates. Each is a
 * 2400×1340 progressive mozjpeg (q80, ~240–290 KB). They are served
 * unoptimized because the Cloudflare deployment has no image optimizer:
 * /_next/image would only proxy the same bytes through the Worker.
 * Never replace one in place: ship a new filename and retire the old
 * path in lib/seed-data.ts. */
export const GLA_PLATES: Record<HeroPlate, GlaPlate> = {
  day: {
    src: "/images/hero/gla-day-plate.jpg",
    label: "daylight",
    blurDataURL:
      "data:image/jpeg;base64,/9j/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAANABgDASIAAhEBAxEB/8QAGAAAAwEBAAAAAAAAAAAAAAAAAAQFAgP/xAAmEAACAQMCBQUBAAAAAAAAAAABAgMABBESIQYTMWFxBUFRUpHB/8QAFgEBAQEAAAAAAAAAAAAAAAAAAQAC/8QAFxEBAQEBAAAAAAAAAAAAAAAAAQARIf/aAAwDAQACEQMRAD8A4XHE07usIMkJO4EKktjzSierhLrSLqQMd3cyEY/ep7UnbKkcKHQp+O1aIgB5gtYg3XOnegUjNq44mveScxGVU3LNHjUPPvRUG+uXWxkYfYIBnoNz/KKyqVy//9k=",
  },
  dusk: {
    src: "/images/hero/gla-dusk-plate.jpg",
    label: "dusk",
    blurDataURL:
      "data:image/jpeg;base64,/9j/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAANABgDASIAAhEBAxEB/8QAGQAAAgMBAAAAAAAAAAAAAAAAAAUCAwQG/8QAJBAAAgEDAgYDAAAAAAAAAAAAAQIDAAQRBhITITFhkcEyQVH/xAAWAQEBAQAAAAAAAAAAAAAAAAAEAAL/xAAbEQACAgMBAAAAAAAAAAAAAAAAAQIDETFRQf/aAAwDAQACEQMRAD8AyTanlkZYVVoc8wIky3mrbfUphfgi7YFvkzORt89T2pLapHHEhCA/napmGHO8QoDnOcfdGdcdYEKc+jptT3JjJeFplUZ3OpwR7orn76d0sXIJOCEGT0HM+qKy6lwnbJen/9k=",
  },
  night: {
    src: "/images/hero/gla-night-plate.jpg",
    label: "night",
    blurDataURL:
      "data:image/jpeg;base64,/9j/2wBDAA0JCgsKCA0LCgsODg0PEyAVExISEyccHhcgLikxMC4pLSwzOko+MzZGNywtQFdBRkxOUlNSMj5aYVpQYEpRUk//2wBDAQ4ODhMREyYVFSZPNS01T09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT09PT0//wAARCAANABgDASIAAhEBAxEB/8QAGAAAAgMAAAAAAAAAAAAAAAAAAAQBBQb/xAAjEAACAgIBAgcAAAAAAAAAAAABAgMRAAQSYYEFExQhMVHw/8QAFQEBAQAAAAAAAAAAAAAAAAAAAQP/xAAZEQADAQEBAAAAAAAAAAAAAAAAAQITIQP/2gAMAwEAAhEDEQA/AMd66dysUYdL+BGCTjA1NqN5HMpUxqHdjJVX39z0GTqxwKiloA3cjHJl0vLfhoRKeN3ZsHLashmitHiU7KVYoQoss61eGJbJqNyPsKOn6sMK9KT4xmJa6j//2Q==",
  },
};

export const GLA_PLATE_ORDER: readonly HeroPlate[] = ["day", "dusk", "night"];

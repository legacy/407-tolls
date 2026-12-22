import { readFile } from "node:fs/promises";
import { join } from "node:path";

let fonts: ReturnType<typeof readFonts> | undefined;

async function readFonts() {
  // Keep the paths relative to the Next.js project so deployment tracing includes the fonts.
  const [bold, semibold] = await Promise.all([
    readFile(join(process.cwd(), "src/lib/og-fonts/Inter-Bold.ttf")),
    readFile(join(process.cwd(), "src/lib/og-fonts/Inter-SemiBold.ttf")),
  ]);
  return [
    { name: "Inter", data: bold, weight: 700 as const, style: "normal" as const },
    { name: "Inter", data: semibold, weight: 600 as const, style: "normal" as const },
  ];
}

export function loadOgFonts() {
  return (fonts ??= readFonts());
}

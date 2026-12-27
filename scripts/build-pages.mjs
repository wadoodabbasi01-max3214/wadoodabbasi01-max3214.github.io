import { spawnSync } from "node:child_process";
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const staticHome = `import LandingPage from "@/components/site/LandingPage";
import { readContent } from "@/lib/store";
import { enrichYoutubeItems } from "@/lib/youtube-resolve";

export default async function HomePage() {
  const content = await readContent();
  let youtube = content.youtube;
  try {
    youtube = await enrichYoutubeItems(content.youtube);
  } catch {
    youtube = content.youtube;
  }
  return <LandingPage content={{ ...content, youtube }} />;
}
`;

const staticMediaParams = `
export async function generateStaticParams() {
  let files: string[] = [];
  try {
    files = await fs.readdir(uploadDirectory());
  } catch {
    files = [];
  }
  return files
    .filter((name) => /^[A-Za-z0-9_-]+\\.(jpg|jpeg|png|webp|avif)$/i.test(name))
    .map((name) => ({ name }));
}
`;

async function collectSourceFiles(dir) {
  const out = [];
  for (const entry of await fs.readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...(await collectSourceFiles(full)));
    else if (/\.(ts|tsx)$/.test(entry.name)) out.push(full);
  }
  return out;
}

const originals = new Map();
async function remember(file) {
  if (!originals.has(file)) originals.set(file, await fs.readFile(file, "utf8"));
}

try {
  const appDir = path.join(root, "src", "app");
  const pageFile = path.join(appDir, "page.tsx");
  await remember(pageFile);
  await fs.writeFile(pageFile, staticHome);

  const mediaFile = path.join(appDir, "api", "media", "[name]", "route.ts");
  await remember(mediaFile);
  let media = await fs.readFile(mediaFile, "utf8");
  media = media.replace(
    'import { readUploadedImage } from "@/lib/store";',
    'import { promises as fs } from "node:fs";\nimport { readUploadedImage, uploadDirectory } from "@/lib/store";',
  );
  media = media.replace(
    'export const dynamic = "force-dynamic";',
    `export const dynamic = "force-static";\n${staticMediaParams}`,
  );
  await fs.writeFile(mediaFile, media);

  for (const file of await collectSourceFiles(appDir)) {
    const text = await fs.readFile(file, "utf8");
    if (!text.includes('export const dynamic = "force-dynamic";')) continue;
    await remember(file);
    await fs.writeFile(
      file,
      text.replaceAll('export const dynamic = "force-dynamic";', 'export const dynamic = "force-static";'),
    );
  }

  const nextBin = path.join(root, "node_modules", "next", "dist", "bin", "next");
  const result = spawnSync(process.execPath, [nextBin, "build"], {
    cwd: root,
    stdio: "inherit",
    env: { ...process.env, STATIC_EXPORT: "1" },
  });

  if (result.status !== 0) {
    process.exitCode = result.status ?? 1;
  } else {
    const out = path.join(root, "out");
    await fs.writeFile(path.join(out, ".nojekyll"), "");
    for (const entry of ["admin.html", "admin.txt", "admin", "api/admin"]) {
      await fs.rm(path.join(out, entry), { recursive: true, force: true });
    }
    console.log("Static site ready in out/");
  }
} finally {
  for (const [file, text] of originals) await fs.writeFile(file, text);
}

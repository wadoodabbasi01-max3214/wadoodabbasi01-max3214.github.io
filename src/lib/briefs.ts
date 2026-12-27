import { promises as fs } from "node:fs";
import path from "node:path";

export type Brief = {
  id: string;
  createdAt: string;
  email: string;
  title: string;
  pictures: string[];
  inspiration: string;
};

const FILE = path.join(process.cwd(), "data", "briefs.json");

async function readAll(): Promise<Brief[]> {
  try {
    const raw = await fs.readFile(FILE, "utf8");
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as Brief[]) : [];
  } catch {
    return [];
  }
}

async function writeAll(list: Brief[]): Promise<void> {
  await fs.mkdir(path.dirname(FILE), { recursive: true });
  await fs.writeFile(FILE, JSON.stringify(list, null, 2), "utf8");
}

export async function readBriefs(): Promise<Brief[]> {
  const list = await readAll();
  return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function addBrief(input: Omit<Brief, "id" | "createdAt">): Promise<Brief> {
  const brief: Brief = {
    ...input,
    id: `b-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    createdAt: new Date().toISOString(),
  };
  const list = await readAll();
  list.unshift(brief);
  await writeAll(list.slice(0, 200));
  return brief;
}

export async function clearBriefs(): Promise<void> {
  await writeAll([]);
}

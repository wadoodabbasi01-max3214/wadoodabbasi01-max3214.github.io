import { spawn } from "node:child_process";
import path from "node:path";
import { NextResponse } from "next/server";
import { isAdmin, isSameOrigin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

const LIVE_REPO = process.env.LIVE_REPO || "wadoodabbasi01-max3214/wadoodabbasi01-max3214.github.io";
const LIVE_BRANCH = process.env.LIVE_BRANCH || "main";
const LIVE_URL = `https://${LIVE_REPO.split("/")[0]}.github.io/`;

type RunResult = { code: number; output: string };

function run(command: string, args: string[], cwd: string, env: NodeJS.ProcessEnv): Promise<RunResult> {
  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, env, stdio: ["ignore", "pipe", "pipe"] });
    let output = "";
    const collect = (chunk: Buffer) => {
      output = (output + chunk.toString("utf8")).slice(-4000);
    };
    child.stdout.on("data", collect);
    child.stderr.on("data", collect);
    child.on("error", (error) => resolve({ code: 1, output: error.message }));
    child.on("close", (code) => resolve({ code: code ?? 1, output }));
  });
}

function liveToken(): string | undefined {
  return process.env.GITHUB_TOKEN_3 || process.env.GITHUB_TOKEN || process.env.GH_TOKEN;
}

async function deploy(): Promise<{ ok: boolean; error?: string; commit?: string; url?: string }> {
  const token = liveToken();
  if (!token) {
    return { ok: false, error: "Live publishing is not configured on this server." };
  }

  const root = process.cwd();
  const outDir = path.join(root, "out");

  const buildEnv: NodeJS.ProcessEnv = { ...process.env, NODE_ENV: "production" };
  const build = await run(process.execPath, [path.join(root, "scripts", "build-pages.mjs")], root, buildEnv);
  if (build.code !== 0) {
    console.error("[deploy] build failed", build.output);
    return { ok: false, error: "The site build failed before it could go live. Try publishing again." };
  }

  await run("git", ["add", "-A"], outDir, process.env);
  const diff = await run("git", ["diff", "--cached", "--quiet"], outDir, process.env);
  if (diff.code === 0) {
    const head = await run("git", ["rev-parse", "HEAD"], outDir, process.env);
    return { ok: true, commit: head.output.trim(), url: LIVE_URL };
  }

  const commit = await run(
    "git",
    [
      "-c",
      "user.name=Thumbforge Studio",
      "-c",
      "user.email=studio@thumbforge.local",
      "commit",
      "-m",
      `Publish from studio ${new Date().toISOString()}`,
    ],
    outDir,
    process.env,
  );
  if (commit.code !== 0) {
    return { ok: false, error: "The site changes could not be recorded for publishing." };
  }

  const auth = Buffer.from(`x-access-token:${token}`, "utf8").toString("base64");
  const pushEnv: NodeJS.ProcessEnv = {
    ...process.env,
    GIT_CONFIG_COUNT: "1",
    GIT_CONFIG_KEY_0: `http.https://github.com/.extraheader`,
    GIT_CONFIG_VALUE_0: `AUTHORIZATION: basic ${auth}`,
  };
  const push = await run(
    "git",
    ["push", "--force", `https://github.com/${LIVE_REPO}.git`, `HEAD:refs/heads/${LIVE_BRANCH}`],
    outDir,
    pushEnv,
  );
  if (push.code !== 0) {
    return { ok: false, error: "The site was built, but sending it to the live host failed." };
  }

  const head = await run("git", ["rev-parse", "HEAD"], outDir, process.env);
  return { ok: true, commit: head.output.trim(), url: LIVE_URL };
}

let inFlight: Promise<{ ok: boolean; error?: string; commit?: string; url?: string }> | null = null;

export async function POST(request: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: "Studio sign-in required." }, { status: 401 });
  }
  if (!isSameOrigin(request)) {
    return NextResponse.json({ error: "Request origin was not accepted." }, { status: 403 });
  }
  if (!inFlight) {
    inFlight = deploy().finally(() => {
      inFlight = null;
    });
  }
  const result = await inFlight;
  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: 502 });
  }
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}

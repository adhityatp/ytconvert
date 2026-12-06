import { spawn } from "node:child_process";

export interface RunResult {
  code: number;
  stdout: string;
  stderr: string;
}

export function run(
  command: string,
  args: string[],
  options: { timeoutMs?: number; maxOutput?: number } = {},
): Promise<RunResult> {
  const { timeoutMs = 30_000, maxOutput = 256 * 1024 } = options;

  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { stdio: ["ignore", "pipe", "pipe"] });
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, timeoutMs);

    child.stdout.on("data", (chunk: Buffer) => {
      if (stdout.length < maxOutput) stdout += chunk.toString("utf8");
    });
    child.stderr.on("data", (chunk: Buffer) => {
      if (stderr.length < maxOutput) stderr += chunk.toString("utf8");
    });

    child.once("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });

    child.once("close", (code) => {
      clearTimeout(timer);
      if (timedOut) {
        reject(new Error(`Perintah ${command} melewati batas waktu.`));
        return;
      }
      resolve({ code: code ?? -1, stdout: stdout.trim(), stderr: stderr.trim() });
    });
  });
}

export async function getVersion(
  command: string,
  args: string[] = ["-version"],
): Promise<string | null> {
  try {
    const result = await run(command, args, { timeoutMs: 10_000 });
    if (result.code !== 0) return null;
    const firstLine = result.stdout.split("\n")[0]?.trim();
    return firstLine || null;
  } catch {
    return null;
  }
}

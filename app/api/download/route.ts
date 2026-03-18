import { spawn } from "child_process";
import { promises as fs } from "fs";
import os from "os";
import path from "path";

const allowedHosts = [
  "youtube.com",
  "www.youtube.com",
  "youtu.be",
  "instagram.com",
  "www.instagram.com",
  "tiktok.com",
  "www.tiktok.com",
  "vm.tiktok.com",
];

function isAllowedHost(value: string) {
  return allowedHosts.some((host) => value === host || value.endsWith(`.${host}`));
}

function runYtDlp(url: string, outputTemplate: string) {
  return new Promise<void>((resolve, reject) => {
    const command = spawn("yt-dlp", [
      "-f",
      "mp4/best",
      "--no-playlist",
      "-o",
      outputTemplate,
      url,
    ]);

    let stderr = "";

    command.stderr.on("data", (chunk) => {
      stderr += String(chunk);
    });

    command.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(stderr || "yt-dlp finished with an error"));
    });

    command.on("error", (error) => {
      reject(error);
    });
  });
}

async function findResultFile(tempDir: string) {
  const files = await fs.readdir(tempDir);
  const first = files.find((name) => name.endsWith(".mp4") || name.endsWith(".webm"));
  return first ? path.join(tempDir, first) : null;
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as { url?: string };
    const url = payload.url?.trim();

    if (!url) {
      return Response.json({ error: "URL обязателен" }, { status: 400 });
    }

    const parsed = new URL(url);
    if (!isAllowedHost(parsed.hostname.toLowerCase())) {
      return Response.json(
        { error: "Поддерживаются только YouTube, Instagram и TikTok" },
        { status: 400 },
      );
    }

    const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "video-download-"));
    const outputTemplate = path.join(tempDir, "%(title).80s.%(ext)s");

    try {
      await runYtDlp(url, outputTemplate);
      const resultPath = await findResultFile(tempDir);

      if (!resultPath) {
        return Response.json(
          { error: "Файл не найден после скачивания" },
          { status: 500 },
        );
      }

      const data = await fs.readFile(resultPath);
      const fileName = path.basename(resultPath).replace(/[\r\n"]/g, "_");

      return new Response(data, {
        status: 200,
        headers: {
          "Content-Type": "application/octet-stream",
          "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
          "Cache-Control": "no-store",
        },
      });
    } finally {
      await fs.rm(tempDir, { recursive: true, force: true });
    }
  } catch (error) {
    const message = error instanceof Error ? error.message : "Ошибка сервера";
    return Response.json({ error: message }, { status: 500 });
  }
}

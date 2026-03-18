"use client";

import { FormEvent, useState } from "react";

type DownloadState = "idle" | "loading";

export default function HomePage() {
  const [url, setUrl] = useState("");
  const [state, setState] = useState<DownloadState>("idle");
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setState("loading");

    try {
      const response = await fetch("/api/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });

      if (!response.ok) {
        const data = (await response.json().catch(() => null)) as
          | { error?: string }
          | null;
        throw new Error(data?.error ?? "Не удалось скачать видео");
      }

      const blob = await response.blob();
      const disposition = response.headers.get("content-disposition") ?? "";
      const match = disposition.match(/filename\*=UTF-8''(.+)$/);
      const decodedName = match
        ? decodeURIComponent(match[1])
        : "downloaded-video.mp4";

      const blobUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = blobUrl;
      link.download = decodedName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(blobUrl);
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Неизвестная ошибка";
      setError(message);
    } finally {
      setState("idle");
    }
  }

  return (
    <main>
      <div className="card">
        <h1>Видео Downloader</h1>
        <p>
          Готовый проект для скачивания ваших видео с YouTube, Instagram и
          TikTok.
        </p>

        <form onSubmit={handleSubmit}>
          <input
            type="url"
            required
            placeholder="Вставьте ссылку на видео"
            value={url}
            onChange={(event) => setUrl(event.target.value)}
          />
          <button type="submit" disabled={state === "loading"}>
            {state === "loading" ? "Скачиваем..." : "Скачать"}
          </button>
        </form>

        {error ? <p className="error">{error}</p> : null}

        <p className="notice">
          Используйте только для собственных видео или контента, который вам
          разрешено скачивать.
        </p>
      </div>
    </main>
  );
}

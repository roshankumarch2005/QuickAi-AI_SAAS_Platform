import { useAuth } from "@clerk/react";

const BASE_URL = (import.meta.env.VITE_BASE_URL || "").replace(/\/+$/, "");

export function useIsProPlan() {
  const { has, isLoaded } = useAuth();
  return Boolean(isLoaded && has && has({ plan: "premium" }));
}

export function downloadTextFile(filename, content) {
  if (!content) return;
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export async function downloadImageAsset(url, filename = "quickai-asset.png") {
  if (!url) return;
  try {
    const response = await fetch(url);
    const blob = await response.blob();
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(objectUrl);
  } catch {
    window.open(url, "_blank", "noopener,noreferrer");
  }
}

export async function streamAiRequest({ path, body, token, onDelta }) {
  const response = await fetch(`${BASE_URL}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({ ...body, stream: true }),
  });

  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("text/event-stream")) {
    const data = await response.json();
    if (!data.success) {
      throw new Error(data.message || "Request failed.");
    }
    return data.content || "";
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let finalText = "";

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    const lines = buffer.split("\n");
    buffer = lines.pop() || "";

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed.startsWith("data:")) continue;
      const jsonStr = trimmed.slice(5).trim();
      if (!jsonStr) continue;

      let parsed;
      try {
        parsed = JSON.parse(jsonStr);
      } catch {
        continue;
      }

      if (parsed.error) {
        throw new Error(parsed.error);
      }
      if (parsed.delta) {
        finalText += parsed.delta;
        onDelta?.(finalText);
      }
      if (parsed.done && parsed.content) {
        finalText = parsed.content;
      }
    }
  }

  return finalText;
}

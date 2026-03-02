// Client-side API key management using localStorage

const STORAGE_KEY_ANTHROPIC = "radiology_anthropic_key";
const STORAGE_KEY_OPENAI = "radiology_openai_key";

export function getStoredApiKey(provider: "claude" | "openai"): string {
  if (typeof window === "undefined") return "";
  const key =
    provider === "claude" ? STORAGE_KEY_ANTHROPIC : STORAGE_KEY_OPENAI;
  return localStorage.getItem(key) || "";
}

export function setStoredApiKey(
  provider: "claude" | "openai",
  apiKey: string
) {
  const key =
    provider === "claude" ? STORAGE_KEY_ANTHROPIC : STORAGE_KEY_OPENAI;
  if (apiKey) {
    localStorage.setItem(key, apiKey);
  } else {
    localStorage.removeItem(key);
  }
}

export function getApiHeaders(provider: "claude" | "openai"): Record<string, string> {
  const apiKey = getStoredApiKey(provider);
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
  };
  if (apiKey) {
    if (provider === "claude") {
      headers["x-anthropic-key"] = apiKey;
    } else {
      headers["x-openai-key"] = apiKey;
    }
  }
  return headers;
}

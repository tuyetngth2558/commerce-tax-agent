const RESULT_KEY = "scaify-result";

export function saveResult(data: unknown) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(RESULT_KEY, JSON.stringify(data));
}

export function loadResult<T>() {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(RESULT_KEY);
  return raw ? (JSON.parse(raw) as T) : null;
}
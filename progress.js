function authHeaders() {
  return window.readefineAuth.headers({ "Content-Type": "application/json" });
}

async function saveProgress(lessonId, completed, score) {
  const res = await fetch("/api/progress", {
    method: "POST",
    headers: authHeaders(),
    credentials: "same-origin",
    body: JSON.stringify({ lessonId, completed, score }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not save progress.");
  return data;
}

async function loadProgress() {
  const res = await fetch("/api/progress", {
    headers: authHeaders(),
    credentials: "same-origin",
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || "Could not load progress.");
  if (!Array.isArray(data.progress)) throw new Error("The progress response was invalid.");
  return data.progress;
}
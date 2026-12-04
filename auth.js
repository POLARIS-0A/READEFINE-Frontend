const authApi = "/api/auth";

function clearReadefineAuth() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("refreshToken");
  localStorage.removeItem("user");
  localStorage.removeItem("readefine_logged_in");
  localStorage.removeItem("readefine_has_account");
}

function readefineAuthHeaders(headers = {}) {
  const accessToken = localStorage.getItem("accessToken");
  return accessToken ? { ...headers, Authorization: `Bearer ${accessToken}` } : { ...headers };
}

function normalizeReadefineUser(user) {
  return {
    ...user,
    fullName: user.fullName
      ?? user.user_metadata?.full_name
      ?? user.name
      ?? "",
  };
}

function saveReadefineUser(user) {
  const normalizedUser = normalizeReadefineUser(user);
  localStorage.setItem("user", JSON.stringify(normalizedUser));
  localStorage.setItem("readefine_logged_in", "true");
  localStorage.setItem("readefine_has_account", "true");
}

async function getReadefineSession() {
  const accessToken = localStorage.getItem("accessToken");
  if (!accessToken) {
    clearReadefineAuth();
    return null;
  }
  const response = await fetch(`${authApi}/session`, {
    headers: readefineAuthHeaders(),
  });
  if (response.status === 401) {
    const refreshed = await refreshReadefineSession();
    if (!refreshed) return null;
    return refreshed;
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not verify your session.");
  if (!data.user) {
    clearReadefineAuth();
    return null;
  }
  const user = normalizeReadefineUser(data.user);
  saveReadefineUser(user);
  return user;
}

async function logoutReadefineUser() {
  const response = await fetch(`${authApi}/logout`, {
    method: "POST",
    credentials: "same-origin",
  });
  if (response.status === 401) {
    clearReadefineAuth();
    return;
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not log out.");
  clearReadefineAuth();
}

function saveReadefineSession(data) {
  if (data.accessToken) localStorage.setItem("accessToken", data.accessToken);
  if (data.refreshToken) localStorage.setItem("refreshToken", data.refreshToken);
  if (data.user) saveReadefineUser(data.user);
  return data.user ? normalizeReadefineUser(data.user) : null;
}

async function refreshReadefineSession() {
  const refreshToken = localStorage.getItem("refreshToken");
  if (!refreshToken) {
    clearReadefineAuth();
    return null;
  }

  try {
    const response = await fetch(`${authApi}/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken }),
    });
    const data = await response.json();
    if (!response.ok) {
      clearReadefineAuth();
      return null;
    }
    const user = saveReadefineSession(data);
    return user;
  } catch (error) {
    console.error("Could not refresh session:", error);
    return null;
  }
}

async function logoutAndRedirect(event) {
  event?.preventDefault();
  try {
    await logoutReadefineUser();
    window.location.assign("index.html");
  } catch (error) {
    alert(error.message || "Could not log out. Please try again.");
  }
}

window.readefineAuth = {
  clear: clearReadefineAuth,
  getSession: getReadefineSession,
  headers: readefineAuthHeaders,
  isLoggedIn: () => localStorage.getItem("readefine_logged_in") === "true",
  logout: logoutReadefineUser,
  saveUser: saveReadefineUser,
  saveSession: saveReadefineSession,
};
window.logoutAndRedirect = logoutAndRedirect;

const protectedPages = new Set([
  "dashboard.html",
  "levels.html",
  "lesson.html",
  "exams.html",
  "exam.html",
  "profile.html",
]);

function currentPageName() {
  return window.location.pathname.split("/").pop() || "index.html";
}

function protectedDestination(href) {
  if (!href) return null;
  try {
    const url = new URL(href, window.location.href);
    if (url.origin !== window.location.origin) return null;
    const fileName = url.pathname.split("/").pop();
    return protectedPages.has(fileName) ? `${fileName}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
}

async function guardProtectedPage() {
  const page = currentPageName();
  if (page === "login.html" || page === "signup.html") {
    if (readefineAuth.isLoggedIn()) {
      const user = await getReadefineSession();
      if (user) window.location.replace("dashboard.html");
    }
    return;
  }
  if (!protectedPages.has(page)) return;

  const user = await getReadefineSession();
  if (!user) {
    window.location.replace(`login.html?redirect=${encodeURIComponent(currentPageName() + window.location.search)}`);
  }
}

document.addEventListener("click", (event) => {
  const link = event.target.closest("a");
  if (!link) return;

  if (link.classList.contains("logout-btn")) {
    event.preventDefault();
    logoutAndRedirect(event).catch((error) => {
      alert(error.message || "Could not log out. Please try again.");
    });
    return;
  }

  const destination = protectedDestination(link.getAttribute("href"));
  if (!destination) return;

  if (!readefineAuth.isLoggedIn()) {
    event.preventDefault();
    window.location.href = `login.html?redirect=${encodeURIComponent(destination)}`;
  }
});

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => {
    guardProtectedPage().catch((error) => console.error("Could not verify session:", error));
  });
} else {
  guardProtectedPage().catch((error) => console.error("Could not verify session:", error));
}

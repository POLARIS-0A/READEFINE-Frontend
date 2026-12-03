const authApi = "/api/auth";

function clearReadefineAuth() {
  localStorage.removeItem("accessToken");
  localStorage.removeItem("user");
  localStorage.removeItem("readefine_logged_in");
  localStorage.removeItem("readefine_has_account");
}

function saveReadefineUser(user) {
  localStorage.removeItem("accessToken");
  localStorage.setItem("user", JSON.stringify(user));
  localStorage.setItem("readefine_logged_in", "true");
  localStorage.setItem("readefine_has_account", "true");
}

async function getReadefineSession() {
  const response = await fetch(`${authApi}/session`, { credentials: "same-origin" });
  if (response.status === 401) {
    clearReadefineAuth();
    return null;
  }
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not verify your session.");
  if (!data.user) {
    clearReadefineAuth();
    return null;
  }
  saveReadefineUser(data.user);
  return data.user;
}

async function logoutReadefineUser() {
  const response = await fetch(`${authApi}/logout`, {
    method: "POST",
    credentials: "same-origin",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Could not log out.");
  clearReadefineAuth();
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
  isLoggedIn: () => localStorage.getItem("readefine_logged_in") === "true",
  logout: logoutReadefineUser,
  saveUser: saveReadefineUser,
};
window.logoutAndRedirect = logoutAndRedirect;

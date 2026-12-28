import { auth } from "./api/auth.js";

import { sidebar } from "./components/sidebar.js";
import { topbar } from "./components/topbar.js";

import { pageName } from "./utils/guards.js";

const page = pageName();

const pageModules = {
  overview: "dashboard",
  candidates: "candidates",
  positions: "positions",
  analytics: "analytics",
  activity: "activity",
  settings: "settings"
};

function redirectToLogin() {
  window.location.replace("login.html");
}

function redirectToNotFound() {
  if (page !== "not-found") {
    window.location.replace("404.html");
  }
}

function showError(message) {
  document.documentElement.classList.remove(
    "auth-checking"
  );
  
  document.documentElement.classList.remove(
    "authenticated"
  );
  
  const main =
    document.querySelector(".main main") ||
    document.querySelector("main");
  
  if (!main) {
    document.body.textContent = message;
    return;
  }
  
  let errorBox = document.querySelector(
    "#dashboard-boot-error"
  );
  
  if (!errorBox) {
    errorBox = document.createElement("section");
    
    errorBox.id = "dashboard-boot-error";
    
    errorBox.className = "panel";
    
    errorBox.setAttribute(
      "role",
      "alert"
    );
    
    main.prepend(errorBox);
  }
  
  errorBox.textContent = message;
}

function getSessionUser(session) {
  if (!session) {
    return null;
  }
  
  if (session.authenticated === false) {
    return null;
  }
  
  if (session.user === null) {
    return null;
  }
  
  return session.user || session;
}

async function verifySession() {
  try {
    
    const session = await auth.me();
    
    const user = getSessionUser(session);
    
    if (!user) {
      redirectToLogin();
      return null;
    }
    
    return user;
    
  } catch (error) {
    
    console.error(
      "Dashboard session verification failed:",
      error
    );
    
    if (error.status === 401) {
      redirectToLogin();
      return null;
    }
    
    if (error.status === 403) {
      showError(
        "Your account does not have permission to access this dashboard."
      );
      
      return null;
    }
    
    showError(
      `Unable to verify your dashboard session. ${error.message}`
    );
    
    return null;
  }
}

async function boot() {
  
  // Login is the only page that does not require an existing session.
  if (page === "login") {
    
    try {
      const module = await import(
        "./pages/login.js"
      );
      
      await module.init();
      
    } catch (error) {
      
      console.error(
        "Login page initialization failed:",
        error
      );
      
      showError(
        `Login page failed to load: ${error.message}`
      );
    }
    
    return;
  }
  
  // Unknown page: send the browser to the 404 page.
  if (
    page !== "not-found" &&
    !Object.prototype.hasOwnProperty.call(
      pageModules,
      page
    )
  ) {
    redirectToNotFound();
    return;
  }
  
  document.documentElement.classList.add(
    "auth-checking"
  );
  
  // Every non-login page requires an authenticated session.
  const user = await verifySession();
  
  if (!user) {
    return;
  }
  
  document.documentElement.classList.remove(
    "auth-checking"
  );
  
  document.documentElement.classList.add(
    "authenticated"
  );
  
  try {
    
    // The 404 page has no topbar or page module.
    if (page === "not-found") {
      sidebar("not-found");
      return;
    }
    
    // Pass the page identifier, not the HTML filename.
    sidebar(page);
    
    topbar(user);
    
    const module = await import(
      `./pages/${pageModules[page]}.js`
    );
    
    await module.init();
    
  } catch (error) {
    
    console.error(
      "Dashboard initialization failed:",
      error
    );
    
    showError(
      `Dashboard page failed to load: ${error.message || "Unknown JavaScript error."}`
    );
  }
}

boot();
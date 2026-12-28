
// ===============================================
// File: assets/js/pages/login.js
// Purpose: Dashboard login and session verification.
// ===============================================

import { auth } from "../api/auth.js";
import { $ } from "../utils/dom.js";

/**
 * Extract a valid authenticated user from the
 * backend's /auth/me response.
 *
 * The backend currently returns:
 * {
 *   username: "admin"
 * }
 *
 * after the API client unwraps the data property.
 */
function getAuthenticatedUser(session) {
  if (!session || typeof session !== "object") {
    return null;
  }

  if (session.authenticated === false) {
    return null;
  }

  if (session.user === null) {
    return null;
  }

  if (
    typeof session.username === "string" &&
    session.username.trim()
  ) {
    return session;
  }

  if (
    session.user &&
    typeof session.user === "object"
  ) {
    return session.user;
  }

  if (session.authenticated === true) {
    return session;
  }

  return null;
}

function displayError(element, message) {
  element.textContent = message;
}

/**
 * Initialize the login page.
 */
export async function init() {
  const form = $("#login-form");
  const errorBox = $("#login-error");

  if (!form || !errorBox) {
    throw new Error(
      "Login form or login error element is missing."
    );
  }

  const submitButton = form.querySelector(
    'button[type="submit"]'
  );

  if (!submitButton) {
    throw new Error(
      "The login submit button could not be found."
    );
  }

  // ---------------------------------------------
  // Check whether a valid session already exists.
  // ---------------------------------------------

  try {
    const session = await auth.me();

    const user = getAuthenticatedUser(session);

    if (user) {
      window.location.replace("index.html");
      return;
    }

  } catch (error) {
    // A 401 simply means the user needs to log in.
    if (error.status === 401) {
      errorBox.textContent = "";
    } else {
      console.warn(
        "Existing dashboard session check failed:",
        error
      );

      displayError(
        errorBox,
        `Session check failed: ${error.message}`
      );
    }
  }

  // ---------------------------------------------
  // Handle login submission.
  // ---------------------------------------------

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const usernameField =
      form.elements.namedItem("username");

    const passwordField =
      form.elements.namedItem("password");

    const username =
      usernameField?.value?.trim() || "";

    const password =
      passwordField?.value || "";

    errorBox.textContent = "";

    if (!username || !password) {
      displayError(
        errorBox,
        "Enter your username and password."
      );

      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Signing in…";

    try {
      // Step 1: Authenticate with the backend.
      await auth.login({
        username,
        password
      });

      // Step 2: Verify that the backend established
      // the dashboard session cookie successfully.
      const session = await auth.me();

      const user = getAuthenticatedUser(session);

      if (!user) {
        throw new Error(
          "The backend accepted the login request but did not confirm an authenticated session. Check the session cookie and backend authentication response."
        );
      }

      // Step 3: Open the protected dashboard.
      window.location.replace("index.html");

    } catch (error) {
      console.error(
        "Dashboard login failed:",
        error
      );

      displayError(
        errorBox,
        error.message || "Unable to sign in."
      );

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Sign in";
    }
  });
}

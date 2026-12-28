
// ===============================================
// File: assets/js/api/client.js
// Purpose: Central dashboard API client.
//          Handles requests, session cookies,
//          timeouts, response parsing and errors.
// ===============================================

import { CONFIG } from "../config.js";

const API_BASE_URL = String(
  CONFIG.API_BASE_URL || ""
).replace(/\/+$/, "");

const API_ROOT =
  `${API_BASE_URL}/api/${CONFIG.API_VERSION}`;

export class ApiError extends Error {
  constructor(message, status = 0, data = null, code = null) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.data = data;
    this.code = code;
  }
}

function isAuthenticationEndpoint(path) {
  const pathname = path.split("?")[0];

  return [
    "/auth/login",
    "/auth/logout",
    "/auth/me"
  ].includes(pathname);
}

function redirectToLogin() {
  const currentPage = window.location.pathname
    .split("/")
    .pop()
    .toLowerCase();

  if (currentPage !== "login.html") {
    window.location.replace("login.html");
  }
}

async function readResponse(response) {
  if (response.status === 204) {
    return null;
  }

  const contentType =
    response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch {
      return null;
    }
  }

  const responseText = await response.text().catch(() => "");

  if (!responseText) {
    return null;
  }

  return {
    message: responseText
  };
}

function getErrorMessage(body, status) {
  return (
    body?.error?.message ||
    body?.message ||
    (
      typeof body?.error === "string"
        ? body.error
        : null
    ) ||
    `Backend request failed with HTTP ${status}.`
  );
}

function unwrapResponse(body) {
  if (
    body &&
    typeof body === "object" &&
    Object.prototype.hasOwnProperty.call(body, "data")
  ) {
    return body.data;
  }

  return body;
}

export async function request(path, options = {}) {
  if (
    !API_BASE_URL ||
    API_BASE_URL.includes("YOUR-RAILWAY-SERVICE")
  ) {
    throw new ApiError(
      "The backend URL has not been configured in assets/js/config.js."
    );
  }

  if (
    !/^https:\/\/[^/]+$/i.test(API_BASE_URL) &&
    !/^http:\/\/localhost(:\d+)?$/i.test(API_BASE_URL)
  ) {
    throw new ApiError(
      "The backend URL must be a valid HTTPS URL, or localhost during local development."
    );
  }

  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const controller = new AbortController();

  const timeout = Number(CONFIG.TIMEOUT_MS) || 15000;

  const timer = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    const response = await fetch(
      `${API_ROOT}${normalizedPath}`,
      {
        ...options,

        credentials: "include",

        cache: "no-store",

        signal: controller.signal,

        headers: {
          Accept: "application/json",

          ...(options.body
            ? { "Content-Type": "application/json" }
            : {}),

          ...(options.headers || {})
        }
      }
    );

    const body = await readResponse(response);

    if (!response.ok) {
      const error = new ApiError(
        getErrorMessage(body, response.status),
        response.status,
        body,
        body?.error?.code || body?.code || null
      );

      if (
        response.status === 401 &&
        !isAuthenticationEndpoint(normalizedPath)
      ) {
        redirectToLogin();
      }

      throw error;
    }

    return unwrapResponse(body);

  } catch (error) {
    if (error.name === "AbortError") {
      throw new ApiError(
        `The request timed out after ${timeout}ms. Check whether the Railway backend is running.`
      );
    }

    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof TypeError) {
      throw new ApiError(
        "Could not connect to the backend. Check the Railway URL, backend availability, CORS configuration, and browser network connection."
      );
    }

    throw new ApiError(
      error.message || "An unexpected API error occurred."
    );

  } finally {
    clearTimeout(timer);
  }
}

export const api = Object.freeze({
  get(path) {
    return request(path, {
      method: "GET"
    });
  },

  post(path, body = {}) {
    return request(path, {
      method: "POST",
      body: JSON.stringify(body)
    });
  },

  patch(path, body = {}) {
    return request(path, {
      method: "PATCH",
      body: JSON.stringify(body)
    });
  }
});

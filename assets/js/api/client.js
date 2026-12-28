import { CONFIG } from "../config.js";

const API_ROOT =
  `${CONFIG.API_BASE_URL.replace(/\/+$/, "")}/api/${CONFIG.API_VERSION}`;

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
  return [
    "/auth/login",
    "/auth/logout",
    "/auth/me"
  ].includes(path.split("?")[0]);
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
    return response.json().catch(() => null);
  }
  
  const text = await response.text().catch(() => "");
  
  return text ? { message: text } : null;
}

export async function request(path, options = {}) {
  if (
    !CONFIG.API_BASE_URL ||
    CONFIG.API_BASE_URL.includes("YOUR-RAILWAY-SERVICE")
  ) {
    throw new Error(
      "The backend URL has not been configured in assets/js/config.js."
    );
  }
  
  const normalizedPath = path.startsWith("/") ?
    path :
    `/${path}`;
  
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
          
          ...(options.body ?
            { "Content-Type": "application/json" } :
            {}),
          
          ...(options.headers || {})
        }
      }
    );
    
    const body = await readResponse(response);
    
    if (!response.ok) {
      const message =
        body?.error?.message ||
        body?.message ||
        (typeof body?.error === "string" ? body.error : null) ||
        `Backend request failed with HTTP ${response.status}.`;
      
      const error = new ApiError(
        message,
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
    
    return body?.data ?? body;
    
  } catch (error) {
    
    if (error.name === "AbortError") {
      throw new Error(
        "The backend request timed out. Check the Railway service."
      );
    }
    
    if (error instanceof ApiError) {
      throw error;
    }
    
    if (error instanceof TypeError) {
      throw new Error(
        "Unable to connect to the backend. Check the Railway URL, service status and allowed CORS origin."
      );
    }
    
    throw error;
    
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
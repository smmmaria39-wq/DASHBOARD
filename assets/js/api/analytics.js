// ===============================================
// File: assets/js/api/analytics.js
// Purpose: Access the authenticated paper analytics API.
// Backend contract: GET /analytics?period=<period>&key=<key>
// ===============================================
import { api } from "./client.js";

export function analytics({ period = "30d", key = "ALL" } = {}) {
    const query = new URLSearchParams({ period, key });
    return api.get(`/analytics?${query.toString()}`);
}

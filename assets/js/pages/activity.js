// ===============================================
// File: assets/js/pages/activity.js
// Purpose: Display activity records returned by the
//          authenticated dashboard overview endpoint.
// Existing HTML IDs and page hooks are preserved.
// ===============================================

import { overview } from "../api/dashboard.js";
import { renderEvents } from "../components/notifications.js";
import { $, node, clear, list, toast } from "../utils/dom.js";

function normalize(data) {
    let result = data;
    let depth = 0;
    while (result && typeof result === "object" && !Array.isArray(result) && result.data && typeof result.data === "object" && depth < 3) {
        result = result.data;
        depth++;
    }
    return result || {};
}

function getEvents(data) {
    const raw = data.recentActivity || data.notifications || data.activity || [];
    return list(raw).filter(item => item && typeof item === "object");
}

function eventMatches(item, selectedType) {
    if (selectedType === "all") return true;
    const values = [item.severity, item.type, item.category, item.eventType, item.title, item.status]
        .map(value => String(value || "").toLowerCase());

    if (selectedType === "warning") return values.some(value => value.includes("warning") || value.includes("warn"));
    if (selectedType === "error") return values.some(value => value.includes("error") || value.includes("failed") || value.includes("failure"));
    if (selectedType === "control") return values.some(value => ["control", "pause", "resume", "stop", "enabled", "disabled"].some(term => value.includes(term)));
    return true;
}

export async function init() {
    const refresh = $("#refresh");
    const type = $("#type");
    const host = $("#events");
    if (!refresh || !type || !host) throw new Error("Activity page is missing required HTML elements.");

    let allEvents = [];
    const render = () => renderEvents(host, allEvents.filter(item => eventMatches(item, type.value)));

    const load = async () => {
        refresh.disabled = true;
        try {
            const data = normalize(await overview());
            allEvents = getEvents(data).sort((a, b) => {
                const left = Date.parse(a.createdAt || a.timestamp || a.recordedAt || "") || 0;
                const right = Date.parse(b.createdAt || b.timestamp || b.recordedAt || "") || 0;
                return right - left;
            });

            if (!allEvents.length) {
                clear(host);
                host.append(node("p", "No activity records have been returned by the backend yet. Connector registration, heartbeats and analysis events must be written to the activity/notifications store before they can appear here.", "empty"));
                return;
            }
            render();
        } catch (error) {
            console.error("Activity request failed:", error);
            clear(host);
            host.append(node("p", error.message || "Unable to load activity.", "empty"));
            toast(error.message || "Unable to load activity.", "error");
        } finally {
            refresh.disabled = false;
        }
    };

    refresh.addEventListener("click", load);
    type.addEventListener("change", render);
    await load();
}

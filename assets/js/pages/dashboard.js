// ===============================================
// File: assets/js/pages/dashboard.js
// Purpose: Render the dashboard using the backend's
//          actual overview and virtual-account response.
// Existing HTML IDs and page hooks are preserved.
// ===============================================

import { overview } from "../api/dashboard.js";
import { api } from "../api/client.js";
import {
    $, node, clear, fmtMoney, fmtNum, fmtDate, toast, list
} from "../utils/dom.js";
import { renderStatus } from "../components/status.js";
import { renderEvents } from "../components/notifications.js";

function normalize(data) {
    let result = data;
    let depth = 0;

    while (
        result &&
        typeof result === "object" &&
        !Array.isArray(result) &&
        result.data &&
        typeof result.data === "object" &&
        depth < 3
    ) {
        result = result.data;
        depth++;
    }

    return result || {};
}

function firstDefined(...values) {
    return values.find(value => value !== undefined && value !== null);
}

function connectorLabel(data) {
    const connector = data.connector || data.mt5Connector || {};
    const status = firstDefined(
        connector.status,
        connector.state,
        connector.terminalStatus,
        data.connectorStatus,
        data.connectorState,
        data.systemStatus?.connectorStatus
    );

    if (status) return String(status).toUpperCase();
    if (connector.online === true || connector.connected === true) return "CONNECTED";
    if (connector.online === false || connector.connected === false) return "OFFLINE";

    // The current overview API does not include connector heartbeat data.
    return "STATUS API REQUIRED";
}

function renderMetrics(data) {
    const host = $("#metrics");
    if (!host) return;
    clear(host);

    const positions = data.positions || {};
    const performance = data.performance || {};
    const metrics = data.metrics || data.summary || {};
    const items = [
        ["MT5 connector", connectorLabel(data)],
        ["Backend", firstDefined(data.status, data.system?.status, data.systemStatus?.status, "UNKNOWN")],
        ["Open virtual positions", fmtNum(firstDefined(positions.open, metrics.openPositions, data.openPositions, 0), 0)],
        ["Recorded decisions", fmtNum(firstDefined(metrics.candidates, metrics.decisions, data.candidateCount, "—"), 0)]
    ];

    items.forEach(([label, value]) => {
        const card = node("article", "", "metric");
        card.append(node("span", label), node("strong", String(value)));
        host.append(card);
    });
}

function renderAccount(account = {}) {
    const host = $("#account");
    if (!host) return;
    clear(host);

    const currency = account.currency || "USD";
    const values = [
        ["Balance", account.balance],
        ["Equity", account.equity],
        ["Realized P&L", firstDefined(account.realizedPnl, account.realizedPnL)],
        ["Unrealized P&L", firstDefined(account.unrealizedPnl, account.unrealizedPnL)]
    ];

    values.forEach(([label, value]) => {
        const item = node("div");
        item.append(node("span", label), node("strong", fmtMoney(value, currency)));
        host.append(item);
    });

    if (!account || Object.keys(account).length === 0) {
        host.append(node("p", "Virtual account data has not been initialized.", "empty"));
    }
}

function renderOverview(data) {
    renderMetrics(data);

    const systemStatus = firstDefined(
        data.systemStatus?.status,
        data.status,
        data.system?.status,
        "UNKNOWN"
    );
    const connector = connectorLabel(data);
    const controls = data.controls || {};

    renderStatus($("#system-status"), [
        ["Backend", systemStatus],
        ["MT5 connector", connector],
        ["Mode", data.mode || "PAPER"],
        ["Bot controls", controls.emergencyStop ? "EMERGENCY STOP" : controls.paused ? "PAUSED" : controls.enabled ? "ENABLED" : "DISABLED"],
        ["Last heartbeat", fmtDate(data.connector?.lastHeartbeatAt || data.lastHeartbeatAt)],
        ["Last update", fmtDate(data.timestamp)]
    ]);

    renderEvents($("#activity"), list(data.recentActivity || data.notifications || data.activity || []).slice(0, 8));
}

export async function init() {
    const overviewResult = await Promise.allSettled([overview()]);
    const result = overviewResult[0];

    if (result.status !== "fulfilled") {
        console.error("Dashboard overview request failed:", result.reason);
        toast(`Dashboard overview: ${result.reason?.message || "Request failed."}`, "error");
        return;
    }

    const data = normalize(result.value);
    renderOverview(data);

    // The overview response already contains the virtual account.
    // Fall back to the dedicated endpoint only if it is absent.
    if (data.account && typeof data.account === "object") {
        renderAccount(data.account);
        return;
    }

    try {
        const account = normalize(await api.get("/account"));
        renderAccount(account.account || account);
    } catch (error) {
        console.error("Virtual account request failed:", error);
        const host = $("#account");
        if (host) {
            clear(host);
            host.append(node("p", error.message || "Unable to load virtual account.", "empty"));
        }
    }
}

import { overview } from "../api/dashboard.js";

import { renderEvents } from "../components/notifications.js";

import {
    $,
    node,
    clear,
    list,
    toast
} from "../utils/dom.js";

function normalize(data) {
    let result = data;

    for (let i = 0; i < 2; i++) {
        if (
            result &&
            typeof result === "object" &&
            result.data &&
            !Array.isArray(result.data)
        ) {
            result = result.data;
        } else {
            break;
        }
    }

    return result || {};
}

function getEvents(data) {
    return list(
        data.recentActivity ||
        data.notifications ||
        data.activity ||
        []
    );
}

function filterEvents(rows, selectedType) {
    if (selectedType === "all") {
        return rows;
    }

    return rows.filter(item => {
        const severity = String(
            item.severity || ""
        ).toLowerCase();

        const type = String(
            item.type || ""
        ).toLowerCase();

        const category = String(
            item.category || ""
        ).toLowerCase();

        const eventType = String(
            item.eventType || ""
        ).toLowerCase();

        const values = [
            severity,
            type,
            category,
            eventType
        ];

        if (selectedType === "warning") {
            return values.some(value =>
                value.includes("warning") ||
                value.includes("warn")
            );
        }

        if (selectedType === "error") {
            return values.some(value =>
                value.includes("error") ||
                value.includes("failed")
            );
        }

        if (selectedType === "control") {
            return values.some(value =>
                value.includes("control") ||
                value.includes("pause") ||
                value.includes("resume") ||
                value.includes("stop")
            );
        }

        return true;
    });
}

export async function init() {
    const refresh = $("#refresh");
    const type = $("#type");
    const host = $("#events");

    if (!refresh || !type || !host) {
        throw new Error(
            "Activity page is missing required HTML elements."
        );
    }

    let allEvents = [];

    const render = () => {
        const filtered = filterEvents(
            allEvents,
            type.value
        );

        renderEvents(host, filtered);
    };

    const load = async () => {
        refresh.disabled = true;

        try {
            const response = await overview();

            const data = normalize(response);

            allEvents = getEvents(data);

            if (!allEvents.length) {
                clear(host);

                host.append(
                    node(
                        "p",
                        "The dashboard overview returned no activity records. A dedicated notifications API is not currently mounted by the backend.",
                        "empty"
                    )
                );

                return;
            }

            render();

        } catch (error) {
            console.error(
                "Activity request failed:",
                error
            );

            clear(host);

            host.append(
                node(
                    "p",
                    `Unable to load activity: ${error.message}`,
                    "empty"
                )
            );

            toast(
                error.message || "Unable to load activity.",
                "error"
            );

        } finally {
            refresh.disabled = false;
        }
    };

    refresh.addEventListener("click", load);
    type.addEventListener("change", render);

    await load();
}
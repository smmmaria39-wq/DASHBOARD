import {
    settings,
    pause,
    resume,
    stop
} from "../api/settings.js";

import {
    $,
    node,
    clear,
    toast,
    badge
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

function getSettings(data) {
    return (
        data.settings ||
        data.brain ||
        data.configuration ||
        data
    );
}

function renderRows(host, rows) {
    if (!host) return;

    clear(host);

    rows.forEach(([label, value]) => {
        const row = node("div", "", "status-row");

        row.append(
            node("span", label),
            badge(value ?? "Unknown")
        );

        host.append(row);
    });
}

function renderConfiguration(host, rows) {
    if (!host) return;

    clear(host);

    rows.forEach(([label, value]) => {
        const row = node("div", "", "status-row");

        row.append(
            node("span", label),
            node("strong", String(value ?? "—"))
        );

        host.append(row);
    });
}

function render(data) {
    const state = $("#state");
    const config = $("#config");

    const enabled =
        data.enabled ??
        data.analysisEnabled;

    const stateRows = [
        [
            "System state",
            data.status ||
            data.systemStatus ||
            "Unknown"
        ],
        [
            "Analysis enabled",
            enabled == null
                ? "Unknown"
                : enabled
                    ? "Enabled"
                    : "Disabled"
        ],
        [
            "Mode",
            data.mode || "PAPER"
        ],
        [
            "Pause reason",
            data.pauseReason || "None"
        ]
    ];

    const configRows = [
        [
            "Symbols",
            Array.isArray(data.symbols)
                ? data.symbols.join(", ")
                : "Not provided"
        ],
        [
            "Timeframes",
            Array.isArray(data.timeframes)
                ? data.timeframes.join(", ")
                : "Not provided"
        ],
        [
            "Candidate limit",
            data.maxCandidatesPerSymbol ?? "Not provided"
        ]
    ];

    renderRows(state, stateRows);
    renderConfiguration(config, configRows);
}

function setControlsDisabled(disabled) {
    [
        $("#pause"),
        $("#resume"),
        $("#stop"),
        $("#refresh")
    ].forEach(button => {
        if (button) {
            button.disabled = disabled;
        }
    });
}

async function load() {
    try {
        const response = await settings();

        const data = normalize(response);

        render(getSettings(data));

    } catch (error) {
        console.error(
            "Settings request failed:",
            error
        );

        const state = $("#state");

        if (state) {
            clear(state);

            state.append(
                node(
                    "p",
                    `Unable to load backend settings: ${error.message}`,
                    "empty"
                )
            );
        }

        toast(
            error.message || "Unable to load settings.",
            "error"
        );
    }
}

export async function init() {
    const pauseButton = $("#pause");
    const resumeButton = $("#resume");
    const stopButton = $("#stop");
    const reasonInput = $("#reason");

    if (
        !pauseButton ||
        !resumeButton ||
        !stopButton ||
        !reasonInput
    ) {
        throw new Error(
            "Settings page is missing one or more control elements."
        );
    }

    const getReason = () => reasonInput.value.trim();

    pauseButton.addEventListener("click", async () => {
        const reason = getReason();

        if (!reason) {
            toast(
                "Enter a reason before pausing the system.",
                "error"
            );

            reasonInput.focus();
            return;
        }

        setControlsDisabled(true);

        try {
            await pause(reason);

            toast("Pause request accepted.");

            await load();

        } catch (error) {
            console.error("Pause request failed:", error);

            toast(
                error.message || "Unable to pause the system.",
                "error"
            );

        } finally {
            setControlsDisabled(false);
        }
    });

    resumeButton.addEventListener("click", async () => {
        setControlsDisabled(true);

        try {
            await resume();

            toast("Resume request accepted.");

            await load();

        } catch (error) {
            console.error("Resume request failed:", error);

            toast(
                error.message || "Unable to resume the system.",
                "error"
            );

        } finally {
            setControlsDisabled(false);
        }
    });

    stopButton.addEventListener("click", async () => {
        const reason = getReason();

        if (!reason) {
            toast(
                "Enter a reason before stopping the system.",
                "error"
            );

            reasonInput.focus();
            return;
        }

        const confirmed = window.confirm(
            "Stop new analysis and simulation activity?"
        );

        if (!confirmed) {
            return;
        }

        setControlsDisabled(true);

        try {
            await stop(reason);

            toast("Stop request accepted.");

            await load();

        } catch (error) {
            console.error("Stop request failed:", error);

            toast(
                error.message || "Unable to stop the system.",
                "error"
            );

        } finally {
            setControlsDisabled(false);
        }
    });

    await load();
}
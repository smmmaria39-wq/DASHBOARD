import { $, node, clear } from "../utils/dom.js";

const items = [
    {
        href: "index.html",
        page: "overview",
        label: "Overview",
        icon: "⌂"
    },
    {
        href: "candidates.html",
        page: "candidates",
        label: "Candidates",
        icon: "◈"
    },
    {
        href: "positions.html",
        page: "positions",
        label: "Virtual Positions",
        icon: "▤"
    },
    {
        href: "analytics.html",
        page: "analytics",
        label: "Analytics",
        icon: "▥"
    },
    {
        href: "activity.html",
        page: "activity",
        label: "Activity",
        icon: "◷"
    },
    {
        href: "settings.html",
        page: "settings",
        label: "Settings",
        icon: "⚙"
    }
];

export function sidebar(activePage) {
    const nav = $("#navigation");
    const sidebarElement = $("#sidebar");

    if (!nav || !sidebarElement) {
        throw new Error(
            "Dashboard sidebar or navigation element is missing."
        );
    }

    clear(nav);

    nav.setAttribute(
        "aria-label",
        "Dashboard navigation"
    );

    items.forEach((item) => {

        const isActive = activePage === item.page;

        const link = node(
            "a",
            "",
            isActive ? "nav-link active" : "nav-link"
        );

        const icon = node(
            "span",
            item.icon,
            "nav-icon"
        );

        const label = node(
            "span",
            item.label,
            "nav-label"
        );

        link.href = item.href;

        link.setAttribute(
            "aria-label",
            item.label
        );

        if (isActive) {
            link.setAttribute(
                "aria-current",
                "page"
            );
        }

        link.append(icon, label);

        link.addEventListener("click", () => {
            sidebarElement.classList.remove("open");
        });

        nav.append(link);
    });
}
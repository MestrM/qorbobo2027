
"use strict";

/* =========================================
   QORBOBO 2027 — MAKTUBNI OCHISH
========================================= */

(() => {
    const $ = id => document.getElementById(id);

    const PAPER_CLASSES = {
        winter: "paper-winter",
        fairytale: "paper-fairytale",
        snowqueen: "paper-snowqueen",
        enchanted: "paper-enchanted",
        starlight: "paper-starlight",
        golden: "paper-golden"
    };

    const FONT_CLASSES = {
        elegant: {
            className: "font-elegant",
            family: "Georgia, serif"
        },
        classic: {
            className: "font-classic",
            family: "Arial, sans-serif"
        },
        handwriting: {
            className: "font-handwriting",
            family: "cursive"
        },
        modern: {
            className: "font-modern",
            family: "Trebuchet MS, sans-serif"
        },
        book: {
            className: "font-book",
            family: "Palatino Linotype, serif"
        },
        soft: {
            className: "font-soft",
            family: "Verdana, sans-serif"
        }
    };

    function createElement(tag, className, text) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== undefined) {
            element.textContent = text;
        }

        return element;
    }

    function showLetterPage() {
        const viewer = $("letter-viewer");
        const creator = $("letter-creator-area");

        document.querySelectorAll(".page").forEach(page => {
            page.classList.toggle("active", page.id === "letters");
        });

        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.page === "letters"
            );
        });

        if (viewer) viewer.classList.remove("hidden");
        if (creator) creator.classList.add("hidden");

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    function showCreatorPage() {
        const viewer = $("letter-viewer");
        const creator = $("letter-creator-area");

        if (viewer) viewer.classList.add("hidden");
        if (creator) creator.classList.remove("hidden");

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    async function openLetter(token) {
        showLetterPage();

        const status = $("letter-view-status");
        const content = $("letter-view-content");

        if (!content || !status) return;

        status.textContent = "Maktub yuklanmoqda...";
        content.replaceChildren();

        try {
            const response = await fetch(
                `/api/letters/${encodeURIComponent(token)}`
            );

            const data = await response.json().catch(() => ({}));

            if (!response.ok) {
                throw new Error(
                    data.detail || "Maktub topilmadi."
                );
            }

            const letter = data.letter || data;

            if (!letter || !letter.message) {
                throw new Error("Maktub ma'lumotlari topilmadi.");
            }

            const paperClass =
                PAPER_CLASSES[letter.paper] || PAPER_CLASSES.fairytale;

            const font =
                FONT_CLASSES[letter.font] || FONT_CLASSES.handwriting;

            const paper = createElement(
                "div",
                `letter-paper ${paperClass} ${font.className}`
            );

            paper.style.fontFamily = font.family;

            const decoration = createElement(
                "div",
                "letter-paper-decoration",
                "✦ ❄ ✦"
            );

            const title = createElement(
                "h3",
                "",
                letter.title || "Sehrli maktub"
            );

            const recipient = createElement(
                "p",
                "letter-recipient",
                letter.recipient_name
                    ? `Kimga: ${letter.recipient_name}`
                    : ""
            );

            const imageContainer = createElement(
                "div",
                "letter-view-image"
            );

            if (letter.media_url) {
                const image = document.createElement("img");

                image.src = letter.media_url;
                image.alt = "Maktub rasmi";
                image.loading = "lazy";
                image.style.maxWidth = "100%";
                image.style.height = "auto";
                image.style.borderRadius = "12px";

                imageContainer.appendChild(image);
            }

            const message = createElement(
                "p",
                "letter-message",
                letter.message
            );

            message.style.whiteSpace = "pre-wrap";
            message.style.overflowWrap = "anywhere";

            const sender = createElement(
                "p",
                "letter-sender",
                letter.sender_name
                    ? `Mehr bilan, ${letter.sender_name} ❤️`
                    : ""
            );

            const footer = createElement(
                "div",
                "letter-paper-footer",
                "✧ ❄ ✧"
            );

            paper.append(
                decoration,
                title,
                recipient,
                imageContainer,
                message,
                sender,
                footer
            );

            content.replaceChildren(paper);
            status.textContent = "";

        } catch (error) {
            status.textContent =
                error.message || "Maktubni ochishda xatolik yuz berdi.";
        }
    }

    function initializeLetterViewer() {
        const backButton = $("letter-view-back");

        backButton?.addEventListener("click", () => {
            showCreatorPage();
        });

        const params = new URLSearchParams(window.location.search);
        const token = params.get("letter");

        if (token) {
            openLetter(token);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            initializeLetterViewer
        );
    } else {
        initializeLetterViewer();
    }
})();

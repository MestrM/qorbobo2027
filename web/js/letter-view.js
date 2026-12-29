
(() => {
    "use strict";

    const API_URL = "/api/letters/";

    const params = new URLSearchParams(window.location.search);
    const token = params.get("letter");

    const ALLOWED_PAPERS = [
        "winter",
        "vintage",
        "flowers",
        "gold",
        "christmas",
        "night"
    ];

    const ALLOWED_FONTS = [
        "elegant",
        "classic",
        "handwriting",
        "modern",
        "book",
        "soft"
    ];

    function element(id) {
        return document.getElementById(id);
    }

    function showMessage(message) {
        const status = element("letter-status");

        if (status) {
            status.textContent = message;
            status.style.display = "block";
        }
    }

    function showLetterPage() {
        const page = element("letters");

        if (!page) {
            console.error("Letters page topilmadi.");
            return false;
        }

        // Faqat sahifalarni almashtirish.
        document.querySelectorAll(".page, section[id]").forEach(item => {
            item.classList.remove("active");
            item.style.display = "none";
        });

        page.style.display = "block";
        page.classList.add("active");

        return true;
    }

    function hideLetterEditor() {
        const ids = [
            "letter-paper-designs",
            "letter-font-designs",
            "create-letter-button",
            "letter-media",
            "letter-media-preview",
            "letter-sender",
            "letter-recipient",
            "letter-title",
            "letter-message"
        ];

        ids.forEach(id => {
            const item = element(id);

            if (item) {
                item.style.display = "none";
            }
        });

        const shareArea = element("letter-share-area");

        if (shareArea) {
            shareArea.style.display = "none";
        }
    }

    function renderLetter(data) {
        const paper = element("letter-preview-paper");
        const title = element("letter-preview-title");
        const message = element("letter-preview-message");
        const sender = element("letter-preview-sender");
        const image = element("letter-preview-image");

        const recipient = element("letter-recipient");

        const safePaper = ALLOWED_PAPERS.includes(data.paper)
            ? data.paper
            : "winter";

        const safeFont = ALLOWED_FONTS.includes(data.font)
            ? data.font
            : "elegant";

        if (paper) {
            paper.className = "";
            paper.classList.add("paper-" + safePaper);
            paper.classList.add("font-" + safeFont);
        }

        if (title) {
            title.textContent = data.title || "Yangi yil maktubi";
        }

        if (message) {
            message.textContent = data.message || "";
        }

        if (sender) {
            sender.textContent = data.sender_name
                ? "Mehr bilan, " + data.sender_name
                : "";
        }

        if (recipient) {
            recipient.value = data.recipient_name || "";
        }

        if (image) {
            if (data.media_url) {
                // API qaytargan lokal media manzili.
                const mediaUrl = new URL(
                    data.media_url,
                    window.location.origin
                );

                if (mediaUrl.origin === window.location.origin) {
                    image.src = mediaUrl.href;
                    image.alt = "Maktubga biriktirilgan rasm";
                    image.style.display = "block";
                } else {
                    image.removeAttribute("src");
                    image.style.display = "none";
                }
            } else {
                image.removeAttribute("src");
                image.style.display = "none";
            }
        }

        hideLetterEditor();
    }

    async function loadSharedLetter() {
        if (!token) return;

        if (!showLetterPage()) {
            return;
        }

        showMessage("✉️ Maktub yuklanmoqda...");

        try {
            const response = await fetch(
                API_URL + encodeURIComponent(token),
                {
                    method: "GET",
                    headers: {
                        "Accept": "application/json"
                    }
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.detail || "Maktub topilmadi."
                );
            }

            renderLetter(data);

            showMessage(
                "🎄 " +
                (data.recipient_name || "Siz") +
                ", sizga yuborilgan maxsus maktub!"
            );

        } catch (error) {
            console.error("Letter loading error:", error);

            showMessage(
                "Maktubni yuklab bo‘lmadi. Havola noto‘g‘ri yoki maktub topilmadi."
            );
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener(
            "DOMContentLoaded",
            loadSharedLetter,
            { once: true }
        );
    } else {
        loadSharedLetter();
    }
})();

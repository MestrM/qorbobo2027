
(() => {
    "use strict";

    const API_URL = "/api/letters/";

    const params = new URLSearchParams(window.location.search);
    const token = params.get("letter");

    function element(id) {
        return document.getElementById(id);
    }

    function showMessage(message) {
        const status = element("letter-status");
        if (status) status.textContent = message;
    }

    async function loadSharedLetter() {
        if (!token) return;

        const page = element("letters");
        if (page) {
            document.querySelectorAll(".page, section[id]").forEach(item => {
                item.classList.remove("active");
                item.style.display = "none";
            });

            page.style.display = "block";
            page.classList.add("active");
        }

        showMessage("✉️ Maktub yuklanmoqda...");

        try {
            const response = await fetch(
                API_URL + encodeURIComponent(token)
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(data.detail || "Maktub topilmadi.");
            }

            const paper = element("letter-preview-paper");
            const title = element("letter-preview-title");
            const message = element("letter-preview-message");
            const sender = element("letter-preview-sender");
            const image = element("letter-preview-image");

            if (paper) {
                paper.className = "";
                paper.classList.add("paper-" + data.paper);
                paper.classList.add("font-" + data.font);
            }

            if (title) title.textContent = data.title || "Yangi yil maktubi";
            if (message) message.textContent = data.message || "";
            if (sender) {
                sender.textContent = data.sender_name
                    ? "Mehr bilan, " + data.sender_name
                    : "";
            }

            if (image) {
                if (data.media_url) {
                    image.src = data.media_url;
                    image.style.display = "block";
                } else {
                    image.removeAttribute("src");
                    image.style.display = "none";
                }
            }

            const recipient = element("letter-recipient");
            const paperDesigns = element("letter-paper-designs");
            const fontDesigns = element("letter-font-designs");
            const createButton = element("create-letter-button");
            const mediaInput = element("letter-media");

            if (recipient) recipient.value = data.recipient_name || "";
            if (paperDesigns) paperDesigns.style.display = "none";
            if (fontDesigns) fontDesigns.style.display = "none";
            if (createButton) createButton.style.display = "none";
            if (mediaInput) mediaInput.style.display = "none";

            const senderInput = element("letter-sender");
            const titleInput = element("letter-title");
            const messageInput = element("letter-message");

            if (senderInput) senderInput.style.display = "none";
            if (titleInput) titleInput.style.display = "none";
            if (messageInput) messageInput.style.display = "none";

            const mediaPreview = element("letter-media-preview");
            if (mediaPreview) mediaPreview.style.display = "none";

            showMessage("🎄 Sizga yuborilgan maktub!");
        } catch (error) {
            console.error("Letter loading error:", error);
            showMessage("Maktubni yuklab bo‘lmadi. Havolani tekshiring.");
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", loadSharedLetter);
    } else {
        loadSharedLetter();
    }
})();


"use strict";

document.addEventListener("DOMContentLoaded", () => {
    const boxColor = document.getElementById("box-color");
    const ribbonColor = document.getElementById("ribbon-color");
    const sticker = document.getElementById("gift-sticker");

    const intro = document.querySelector(".gift-intro");

    if (!boxColor || !ribbonColor || !sticker || !intro) {
        console.warn("Sovg‘a dizayni elementlari topilmadi.");
        return;
    }

    const designs = [
        {
            id: "christmas",
            name: "Yangi yil",
            emoji: "🎄",
            box: "red",
            ribbon: "green",
            sticker: "🎄",
            background: "linear-gradient(135deg, #991b1b, #ef4444)",
            ribbonColor: "#4ade80",
            description: "Bayramona va quvnoq"
        },
        {
            id: "gold",
            name: "Oltin hashamat",
            emoji: "✨",
            box: "gold",
            ribbon: "red",
            sticker: "⭐",
            background: "linear-gradient(135deg, #92630c, #f5d76e)",
            ribbonColor: "#ef4444",
            description: "Nafis va hashamatli"
        },
        {
            id: "winter",
            name: "Qish ertagi",
            emoji: "❄️",
            box: "blue",
            ribbon: "white",
            sticker: "❄️",
            background: "linear-gradient(135deg, #1e40af, #60a5fa)",
            ribbonColor: "#ffffff",
            description: "Sokin qish kayfiyati"
        },
        {
            id: "magic",
            name: "Sehrli sovg‘a",
            emoji: "💜",
            box: "purple",
            ribbon: "gold",
            sticker: "⭐",
            background: "linear-gradient(135deg, #581c87, #c084fc)",
            ribbonColor: "#f5d76e",
            description: "Sehrli va o‘zgacha"
        },
        {
            id: "love",
            name: "Mehr bilan",
            emoji: "❤️",
            box: "red",
            ribbon: "gold",
            sticker: "❤️",
            background: "linear-gradient(135deg, #991b1b, #fb7185)",
            ribbonColor: "#f5d76e",
            description: "Samimiy tilaklar uchun"
        },
        {
            id: "forest",
            name: "Qorli o‘rmon",
            emoji: "🌲",
            box: "green",
            ribbon: "gold",
            sticker: "🎄",
            background: "linear-gradient(135deg, #166534, #4ade80)",
            ribbonColor: "#f5d76e",
            description: "Tabiat ranglarida"
        }
    ];

    const section = document.createElement("section");
    section.className = "gift-design-section";

    section.innerHTML = `
        <h3>🎁 Sovg‘a dizaynini tanlang</h3>
        <p class="gift-design-subtitle">
            O‘zingizga yoqqan tayyor bezakni tanlang.
        </p>

        <div class="gift-design-grid">
            ${designs.map((design, index) => `
                <button
                    type="button"
                    class="gift-design-option ${index === 0 ? "selected" : ""}"
                    data-design="${design.id}"
                    aria-pressed="${index === 0 ? "true" : "false"}"
                >
                    <span
                        class="gift-design-preview"
                        style="background:${design.background}"
                    >
                        <span class="gift-design-emoji">${design.emoji}</span>
                        <span
                            class="gift-design-ribbon"
                            style="background:${design.ribbonColor}"
                        ></span>
                    </span>

                    <span class="gift-design-name">${design.name}</span>
                    <span class="gift-design-description">${design.description}</span>
                </button>
            `).join("")}
        </div>
    `;

    intro.insertAdjacentElement("afterend", section);

    boxColor.classList.add("gift-design-hidden");
    ribbonColor.classList.add("gift-design-hidden");
    sticker.classList.add("gift-design-hidden");

    document.querySelectorAll(
        'label[for="box-color"], label[for="ribbon-color"], label[for="gift-sticker"]'
    ).forEach(label => label.classList.add("gift-design-hidden"));

    function selectDesign(design) {
        boxColor.value = design.box;
        ribbonColor.value = design.ribbon;
        sticker.value = design.sticker;

        [boxColor, ribbonColor, sticker].forEach(field => {
            field.dispatchEvent(new Event("change", { bubbles: true }));
        });

        document.querySelectorAll(".gift-design-option").forEach(button => {
            const selected = button.dataset.design === design.id;

            button.classList.toggle("selected", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        const preview = document.getElementById("preview-box");
        const previewSticker = document.getElementById("preview-sticker");
        const previewRibbon = document.querySelector(".preview-ribbon");

        if (preview) {
            preview.style.background = design.background;
        }

        if (previewSticker) {
            previewSticker.textContent = design.sticker;
        }

        if (previewRibbon) {
            previewRibbon.style.background = design.ribbonColor;
        }
    }

    section.addEventListener("click", event => {
        const button = event.target.closest("[data-design]");
        if (!button) return;

        const design = designs.find(
            item => item.id === button.dataset.design
        );

        if (design) selectDesign(design);
    });

    selectDesign(designs[0]);
});

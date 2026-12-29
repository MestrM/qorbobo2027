
document.addEventListener("DOMContentLoaded", () => {
    const boxColor = document.getElementById("box-color");
    const ribbonColor = document.getElementById("ribbon-color");
    const sticker = document.getElementById("gift-sticker");

    if (!boxColor || !ribbonColor || !sticker) {
        console.warn("Sovg‘a dizayni uchun kerakli maydonlar topilmadi.");
        return;
    }

    const designs = [
        {
            id: "christmas",
            name: "Yangi yil",
            emoji: "🎄",
            box: "red",
            ribbon: "green",
            background: "linear-gradient(135deg, #b91c1c, #ef4444)",
            description: "Bayramona va quvnoq"
        },
        {
            id: "gold",
            name: "Oltin hashamat",
            emoji: "✨",
            box: "gold",
            ribbon: "red",
            background: "linear-gradient(135deg, #b8860b, #f5d76e)",
            description: "Nafis va hashamatli"
        },
        {
            id: "winter",
            name: "Qish ertagi",
            emoji: "❄️",
            box: "blue",
            ribbon: "white",
            background: "linear-gradient(135deg, #2563eb, #93c5fd)",
            description: "Sokin qish kayfiyati"
        },
        {
            id: "magic",
            name: "Sehrli sovg‘a",
            emoji: "💜",
            box: "purple",
            ribbon: "gold",
            background: "linear-gradient(135deg, #6d28d9, #c084fc)",
            description: "Sehrli va o‘zgacha"
        },
        {
            id: "love",
            name: "Mehr bilan",
            emoji: "❤️",
            box: "red",
            ribbon: "gold",
            background: "linear-gradient(135deg, #991b1b, #fb7185)",
            description: "Samimiy tilaklar uchun"
        },
        {
            id: "forest",
            name: "Qorli o‘rmon",
            emoji: "🌲",
            box: "green",
            ribbon: "gold",
            background: "linear-gradient(135deg, #166534, #4ade80)",
            description: "Tabiat ranglarida"
        }
    ];

    const section = document.createElement("section");
    section.className = "gift-design-section";
    section.innerHTML = `
        <h3>🎁 Sovg‘a qutisi dizaynini tanlang</h3>
        <p class="gift-design-subtitle">
            Sizga yoqqan tayyor bezakni tanlang.
        </p>
        <div class="gift-design-grid">
            ${designs.map((design, index) => `
                <button
                    type="button"
                    class="gift-design-option ${index === 0 ? "selected" : ""}"
                    data-design="${design.id}"
                    aria-pressed="${index === 0 ? "true" : "false"}"
                >
                    <span class="gift-design-preview"
                        style="background:${design.background}">
                        <span class="gift-design-emoji">${design.emoji}</span>
                        <span class="gift-design-ribbon"></span>
                    </span>
                    <span class="gift-design-name">${design.name}</span>
                    <span class="gift-design-description">${design.description}</span>
                </button>
            `).join("")}
        </div>
    `;

    const firstField = boxColor.closest("label") || boxColor.parentElement;
    firstField.parentElement.insertBefore(section, firstField);

    [boxColor, ribbonColor, sticker].forEach((field) => {
        const label = field.closest("label");
        if (label) {
            label.classList.add("gift-design-hidden");
        } else {
            field.classList.add("gift-design-hidden");
        }
    });

    function chooseSticker(index) {
        const options = Array.from(sticker.options)
            .filter(option => option.value !== "");

        if (options.length) {
            sticker.value = options[index % options.length].value;
            sticker.dispatchEvent(new Event("change", { bubbles: true }));
        }
    }

    function selectDesign(design, index) {
        boxColor.value = design.box;
        ribbonColor.value = design.ribbon;

        boxColor.dispatchEvent(new Event("change", { bubbles: true }));
        ribbonColor.dispatchEvent(new Event("change", { bubbles: true }));

        chooseSticker(index);

        document.querySelectorAll(".gift-design-option").forEach(button => {
            const selected = button.dataset.design === design.id;
            button.classList.toggle("selected", selected);
            button.setAttribute("aria-pressed", String(selected));
        });

        const preview = document.getElementById("preview-box");
        if (preview) {
            preview.style.background = design.background;
        }

        const previewSticker = document.getElementById("preview-sticker");
        if (previewSticker) {
            previewSticker.textContent = design.emoji;
        }

        const ribbon = document.getElementById("preview-ribbon");
        if (ribbon) {
            ribbon.style.background = design.ribbon;
        }
    }

    section.querySelectorAll(".gift-design-option").forEach((button) => {
        button.addEventListener("click", () => {
            const index = designs.findIndex(
                design => design.id === button.dataset.design
            );

            if (index !== -1) {
                selectDesign(designs[index], index);
            }
        });
    });

    selectDesign(designs[0], 0);
});

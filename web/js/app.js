
"use strict";

/* QORBOBO 2027 — asosiy Mini App */

const tg = window.Telegram?.WebApp;
const $ = id => document.getElementById(id);

const BOT_URL = "https://t.me/Qorbobo2027_OfficialBot";

const state = {
    currentPage: "home",
    bank: null,
    selectedQuestions: [],
    customQuestions: [],
    publicToken: null,
    publicQuestions: [],
    questionSets: [],

    // Yangi 3D sovg‘a sozlamalari
    selectedGiftDesign: "christmas",
    selectedGiftBox: "red",
    selectedGiftRibbon: "gold",
    selectedGiftSticker: "🎄",

    selectedLetterPaper: "winter",
    selectedLetterFont: "elegant",
    letterFile: null
};

/* SOVG‘A DIZAYNLARI */

const GIFT_DESIGNS = {
    christmas: {
        name: "Yangi yil",
        emoji: "🎄",
        box: "red",
        ribbon: "green",
        sticker: "🎄",
        background: "linear-gradient(135deg,#991b1b,#ef4444)",
        ribbonColor: "#4ade80",
        description: "Bayramona va quvnoq"
    },
    gold: {
        name: "Oltin hashamat",
        emoji: "✨",
        box: "gold",
        ribbon: "red",
        sticker: "⭐",
        background: "linear-gradient(135deg,#92630c,#f5d76e)",
        ribbonColor: "#ef4444",
        description: "Nafis va hashamatli"
    },
    winter: {
        name: "Qish ertagi",
        emoji: "❄️",
        box: "blue",
        ribbon: "white",
        sticker: "❄️",
        background: "linear-gradient(135deg,#1e40af,#60a5fa)",
        ribbonColor: "#fff",
        description: "Sokin qish kayfiyati"
    },
    magic: {
        name: "Sehrli sovg‘a",
        emoji: "💜",
        box: "purple",
        ribbon: "gold",
        sticker: "⭐",
        background: "linear-gradient(135deg,#581c87,#c084fc)",
        ribbonColor: "#f5d76e",
        description: "Sehrli va o‘zgacha"
    },
    love: {
        name: "Mehr bilan",
        emoji: "❤️",
        box: "red",
        ribbon: "gold",
        sticker: "❤️",
        background: "linear-gradient(135deg,#991b1b,#fb7185)",
        ribbonColor: "#f5d76e",
        description: "Samimiy tilaklar uchun"
    },
    forest: {
        name: "Qorli o‘rmon",
        emoji: "🌲",
        box: "green",
        ribbon: "gold",
        sticker: "🎄",
        background: "linear-gradient(135deg,#166534,#4ade80)",
        ribbonColor: "#f5d76e",
        description: "Tabiat ranglarida"
    }
};

/* XAT QOG‘OZLARI */

const LETTER_PAPERS = [
    { id: "winter", name: "Qish ertagi", emoji: "❄️", className: "paper-winter", description: "Moviy qor naqshlari" },
    { id: "vintage", name: "Eski maktub", emoji: "📜", className: "paper-vintage", description: "Eski pergament uslubi" },
    { id: "flowers", name: "Nafis gullar", emoji: "🌸", className: "paper-flowers", description: "Nozik gul bezaklari" },
    { id: "gold", name: "Oltin bezak", emoji: "✨", className: "paper-gold", description: "Oltin rangli hashamat" },
    { id: "christmas", name: "Quvnoq bayram", emoji: "🎄", className: "paper-christmas", description: "Yangi yil kayfiyati" },
    { id: "night", name: "Qorli tun", emoji: "🌙", className: "paper-night", description: "Sirli tun manzarasi" }
];

/* SHRIFT TANLOVLARI */

const LETTER_FONTS = [
    { id: "elegant", name: "Nafis", family: "Georgia,serif", sample: "Samimiy tilaklar" },
    { id: "classic", name: "Klassik", family: "Arial,sans-serif", sample: "Samimiy tilaklar" },
    { id: "handwriting", name: "Qo‘lyozma", family: "cursive", sample: "Samimiy tilaklar" },
    { id: "modern", name: "Zamonaviy", family: "Trebuchet MS,sans-serif", sample: "Samimiy tilaklar" },
    { id: "book", name: "Kitob uslubi", family: "Palatino Linotype,serif", sample: "Samimiy tilaklar" },
    { id: "soft", name: "Yumshoq", family: "Verdana,sans-serif", sample: "Samimiy tilaklar" }
];

/* TELEGRAM */

if (tg) {
    tg.ready();
    tg.expand();

    try {
        tg.setHeaderColor("#081629");
        tg.setBackgroundColor("#081629");
    } catch (_) {}
}

/* UMUMIY YORDAMCHI FUNKSIYALAR */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function showStatus(id, message, error = false) {
    const el = $(id);
    if (!el) return;

    el.textContent = message;
    el.classList.toggle("error", error);
    el.classList.toggle("success", !error && Boolean(message));
}

function showPage(name) {
    const page = $(name);
    if (!page || !page.classList.contains("page")) return;

    document.querySelectorAll(".page").forEach(item => {
        item.classList.toggle("active", item.id === name);
    });

    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.page === name);
    });

    state.currentPage = name;

    if (name === "answers") loadMyQuestionSets();

    window.scrollTo({ top: 0, behavior: "smooth" });
    tg?.HapticFeedback?.selectionChanged();
}

function authHeaders() {
    if (!tg?.initData) {
        throw new Error("Ilovani Telegram ichidan oching.");
    }

    return {
        "Content-Type": "application/json",
        Authorization: `tma ${tg.initData}`
    };
}

async function apiRequest(url, options = {}) {
    const response = await fetch(url, options);
    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(
            typeof data.detail === "string"
                ? data.detail
                : "Server bilan bog‘lanishda xatolik."
        );
    }

    return data;
}

async function copyText(value) {
    if (!value) throw new Error("Havola topilmadi.");

    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        return;
    }

    const field = document.createElement("textarea");
    field.value = value;
    field.style.position = "fixed";
    field.style.opacity = "0";
    document.body.appendChild(field);
    field.select();

    const copied = document.execCommand("copy");
    field.remove();

    if (!copied) throw new Error("Nusxalash bajarilmadi.");
}

function shareTelegram(url, message) {
    if (!url) throw new Error("Avval havola yarating.");

    const shareUrl =
        "https://t.me/share/url?url=" +
        encodeURIComponent(url) +
        "&text=" +
        encodeURIComponent(message);

    if (tg?.openTelegramLink) {
        tg.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, "_blank", "noopener");
    }
}

function botStartLink(payload) {
    return `${BOT_URL}?start=${encodeURIComponent(payload)}`;
}

/* NAVIGATSIYA */

document.addEventListener("click", event => {
    const nav = event.target.closest("[data-page]");
    const open = event.target.closest("[data-open-page]");

    if (nav) showPage(nav.dataset.page);
    if (open) showPage(open.dataset.openPage);
});

/* TELEGRAM PROFILI */

function initializeUser() {
    const user = tg?.initDataUnsafe?.user;
    if (!user) return;

    const name = [user.first_name, user.last_name]
        .filter(Boolean)
        .join(" ") || "Mehmon";

    if ($("user-name")) $("user-name").textContent = name;
    if ($("profile-name")) $("profile-name").textContent = name;
    if ($("gift-sender")) $("gift-sender").value = name;
    if ($("letter-sender")) $("letter-sender").value = name;

    if ($("telegram-username")) {
        $("telegram-username").textContent = user.username
            ? "@" + user.username
            : "Username mavjud emas";
    }
}

async function loadProfile() {
    if (!tg?.initData) {
        if ($("user-code")) $("user-code").textContent = "Telegram orqali oching";
        return;
    }

    try {
        const data = await apiRequest("/api/users/me", {
            headers: { Authorization: `tma ${tg.initData}` }
        });

        if (data.user_code && $("user-code")) {
            $("user-code").textContent = data.user_code;
        }

        if (data.first_name) {
            if ($("user-name")) $("user-name").textContent = data.first_name;
            if ($("profile-name")) $("profile-name").textContent = data.first_name;

            if ($("gift-sender") && !$("gift-sender").value) {
                $("gift-sender").value = data.first_name;
            }

            if ($("letter-sender") && !$("letter-sender").value) {
                $("letter-sender").value = data.first_name;
            }
        }

        if (data.username && $("telegram-username")) {
            $("telegram-username").textContent = "@" + data.username;
        }
    } catch (error) {
        console.warn("Profil yuklanmadi:", error.message);
        if ($("user-code")) $("user-code").textContent = "Profil yuklanmadi";
    }
}

/* SAVOLLAR BANKI */

async function loadQuestionBank() {
    try {
        state.bank = await apiRequest("/api/questions/bank");
        renderFeaturedQuestions();
        renderQuestionCategories();
    } catch (error) {
        if ($("featured-questions")) {
            $("featured-questions").textContent =
                "Savollarni yuklab bo‘lmadi: " + error.message;
        }
    }
}

function isQuestionSelected(question) {
    return state.selectedQuestions.includes(question);
}

function addQuestion(question, isCustom = false) {
    const cleaned = question.trim();
    if (!cleaned) return;

    if (isQuestionSelected(cleaned)) {
        showStatus("question-status", "Bu savol allaqachon tanlangan.", true);
        return;
    }

    state.selectedQuestions.push(cleaned);

    if (isCustom && !state.customQuestions.includes(cleaned)) {
        state.customQuestions.push(cleaned);
    }

    renderSelectedQuestions();
    renderFeaturedQuestions();
    renderQuestionCategories();
    renderCustomQuestions();

    showStatus("question-status", "Savol ro‘yxatga qo‘shildi.");
}

function removeQuestion(question) {
    state.selectedQuestions = state.selectedQuestions.filter(item => item !== question);
    state.customQuestions = state.customQuestions.filter(item => item !== question);

    renderSelectedQuestions();
    renderFeaturedQuestions();
    renderQuestionCategories();
    renderCustomQuestions();
}

function renderQuestionOption(question) {
    const checked = isQuestionSelected(question) ? "checked" : "";

    return `
        <label class="question-option">
            <input type="checkbox" data-question="${escapeHTML(question)}" ${checked}>
            <span>${escapeHTML(question)}</span>
        </label>
    `;
}

function renderFeaturedQuestions() {
    if (!state.bank || !$("featured-questions")) return;

    $("featured-questions").innerHTML =
        (state.bank.featured || []).map(renderQuestionOption).join("");
}

function renderQuestionCategories() {
    if (!state.bank || !$("question-categories")) return;

    $("question-categories").innerHTML = (state.bank.categories || [])
        .map(category => `
            <div>
                <h3 class="category-title">${escapeHTML(category.title)}</h3>
                <div class="question-list">
                    ${(category.questions || []).map(renderQuestionOption).join("")}
                </div>
            </div>
        `).join("");
}

function renderSelectedQuestions() {
    if (!$("selected-questions")) return;

    if ($("selected-count")) {
        $("selected-count").textContent =
            `Tanlangan savollar: ${state.selectedQuestions.length} ta`;
    }

    if (!state.selectedQuestions.length) {
        $("selected-questions").innerHTML =
            '<p class="small-muted">Hozircha savol tanlanmagan.</p>';
        return;
    }

    $("selected-questions").innerHTML = state.selectedQuestions
        .map((question, index) => `
            <div class="selected-item">
                <span>${index + 1}. ${escapeHTML(question)}</span>
                <button class="remove-question"
                    data-remove-question="${escapeHTML(question)}" type="button">✕</button>
            </div>
        `).join("");
}

function renderCustomQuestions() {
    if (!$("custom-question-list")) return;

    $("custom-question-list").innerHTML = state.customQuestions
        .map(question => `<div class="custom-item">✍️ ${escapeHTML(question)}</div>`)
        .join("");
}

$("featured-questions")?.addEventListener("change", event => {
    const input = event.target.closest("[data-question]");
    if (!input) return;
    input.checked ? addQuestion(input.dataset.question) : removeQuestion(input.dataset.question);
});

$("question-categories")?.addEventListener("change", event => {
    const input = event.target.closest("[data-question]");
    if (!input) return;
    input.checked ? addQuestion(input.dataset.question) : removeQuestion(input.dataset.question);
});

$("selected-questions")?.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-question]");
    if (button) removeQuestion(button.dataset.removeQuestion);
});

$("show-more-questions")?.addEventListener("click", () => {
    const allQuestions = $("all-questions");
    if (!allQuestions) return;

    const hidden = allQuestions.classList.toggle("hidden");
    $("show-more-questions").textContent =
        hidden ? "Yana savollar" : "Savollarni yashirish";
});

$("add-custom-question")?.addEventListener("click", () => {
    const input = $("custom-question-input");
    if (!input) return;

    const value = input.value.trim();

    if (!value) {
        showStatus("question-status", "Avval savolingizni yozing.", true);
        return;
    }

    addQuestion(value, true);
    input.value = "";
});

/* SAVOLLAR HAVOLASI */

async function saveQuestionSet() {
    const button = $("save-question-set");

    if (!button) return;

    if (!state.selectedQuestions.length) {
        showStatus("question-status", "Kamida bitta savol tanlang.", true);
        return;
    }

    button.disabled = true;
    showStatus("question-status", "Havola yaratilmoqda...");

    try {
        const data = await apiRequest("/api/questions/sets", {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
                questions: state.selectedQuestions,
                custom_questions: state.customQuestions
            })
        });

        const link = botStartLink(`questions_${data.share_token}`);

        if ($("question-share-link")) $("question-share-link").value = link;
        $("question-share-area")?.classList.remove("hidden");

        showStatus("question-status",
            `Tayyor! ${data.question_count} ta savol uchun havola yaratildi.`);

        tg?.HapticFeedback?.notificationOccurred("success");
        loadMyQuestionSets();
    } catch (error) {
        showStatus("question-status", error.message, true);
        tg?.HapticFeedback?.notificationOccurred("error");
    } finally {
        button.disabled = false;
    }
}

$("save-question-set")?.addEventListener("click", saveQuestionSet);

$("copy-question-link")?.addEventListener("click", async () => {
    try {
        await copyText($("question-share-link")?.value);
        showStatus("question-status", "Havola nusxalandi!");
    } catch (error) {
        showStatus("question-status", error.message, true);
    }
});

$("share-question-link")?.addEventListener("click", () => {
    try {
        shareTelegram($("question-share-link")?.value,
            "Senga bir nechta savollarim bor. Javob berib yubor! 💌");
    } catch (error) {
        showStatus("question-status", error.message, true);
    }
});

/* OMMAVIY SAVOLLAR VA JAVOBLAR */

async function loadPublicQuestions(token) {
    state.publicToken = token;
    showPage("answer-form-page");

    if ($("public-questions-list")) {
        $("public-questions-list").textContent = "Savollar yuklanmoqda...";
    }

    try {
        const data = await apiRequest(
            `/api/questions/share/${encodeURIComponent(token)}`
        );

        state.publicQuestions = data.questions || [];
        if (!state.publicQuestions.length) {
            throw new Error("Bu havolada savollar yo‘q.");
        }

        $("public-questions-list").innerHTML = state.publicQuestions
            .map((question, index) => `
                <div class="question-input-card">
                    <label for="public-answer-${question.id}">
                        ${index + 1}. ${escapeHTML(question.text)}
                    </label>
                    <textarea id="public-answer-${question.id}"
                        data-answer-id="${question.id}" maxlength="5000"
                        placeholder="Javobingizni yozing..."></textarea>
                </div>
            `).join("");
    } catch (error) {
        if ($("public-questions-list")) {
            $("public-questions-list").textContent = error.message;
        }
    }
}

async function submitAnswers() {
    const name = $("responder-name")?.value.trim();

    if (!name) {
        showStatus("answer-status", "Ismingizni kiriting.", true);
        return;
    }

    if (!state.publicToken || !state.publicQuestions.length) {
        showStatus("answer-status", "Savollar topilmadi.", true);
        return;
    }

    const answers = [];

    document.querySelectorAll("[data-answer-id]").forEach(field => {
        if (field.value.trim()) {
            answers.push({
                question_id: Number(field.dataset.answerId),
                answer_text: field.value.trim()
            });
        }
    });

    if (!answers.length) {
        showStatus("answer-status", "Kamida bitta savolga javob yozing.", true);
        return;
    }

    const button = $("submit-answers");
    if (!button) return;

    button.disabled = true;
    showStatus("answer-status", "Javoblar yuborilmoqda...");

    try {
        await apiRequest(
            `/api/questions/share/${encodeURIComponent(state.publicToken)}/answers`,
            {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ responder_name: name, answers })
            }
        );

        showStatus("answer-status", "🎉 Javoblaringiz muvaffaqiyatli yuborildi! Rahmat.");
        button.classList.add("hidden");

        document.querySelectorAll("[data-answer-id]").forEach(field => {
            field.disabled = true;
        });

        if ($("responder-name")) $("responder-name").disabled = true;
        tg?.HapticFeedback?.notificationOccurred("success");
    } catch (error) {
        showStatus("answer-status", error.message, true);
        button.disabled = false;
    }
}

$("submit-answers")?.addEventListener("click", submitAnswers);

/* FOYDALANUVCHINING SAVOL TO‘PLAMLARI */

async function loadMyQuestionSets() {
    const container = $("my-question-sets");
    if (!container) return;

    if (!tg?.initData) {
        container.textContent = "To‘plamlaringizni ko‘rish uchun Telegram orqali kiring.";
        return;
    }

    try {
        const data = await apiRequest("/api/questions/my", {
            headers: { Authorization: `tma ${tg.initData}` }
        });

        state.questionSets = data.sets || [];

        if (!state.questionSets.length) {
            container.innerHTML = "<p>Hali savollar to‘plami yaratmagansiz.</p>";
            return;
        }

        container.innerHTML = state.questionSets.map((set, index) => `
            <div class="selected-item">
                <div>
                    <strong>${index + 1}-to‘plam</strong>
                    <p>${set.questions.length} ta savol</p>
                </div>
                ${set.share_token
                    ? `<button data-view-answers="${escapeHTML(set.share_token)}">Javoblarni ko‘rish</button>`
                    : "<span>Eski to‘plam</span>"}
            </div>
        `).join("");
    } catch (error) {
        container.textContent = error.message;
    }
}

async function loadReceivedAnswers(token) {
    const container = $("received-answers");
    if (!container) return;

    container.classList.remove("hidden");
    container.textContent = "Javoblar yuklanmoqda...";

    try {
        const data = await apiRequest(
            `/api/questions/my/${encodeURIComponent(token)}/answers`,
            { headers: { Authorization: `tma ${tg.initData}` } }
        );

        container.innerHTML = `
            <h3>📬 Kelgan javoblar</h3>
            ${(data.questions || []).map(question => `
                <div class="answer-card">
                    <strong>${escapeHTML(question.question)}</strong>
                    ${question.answers?.length
                        ? question.answers.map(answer => `
                            <div class="answer-card">
                                <strong>👤 ${escapeHTML(answer.name)}</strong>
                                <p>${escapeHTML(answer.text)}</p>
                            </div>
                        `).join("")
                        : "<p>Hozircha javob yo‘q.</p>"}
                </div>
            `).join("")}
        `;

        container.scrollIntoView({ behavior: "smooth" });
    } catch (error) {
        container.textContent = error.message;
    }
}

$("my-question-sets")?.addEventListener("click", event => {
    const button = event.target.closest("[data-view-answers]");
    if (button) loadReceivedAnswers(button.dataset.viewAnswers);
});

/* 3D SOVG‘A DIZAYNLARI */

const GIFT_COLORS = ["red", "blue", "green", "gold", "purple", "white"];

function updateGiftPreview() {
    const preview = $("preview-box");
    if (!preview) return;

    const body = preview.querySelector(".gift-box-body");
    const lid = preview.querySelector(".gift-box-lid");
    const ribbon = preview.querySelector(".gift-box-ribbon");
    const bow = preview.querySelector(".gift-box-bow");

    if (body) {
        body.classList.remove(...GIFT_COLORS.map(color => `box-${color}`));
        body.classList.add(`box-${state.selectedGiftBox}`);
    }

    if (lid) {
        lid.classList.remove(...GIFT_COLORS.map(color => `box-${color}`));
        lid.classList.add(`box-${state.selectedGiftBox}`);
    }

    if (ribbon) {
        ribbon.classList.remove(...GIFT_COLORS.map(color => `ribbon-${color}`));
        ribbon.classList.add(`ribbon-${state.selectedGiftRibbon}`);
    }

    if (bow) {
        bow.classList.remove(...GIFT_COLORS.map(color => `ribbon-${color}`));
        bow.classList.add(`ribbon-${state.selectedGiftRibbon}`);
    }

    if ($("preview-sticker")) {
        $("preview-sticker").textContent = state.selectedGiftSticker;
    }

    if ($("preview-title")) {
        $("preview-title").textContent =
            $("gift-title")?.value.trim() || "Yangi yil mo‘jizasi";
    }

    // Eski select elementlari bilan moslik
    if ($("box-color")) $("box-color").value = state.selectedGiftBox;
    if ($("ribbon-color")) $("ribbon-color").value = state.selectedGiftRibbon;
    if ($("gift-sticker")) $("gift-sticker").value = state.selectedGiftSticker;
}

function updateGiftSelection(selector, dataAttribute, selectedValue) {
    document.querySelectorAll(selector).forEach(button => {
        const selected = button.dataset[dataAttribute] === selectedValue;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function selectGiftBox(color) {
    if (!GIFT_COLORS.includes(color)) return;

    state.selectedGiftBox = color;
    updateGiftSelection(".gift-design-option", "boxColor", color);
    updateGiftPreview();

    tg?.HapticFeedback?.selectionChanged();
}

function selectGiftRibbon(color) {
    if (!GIFT_COLORS.includes(color)) return;

    state.selectedGiftRibbon = color;
    updateGiftSelection(".ribbon-option", "ribbonColor", color);
    updateGiftPreview();

    tg?.HapticFeedback?.selectionChanged();
}

function selectGiftSticker(sticker) {
    if (!sticker) return;

    state.selectedGiftSticker = sticker;
    updateGiftSelection(".sticker-option", "sticker", sticker);
    updateGiftPreview();

    tg?.HapticFeedback?.selectionChanged();
}

function setupGiftDesigns() {
    if (!$("gifts")) return;

    const designContainer = $("gift-design-options");

    // Quti ranglari
    designContainer?.addEventListener("click", event => {
        const button = event.target.closest(".gift-design-option");
        if (!button) return;

        selectGiftBox(button.dataset.boxColor);
    });

    // Lenta ranglari
    document.querySelectorAll(".ribbon-option").forEach(button => {
        button.addEventListener("click", () => {
            selectGiftRibbon(button.dataset.ribbonColor);
        });
    });

    // Stikerlar
    document.querySelectorAll(".sticker-option").forEach(button => {
        button.addEventListener("click", () => {
            selectGiftSticker(button.dataset.sticker);
        });
    });

    // Dastlabki ko‘rinish
    updateGiftSelection(".gift-design-option", "boxColor", state.selectedGiftBox);
    updateGiftSelection(".ribbon-option", "ribbonColor", state.selectedGiftRibbon);
    updateGiftSelection(".sticker-option", "sticker", state.selectedGiftSticker);

    updateGiftPreview();
}

$("gift-title")?.addEventListener("input", updateGiftPreview);

/* SOVG‘A YARATISH */

async function createGift() {
    const sender = $("gift-sender")?.value.trim();
    const recipient = $("gift-recipient")?.value.trim();
    const title = $("gift-title")?.value.trim();
    const message = $("gift-message")?.value.trim();

    if (!sender || !title || !message) {
        showStatus("gift-status", "Ismingiz, sovg‘a nomi va xabarni kiriting.", true);
        return;
    }

    if (!tg?.initData) {
        showStatus("gift-status", "Sovg‘a yaratish uchun ilovani Telegram ichidan oching.", true);
        return;
    }

    const button = $("create-gift-button");
    if (!button) return;

    button.disabled = true;
    showStatus("gift-status", "Sovg‘a tayyorlanmoqda...");

    try {
        const data = await apiRequest("/api/gifts/", {
            method: "POST",
            headers: authHeaders(),
            body: JSON.stringify({
                sender_name: sender,
                recipient_name: recipient || null,
                title,
                message,
                box_color: state.selectedGiftBox,
                ribbon_color: state.selectedGiftRibbon,
                sticker: state.selectedGiftSticker
            })
        });

        const link = data.share_url || botStartLink(`gift_${data.id}`);

        if ($("gift-share-link")) $("gift-share-link").value = link;
        $("gift-share-area")?.classList.remove("hidden");

        showStatus("gift-status", "🎉 Sovg‘angiz yaratildi!");
        tg?.HapticFeedback?.notificationOccurred("success");
    } catch (error) {
        showStatus("gift-status", error.message, true);
        tg?.HapticFeedback?.notificationOccurred("error");
    } finally {
        button.disabled = false;
    }
}

$("create-gift-button")?.addEventListener("click", createGift);

$("copy-gift-link")?.addEventListener("click", async () => {
    try {
        await copyText($("gift-share-link")?.value);
        showStatus("gift-status", "Havola nusxalandi!");
    } catch (error) {
        showStatus("gift-status", error.message, true);
    }
});

$("share-gift-link")?.addEventListener("click", () => {
    try {
        shareTelegram($("gift-share-link")?.value, "Senga Yangi yil sovg‘am bor! 🎁");
    } catch (error) {
        showStatus("gift-status", error.message, true);
    }
});

/* SOVG‘ANI OCHISH */

async function openGift(id) {
    showPage("home");

    $("gift-view")?.classList.remove("hidden");

    if ($("gift-view-content")) {
        $("gift-view-content").textContent = "Sovg‘a yuklanmoqda...";
    }

    try {
        const data = await apiRequest(`/api/gifts/${encodeURIComponent(id)}`);
        const content = $("gift-view-content");
        if (!content) return;

        content.replaceChildren();

        const heading = document.createElement("h3");
        heading.textContent = `${data.sticker || "🎁"} ${data.title}`;
        content.appendChild(heading);

        if (!data.is_opened) {
            const waiting = document.createElement("p");
            waiting.textContent = data.unlock_message ||
                "Sovg‘a belgilangan vaqtda ochiladi.";
            content.appendChild(waiting);
        } else {
            const message = document.createElement("div");
            message.className = "gift-message";
            message.textContent = data.message || "";

            const sender = document.createElement("p");
            sender.textContent = `— ${data.sender_name}`;

            content.append(message, sender);
        }
    } catch (error) {
        if ($("gift-view-content")) {
            $("gift-view-content").textContent = error.message;
        }
    }
}

$("close-gift-button")?.addEventListener("click", () => {
    $("gift-view")?.classList.add("hidden");
    showPage("home");
});

/* XAT DIZAYNLARI */

function setupLetterDesigns() {
    const papers = $("letter-paper-designs");
    const fonts = $("letter-font-designs");

    if (!papers || !fonts) return;

    papers.innerHTML = LETTER_PAPERS.map(paper => `
        <button type="button" class="letter-design-option"
            data-paper="${paper.id}">
            <span class="letter-design-sample ${paper.className}">
                ${paper.emoji}<br>ABC
            </span>
            <strong>${paper.name}</strong>
            <small>${paper.description}</small>
        </button>
    `).join("");

    fonts.innerHTML = LETTER_FONTS.map(font => `
        <button type="button" class="letter-font-option"
            data-font="${font.id}"
            style="font-family:${font.family}">
            <strong>${font.name}</strong>
            <span>${font.sample}</span>
        </button>
    `).join("");

    papers.addEventListener("click", event => {
        const button = event.target.closest("[data-paper]");
        if (!button) return;

        state.selectedLetterPaper = button.dataset.paper;
        updateLetterDesign();
    });

    fonts.addEventListener("click", event => {
        const button = event.target.closest("[data-font]");
        if (!button) return;

        state.selectedLetterFont = button.dataset.font;
        updateLetterDesign();
    });

    updateLetterDesign();
}

function updateLetterDesign() {
    const paper = LETTER_PAPERS.find(item => item.id === state.selectedLetterPaper);
    const font = LETTER_FONTS.find(item => item.id === state.selectedLetterFont);

    if (!paper || !font) return;

    document.querySelectorAll("[data-paper]").forEach(button => {
        button.classList.toggle("selected", button.dataset.paper === paper.id);
    });

    document.querySelectorAll("[data-font]").forEach(button => {
        button.classList.toggle("selected", button.dataset.font === font.id);
    });

    const preview = $("letter-preview-paper");
    if (preview) {
        preview.className = `letter-paper ${paper.className}`;
        preview.style.fontFamily = font.family;
    }

    updateLetterPreview();
}

function updateLetterPreview() {
    if (!$("letter-preview-title")) return;

    $("letter-preview-title").textContent =
        $("letter-title")?.value.trim() || "Yangi yil tilaklari";

    $("letter-preview-message").textContent =
        $("letter-message")?.value.trim() || "Xatingiz matni shu yerda ko‘rinadi...";

    $("letter-preview-sender").textContent =
        "Mehr bilan, " + ($("letter-sender")?.value.trim() || "Siz") + " ❤️";

    if ($("letter-preview-image")) {
        $("letter-preview-image").replaceChildren();

        if (state.letterFile) {
            const image = document.createElement("img");
            image.alt = "Xatga biriktirilgan rasm";
            image.className = "letter-attached-image";
            image.src = URL.createObjectURL(state.letterFile);
            $("letter-preview-image").appendChild(image);
        }
    }
}

["letter-title", "letter-message", "letter-sender"].forEach(id => {
    $(id)?.addEventListener("input", updateLetterPreview);
});

/* XATGA RASM YOKI GIF BIRIKTIRISH */

$("letter-media")?.addEventListener("change", event => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
        showStatus("letter-status", "Faqat rasm yoki GIF tanlang.", true);
        event.target.value = "";
        return;
    }

    if (file.size > 8 * 1024 * 1024) {
        showStatus("letter-status", "Rasm/GIF hajmi 8 MB dan oshmasin.", true);
        event.target.value = "";
        return;
    }

    state.letterFile = file;

    const preview = $("letter-media-preview");
    if (preview) {
        preview.replaceChildren();

        const image = document.createElement("img");
        image.src = URL.createObjectURL(file);
        image.alt = "Tanlangan rasm yoki GIF";
        image.className = "letter-attached-image";
        preview.appendChild(image);
    }

    updateLetterPreview();
    showStatus("letter-status", "Rasm yoki GIF biriktirildi.");
});

$("remove-letter-media")?.addEventListener("click", () => {
    state.letterFile = null;

    if ($("letter-media")) $("letter-media").value = "";

    if ($("letter-media-preview")) {
        $("letter-media-preview").innerHTML =
            '<p class="small-muted">Hozircha rasm tanlanmagan.</p>';
    }

    updateLetterPreview();
    showStatus("letter-status", "Biriktirma olib tashlandi.");
});

/* XAT YARATISH */

async function createLetter() {
    const sender = $("letter-sender")?.value.trim();
    const recipient = $("letter-recipient")?.value.trim();
    const title = $("letter-title")?.value.trim();
    const message = $("letter-message")?.value.trim();

    if (!sender || !title || !message) {
        showStatus("letter-status", "Ismingiz, sarlavha va xat matnini kiriting.", true);
        return;
    }

    if (!tg?.initData) {
        showStatus("letter-status", "Xat yaratish uchun Telegram ichidan oching.", true);
        return;
    }

    const button = $("create-letter-button");
    if (!button) return;

    button.disabled = true;
    showStatus("letter-status", "Xatingiz tayyorlanmoqda...");

    try {
        const form = new FormData();

        form.append("sender_name", sender);
        form.append("recipient_name", recipient || "");
        form.append("title", title);
        form.append("message", message);
        form.append("paper", state.selectedLetterPaper);
        form.append("font", state.selectedLetterFont);

        if (state.letterFile) {
            form.append("media", state.letterFile);
        }

        const response = await fetch("/api/letters/", {
            method: "POST",
            headers: {
                Authorization: `tma ${tg.initData}`
            },
            body: form
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok) {
            throw new Error(data.detail || "Xatni saqlashda xatolik.");
        }

        const link = data.share_url ||
            (data.share_token ? botStartLink(`letter_${data.share_token}`) : "");

        if (!link) {
            throw new Error("Xat yaratildi, lekin havola qaytmadi.");
        }

        if ($("letter-share-link")) $("letter-share-link").value = link;
        $("letter-share-area")?.classList.remove("hidden");

        showStatus("letter-status", "🎉 Xatingiz yaratildi!");
        tg?.HapticFeedback?.notificationOccurred("success");
    } catch (error) {
        showStatus("letter-status", error.message, true);
    } finally {
        button.disabled = false;
    }
}

$("create-letter-button")?.addEventListener("click", createLetter);

$("copy-letter-link")?.addEventListener("click", async () => {
    try {
        await copyText($("letter-share-link")?.value);
        showStatus("letter-status", "Xat havolasi nusxalandi!");
    } catch (error) {
        showStatus("letter-status", error.message, true);
    }
});

$("share-letter-link")?.addEventListener("click", () => {
    try {
        shareTelegram($("letter-share-link")?.value, "Senga maxsus Yangi yil xati yubordim! ✉️");
    } catch (error) {
        showStatus("letter-status", error.message, true);
    }
});

/* TAKLIF HAVOLASI */

function initializeInvite() {
    if ($("invite-link")) $("invite-link").value = BOT_URL;
}

$("copy-invite-button")?.addEventListener("click", async () => {
    try {
        await copyText($("invite-link")?.value);
        showStatus("invite-status", "Taklif havolasi nusxalandi!");
    } catch (error) {
        showStatus("invite-status", error.message, true);
    }
});

$("share-invite-button")?.addEventListener("click", () => {
    try {
        shareTelegram(BOT_URL, "QORBOBO 2027 ga qo‘shil! 🎄");
    } catch (error) {
        showStatus("invite-status", error.message, true);
    }
});

/* QOR VA BAYRAMONA BEZAK */

function setupSnow() {
    if (document.querySelector(".snow-layer")) return;

    const layer = document.createElement("div");
    layer.className = "snow-layer";
    layer.setAttribute("aria-hidden", "true");

    for (let i = 0; i < 24; i++) {
        const flake = document.createElement("span");
        flake.className = "snowflake";
        flake.textContent = ["❄", "✦", "·"][i % 3];
        flake.style.left = `${(i * 37) % 100}%`;
        flake.style.animationDelay = `${(i % 9) * -1.3}s`;
        flake.style.animationDuration = `${8 + (i % 8)}s`;
        flake.style.opacity = String(0.3 + (i % 6) / 10);
        layer.appendChild(flake);
    }

    document.body.appendChild(layer);
}

/* TELEGRAM ORQAGA QAYTISH */

if (tg?.BackButton) {
    tg.BackButton.onClick(() => {
        $("gift-view")?.classList.add("hidden");
        showPage("home");
        tg.BackButton.hide();
    });
}

/* ILOVANI ISHGA TUSHIRISH */

async function initializeApp() {
    initializeUser();
    initializeInvite();

    setupGiftDesigns();
    setupLetterDesigns();
    setupSnow();

    updateGiftPreview();
    updateLetterPreview();

    renderSelectedQuestions();

    await loadProfile();
    await loadQuestionBank();

    const params = new URLSearchParams(location.search);
    const giftId = params.get("gift");
    const questionToken = params.get("questions");
    const letterToken = params.get("letter");

    if (questionToken) {
        await loadPublicQuestions(questionToken);
    } else if (giftId && /^\d+$/.test(giftId)) {
        await openGift(giftId);
    } else if (letterToken) {
        showPage("letters");
        showStatus("letter-status",
            "Xat havolasi aniqlandi. Xatni ko‘rish funksiyasi serverga ulanmoqda.");
    } else {
        showPage("home");
    }

    console.log("QORBOBO 2027 ishga tushdi.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
} else {
    initializeApp();
}

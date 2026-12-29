
"use strict";

/* =========================================
   QORBOBO 2027 — ASOSIY MINI APP
========================================= */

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
    selectedGiftDesign: "christmas",
    selectedLetterPaper: "fairytale",
    selectedLetterFont: "handwriting",
    letterFile: null,
    letterObjectUrl: null,
    mediaObjectUrl: null
};

/* =========================================
   SOVG‘A DIZAYNLARI
========================================= */

const GIFT_DESIGNS = {
    christmas: { name: "Qizil hashamat", box: "red", ribbon: "gold", sticker: "🎄" },
    winter: { name: "Qish ertagi", box: "blue", ribbon: "white", sticker: "❄️" },
    forest: { name: "Zumrad o‘rmon", box: "green", ribbon: "gold", sticker: "🌲" },
    gold: { name: "Oltin mo‘jiza", box: "gold", ribbon: "red", sticker: "⭐" },
    magic: { name: "Sehrli tun", box: "purple", ribbon: "gold", sticker: "✨" },
    snow: { name: "Qor malikasi", box: "white", ribbon: "blue", sticker: "❄️" }
};

/* =========================================
   MAKTUB QOG‘OZLARI — O‘ZGARTIRILMADI
========================================= */

const LETTER_PAPERS = [
    {
        id: "winter",
        name: "Qorli ertak",
        emoji: "❄️",
        description: "Oppoq qor va muz kristallari",
        className: "paper-winter"
    },
    {
        id: "fairytale",
        name: "Sehrli qirollik",
        emoji: "🏰",
        description: "Ertaklardagi sehrli maktub",
        className: "paper-fairytale"
    },
    {
        id: "snowqueen",
        name: "Qor malikasi",
        emoji: "👑",
        description: "Moviy va kumush jilolar",
        className: "paper-snowqueen"
    },
    {
        id: "enchanted",
        name: "Sehrli bog‘",
        emoji: "🌸",
        description: "Gullar va nozik naqshlar",
        className: "paper-enchanted"
    },
    {
        id: "starlight",
        name: "Yulduzli tun",
        emoji: "🌙",
        description: "Sirli osmon va yulduzlar",
        className: "paper-starlight"
    },
    {
        id: "golden",
        name: "Oltin ertak",
        emoji: "✨",
        description: "Oltin rangli nafis bezaklar",
        className: "paper-golden"
    }
];

/* =========================================
   MAKTUB SHRIFTLARI — O‘ZGARTIRILMADI
========================================= */

const LETTER_FONTS = [
    {
        id: "elegant",
        name: "Nafis",
        family: "Georgia, serif",
        className: "font-elegant",
        sample: "Samimiy tilaklar"
    },
    {
        id: "classic",
        name: "Klassik",
        family: "Arial, sans-serif",
        className: "font-classic",
        sample: "Samimiy tilaklar"
    },
    {
        id: "handwriting",
        name: "Qo‘lyozma",
        family: "cursive",
        className: "font-handwriting",
        sample: "Samimiy tilaklar"
    },
    {
        id: "modern",
        name: "Zamonaviy",
        family: "Trebuchet MS, sans-serif",
        className: "font-modern",
        sample: "Samimiy tilaklar"
    },
    {
        id: "book",
        name: "Kitob uslubi",
        family: "Palatino Linotype, serif",
        className: "font-book",
        sample: "Samimiy tilaklar"
    },
    {
        id: "soft",
        name: "Yumshoq",
        family: "Verdana, sans-serif",
        className: "font-soft",
        sample: "Samimiy tilaklar"
    }
];

/* =========================================
   TELEGRAM
========================================= */

if (tg) {
    tg.ready();
    tg.expand();

    try {
        tg.setHeaderColor("#081629");
        tg.setBackgroundColor("#081629");
    } catch (_) {}
}

/* =========================================
   YORDAMCHI FUNKSIYALAR
========================================= */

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

/* =========================================
   NAVIGATSIYA
========================================= */

document.addEventListener("click", event => {
    const nav = event.target.closest("[data-page]");
    const open = event.target.closest("[data-open-page]");

    if (nav) showPage(nav.dataset.page);
    if (open) showPage(open.dataset.openPage);
});

/* =========================================
   FOYDALANUVCHI PROFILI
========================================= */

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
        if ($("user-code")) {
            $("user-code").textContent = "Telegram orqali oching";
        }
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

/* =========================================
   SAVOLLAR BANKI
========================================= */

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
    state.selectedQuestions =
        state.selectedQuestions.filter(item => item !== question);

    state.customQuestions =
        state.customQuestions.filter(item => item !== question);

    renderSelectedQuestions();
    renderFeaturedQuestions();
    renderQuestionCategories();
    renderCustomQuestions();
}

function renderQuestionOption(question) {
    const checked = isQuestionSelected(question) ? "checked" : "";

    return `
        <label class="question-option">
            <input type="checkbox"
                data-question="${escapeHTML(question)}" ${checked}>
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

    $("question-categories").innerHTML =
        (state.bank.categories || []).map(category => `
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

    $("selected-questions").innerHTML =
        state.selectedQuestions.map((question, index) => `
            <div class="selected-item">
                <span>${index + 1}. ${escapeHTML(question)}</span>
                <button class="remove-question"
                    data-remove-question="${escapeHTML(question)}"
                    type="button">✕</button>
            </div>
        `).join("");
}

function renderCustomQuestions() {
    if (!$("custom-question-list")) return;

    $("custom-question-list").innerHTML =
        state.customQuestions.map(question => `
            <div class="custom-item">✍️ ${escapeHTML(question)}</div>
        `).join("");
}

$("featured-questions")?.addEventListener("change", event => {
    const input = event.target.closest("[data-question]");
    if (!input) return;

    input.checked
        ? addQuestion(input.dataset.question)
        : removeQuestion(input.dataset.question);
});

$("question-categories")?.addEventListener("change", event => {
    const input = event.target.closest("[data-question]");
    if (!input) return;

    input.checked
        ? addQuestion(input.dataset.question)
        : removeQuestion(input.dataset.question);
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

/* =========================================
   SAVOLLAR HAVOLASINI YARATISH
========================================= */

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

        if ($("question-share-link")) {
            $("question-share-link").value = link;
        }

        $("question-share-area")?.classList.remove("hidden");

        showStatus(
            "question-status",
            `Tayyor! ${data.question_count} ta savol uchun havola yaratildi.`
        );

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
        shareTelegram(
            $("question-share-link")?.value,
            "Senga bir nechta savollarim bor. Javob berib yubor! 💌"
        );
    } catch (error) {
        showStatus("question-status", error.message, true);
    }
});

/* =========================================
   OMMAVIY SAVOLLAR VA JAVOBLAR
========================================= */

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

        $("public-questions-list").innerHTML =
            state.publicQuestions.map((question, index) => `
                <div class="question-input-card">
                    <label for="public-answer-${question.id}">
                        ${index + 1}. ${escapeHTML(question.text)}
                    </label>
                    <textarea id="public-answer-${question.id}"
                        data-answer-id="${question.id}"
                        maxlength="5000"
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
                body: JSON.stringify({
                    responder_name: name,
                    answers
                })
            }
        );

        showStatus(
            "answer-status",
            "🎉 Javoblaringiz muvaffaqiyatli yuborildi! Rahmat."
        );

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

/* =========================================
   FOYDALANUVCHINING SAVOL TO‘PLAMLARI
========================================= */

async function loadMyQuestionSets() {
    const container = $("my-question-sets");
    if (!container) return;

    if (!tg?.initData) {
        container.textContent =
            "To‘plamlaringizni ko‘rish uchun Telegram orqali kiring.";
        return;
    }

    try {
        const data = await apiRequest("/api/questions/my", {
            headers: { Authorization: `tma ${tg.initData}` }
        });

        state.questionSets = data.sets || [];

        if (!state.questionSets.length) {
            container.innerHTML =
                "<p>Hali savollar to‘plami yaratmagansiz.</p>";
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
            {
                headers: { Authorization: `tma ${tg.initData}` }
            }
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

/* =========================================
   SOVG‘A DIZAYNINI TANLASH
========================================= */

function updateGiftPreview() {
    const preview = $("preview-box");
    if (!preview) return;

    const design = GIFT_DESIGNS[state.selectedGiftDesign];
    if (!design) return;

    preview.className =
        `preview-box gift-box-3d box-${design.box}`;

    const ribbon = preview.querySelector(".gift-box-ribbon");
    const bow = preview.querySelector(".gift-box-bow");

    if (ribbon) ribbon.className =
        `gift-box-ribbon ribbon-${design.ribbon}`;

    if (bow) bow.className =
        `gift-box-bow ribbon-${design.ribbon}`;

    if ($("preview-sticker")) {
        $("preview-sticker").textContent = design.sticker;
    }

    if ($("preview-title")) {
        $("preview-title").textContent =
            $("gift-title")?.value.trim() || design.name;
    }

    document.querySelectorAll(".gift-design-option").forEach(button => {
        const selected =
            button.dataset.design === state.selectedGiftDesign;

        button.classList.toggle("selected", selected);
        button.classList.toggle("active", selected);
        button.setAttribute("aria-pressed", String(selected));
    });
}

function setupGiftDesigns() {
    const container = $("gift-design-options");
    if (!container) return;

    container.addEventListener("click", event => {
        const button = event.target.closest("[data-design]");
        if (!button) return;

        if (!GIFT_DESIGNS[button.dataset.design]) return;

        state.selectedGiftDesign = button.dataset.design;

        updateGiftPreview();
        tg?.HapticFeedback?.selectionChanged();
    });

    updateGiftPreview();
}

$("gift-title")?.addEventListener("input", updateGiftPreview);

/* =========================================
   SOVG‘A YARATISH
========================================= */

async function createGift() {
    const sender = $("gift-sender")?.value.trim();
    const recipient = $("gift-recipient")?.value.trim();
    const title = $("gift-title")?.value.trim();
    const message = $("gift-message")?.value.trim();

    if (!sender || !title || !message) {
        showStatus(
            "gift-status",
            "Ismingiz, sovg‘a nomi va tilakni kiriting.",
            true
        );
        return;
    }

    if (!tg?.initData) {
        showStatus(
            "gift-status",
            "Sovg‘a yaratish uchun ilovani Telegram ichidan oching.",
            true
        );
        return;
    }

    const button = $("create-gift-button");
    if (!button) return;

    const design = GIFT_DESIGNS[state.selectedGiftDesign];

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
                box_color: design.box,
                ribbon_color: design.ribbon,
                sticker: design.sticker
            })
        });

        const link = data.share_url ||
            botStartLink(`gift_${data.id}`);

        if ($("gift-share-link")) {
            $("gift-share-link").value = link;
        }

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
        shareTelegram(
            $("gift-share-link")?.value,
            "Senga Yangi yil sovg‘am bor! 🎁"
        );
    } catch (error) {
        showStatus("gift-status", error.message, true);
    }
});

/* =========================================
   SOVG‘ANI OCHISH
========================================= */

async function openGift(id) {
    showPage("home");
    $("gift-view")?.classList.remove("hidden");

    if ($("gift-view-content")) {
        $("gift-view-content").textContent = "Sovg‘a yuklanmoqda...";
    }

    try {
        const data = await apiRequest(
            `/api/gifts/${encodeURIComponent(id)}`
        );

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

/* =========================================
   MAKTUB DIZAYNLARINI CHIQARISH
========================================= */

function setupLetterDesigns() {
    const papers = $("letter-paper-designs");
    const fonts = $("letter-font-designs");

    if (!papers || !fonts) return;

    papers.innerHTML = LETTER_PAPERS.map(paper => `
        <button type="button"
            class="letter-paper-card"
            data-paper="${paper.id}"
            aria-pressed="false">

            <div class="paper-mini ${paper.className}">
                <span>${paper.emoji}</span>
                <small>Sehrli tilaklar</small>
            </div>

            <strong>${paper.name}</strong>
            <small>${paper.description}</small>
        </button>
    `).join("");

    fonts.innerHTML = LETTER_FONTS.map(font => `
        <button type="button"
            class="letter-font-card ${font.className}"
            data-font="${font.id}"
            style="font-family:${font.family}"
            aria-pressed="false">

            <strong>${font.name}</strong>
            <span>${font.sample}</span>
        </button>
    `).join("");

    papers.addEventListener("click", event => {
        const button = event.target.closest("[data-paper]");
        if (!button) return;

        state.selectedLetterPaper = button.dataset.paper;
        updateLetterDesign();

        tg?.HapticFeedback?.selectionChanged();
    });

    fonts.addEventListener("click", event => {
        const button = event.target.closest("[data-font]");
        if (!button) return;

        state.selectedLetterFont = button.dataset.font;
        updateLetterDesign();

        tg?.HapticFeedback?.selectionChanged();
    });

    updateLetterDesign();
}

function updateLetterDesign() {
    const paper = LETTER_PAPERS.find(
        item => item.id === state.selectedLetterPaper
    );

    const font = LETTER_FONTS.find(
        item => item.id === state.selectedLetterFont
    );

    if (!paper || !font) return;

    document.querySelectorAll("[data-paper]").forEach(button => {
        const selected = button.dataset.paper === paper.id;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });

    document.querySelectorAll("[data-font]").forEach(button => {
        const selected = button.dataset.font === font.id;
        button.classList.toggle("selected", selected);
        button.setAttribute("aria-pressed", String(selected));
    });

    const preview = $("letter-preview-paper");

    if (preview) {
        preview.className =
            `letter-paper ${paper.className} ${font.className}`;
        preview.style.fontFamily = font.family;
    }

    updateLetterPreview();
}

/* =========================================
   MAKTUB JONLI KO‘RINISHI
========================================= */

function updateLetterPreview() {
    if (!$("letter-preview-title")) return;

    $("letter-preview-title").textContent =
        $("letter-title")?.value.trim() || "Yurakdan chiqqan tilaklar";

    $("letter-preview-message").textContent =
        $("letter-message")?.value.trim() ||
        "Xatingiz matni shu yerda ko‘rinadi...";

    $("letter-preview-sender").textContent =
        "Mehr bilan, " +
        ($("letter-sender")?.value.trim() || "Siz") +
        " ❤️";

    const imageContainer = $("letter-preview-image");
    if (!imageContainer) return;

    imageContainer.replaceChildren();

    if (state.letterFile) {
        if (state.letterObjectUrl) {
            URL.revokeObjectURL(state.letterObjectUrl);
        }

        state.letterObjectUrl =
            URL.createObjectURL(state.letterFile);

        const image = document.createElement("img");
        image.alt = "Maktubga biriktirilgan rasm";
        image.src = state.letterObjectUrl;

        imageContainer.appendChild(image);
    }
}

[
    "letter-title",
    "letter-message",
    "letter-sender"
].forEach(id => {
    $(id)?.addEventListener("input", updateLetterPreview);
});

/* =========================================
   MAKTUBGA RASM BIRIKTIRISH
========================================= */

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

        if (state.mediaObjectUrl) {
            URL.revokeObjectURL(state.mediaObjectUrl);
        }

        state.mediaObjectUrl = URL.createObjectURL(file);

        const image = document.createElement("img");
        image.src = state.mediaObjectUrl;
        image.alt = "Tanlangan rasm yoki GIF";

        preview.appendChild(image);
    }

    updateLetterPreview();
    showStatus("letter-status", "Rasm yoki GIF biriktirildi.");
});

$("remove-letter-media")?.addEventListener("click", () => {
    state.letterFile = null;

    if ($("letter-media")) {
        $("letter-media").value = "";
    }

    if (state.mediaObjectUrl) {
        URL.revokeObjectURL(state.mediaObjectUrl);
        state.mediaObjectUrl = null;
    }

    if (state.letterObjectUrl) {
        URL.revokeObjectURL(state.letterObjectUrl);
        state.letterObjectUrl = null;
    }

    if ($("letter-media-preview")) {
        $("letter-media-preview").innerHTML =
            '<p class="small-muted">Hozircha rasm tanlanmagan.</p>';
    }

    updateLetterPreview();
    showStatus("letter-status", "Biriktirma olib tashlandi.");
});

/* =========================================
   MAKTUB YARATISH
========================================= */

async function createLetter() {
    const sender = $("letter-sender")?.value.trim();
    const recipient = $("letter-recipient")?.value.trim();
    const title = $("letter-title")?.value.trim();
    const message = $("letter-message")?.value.trim();

    if (!sender || !title || !message) {
        showStatus(
            "letter-status",
            "Ismingiz, sarlavha va maktub matnini kiriting.",
            true
        );
        return;
    }

    if (!tg?.initData) {
        showStatus(
            "letter-status",
            "Maktub yaratish uchun Telegram ichidan oching.",
            true
        );
        return;
    }

    const button = $("create-letter-button");
    if (!button) return;

    button.disabled = true;
    showStatus("letter-status", "Maktubingiz tayyorlanmoqda...");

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
            (data.share_token
                ? botStartLink(`letter_${data.share_token}`)
                : "");

        if (!link) {
            throw new Error("Xat yaratildi, lekin havola qaytmadi.");
        }

        if ($("letter-share-link")) {
            $("letter-share-link").value = link;
        }

        $("letter-share-area")?.classList.remove("hidden");

        showStatus("letter-status", "🎉 Maktubingiz yaratildi!");
        tg?.HapticFeedback?.notificationOccurred("success");
    } catch (error) {
        showStatus("letter-status", error.message, true);
        tg?.HapticFeedback?.notificationOccurred("error");
    } finally {
        button.disabled = false;
    }
}

$("create-letter-button")?.addEventListener("click", createLetter);

$("copy-letter-link")?.addEventListener("click", async () => {
    try {
        await copyText($("letter-share-link")?.value);
        showStatus("letter-status", "Maktub havolasi nusxalandi!");
    } catch (error) {
        showStatus("letter-status", error.message, true);
    }
});

$("share-letter-link")?.addEventListener("click", () => {
    try {
        shareTelegram(
            $("letter-share-link")?.value,
            "Senga maxsus Yangi yil maktubi yubordim! ✉️"
        );
    } catch (error) {
        showStatus("letter-status", error.message, true);
    }
});

/* =========================================
   YANGI: MAKTUB HAVOLASINI OCHISH
========================================= */

function createLetterElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) element.className = className;
    if (text !== undefined && text !== null) {
        element.textContent = text;
    }

    return element;
}

function showLetterViewer() {
    showPage("letters");

    $("letter-viewer")?.classList.remove("hidden");
    $("letter-creator-area")?.classList.add("hidden");

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function closeLetterViewer() {
    $("letter-viewer")?.classList.add("hidden");
    $("letter-creator-area")?.classList.remove("hidden");

    showPage("home");
}

$("letter-view-back")?.addEventListener("click", closeLetterViewer);

async function openLetter(token) {
    showLetterViewer();

    const status = $("letter-view-status");
    const content = $("letter-view-content");

    if (!status || !content) return;

    status.textContent = "✉️ Maktub yuklanmoqda...";
    content.replaceChildren();

    try {
        const data = await apiRequest(
            `/api/letters/${encodeURIComponent(token)}`
        );

        const letter = data.letter || data;

        if (!letter || !letter.message) {
            throw new Error("Maktub ma’lumotlari topilmadi.");
        }

        const paperClasses = {
            winter: "paper-winter",
            fairytale: "paper-fairytale",
            snowqueen: "paper-snowqueen",
            enchanted: "paper-enchanted",
            starlight: "paper-starlight",
            golden: "paper-golden"
        };

        const fontOptions = {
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

        const paperClass =
            paperClasses[letter.paper] || "paper-fairytale";

        const font =
            fontOptions[letter.font] || fontOptions.handwriting;

        const paper = createLetterElement(
            "div",
            `letter-paper ${paperClass} ${font.className}`
        );

        paper.style.fontFamily = font.family;

        const decoration = createLetterElement(
            "div",
            "letter-paper-decoration",
            "✦ ❄ ✦"
        );

        const title = createLetterElement(
            "h3",
            "",
            letter.title || "Sehrli maktub"
        );

        const recipient = createLetterElement(
            "p",
            "letter-recipient",
            letter.recipient_name
                ? `Kimga: ${letter.recipient_name}`
                : ""
        );

        const imageContainer = createLetterElement(
            "div",
            "letter-view-image"
        );

        if (letter.media_url) {
            const image = document.createElement("img");

            image.src = letter.media_url;
            image.alt = "Maktubga biriktirilgan rasm";
            image.loading = "lazy";
            image.style.maxWidth = "100%";
            image.style.height = "auto";
            image.style.borderRadius = "12px";

            imageContainer.appendChild(image);
        }

        const message = createLetterElement(
            "p",
            "letter-message",
            letter.message
        );

        message.style.whiteSpace = "pre-wrap";
        message.style.overflowWrap = "anywhere";

        const sender = createLetterElement(
            "p",
            "letter-sender",
            letter.sender_name
                ? `Mehr bilan, ${letter.sender_name} ❤️`
                : ""
        );

        const footer = createLetterElement(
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

/* =========================================
   TAKLIF HAVOLASI
========================================= */

function initializeInvite() {
    if ($("invite-link")) {
        $("invite-link").value = BOT_URL;
    }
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

/* =========================================
   QOR ANIMATSIYASI
========================================= */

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

/* =========================================
   TELEGRAM ORQAGA QAYTISH
========================================= */

if (tg?.BackButton) {
    tg.BackButton.onClick(() => {
        if (!$("letter-viewer")?.classList.contains("hidden")) {
            closeLetterViewer();
            tg.BackButton.hide();
            return;
        }

        $("gift-view")?.classList.add("hidden");
        showPage("home");
        tg.BackButton.hide();
    });
}

/* =========================================
   ILOVANI ISHGA TUSHIRISH
========================================= */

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
        await openLetter(letterToken);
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

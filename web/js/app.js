
"use strict";

/* QORBOBO 2027 — Mini App */

const tg = window.Telegram?.WebApp;
const $ = id => document.getElementById(id);

const state = {
    currentPage: "home",
    bank: null,
    selectedQuestions: [],
    customQuestions: [],
    publicToken: null,
    publicQuestions: [],
    questionSets: []
};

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

if (name === "answers") {
    loadMyQuestionSets();
}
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
    if (!url) {
        throw new Error("Avval havola yarating.");
    }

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

    $("user-name").textContent = name;
    $("profile-name").textContent = name;

    if ($("gift-sender")) {
        $("gift-sender").value = name;
    }

    $("telegram-username").textContent = user.username
        ? "@" + user.username
        : "Username mavjud emas";
}

async function loadProfile() {
    if (!tg?.initData) {
        $("user-code").textContent = "Telegram orqali oching";
        return;
    }

    try {
        const data = await apiRequest("/api/users/me", {
            headers: {
                Authorization: `tma ${tg.initData}`
            }
        });

        if (data.user_code) {
            $("user-code").textContent = data.user_code;
        }

        if (data.first_name) {
            $("user-name").textContent = data.first_name;
            $("profile-name").textContent = data.first_name;

            if ($("gift-sender") && !$("gift-sender").value) {
                $("gift-sender").value = data.first_name;
            }
        }

        if (data.username) {
            $("telegram-username").textContent = "@" + data.username;
        }
    } catch (error) {
        console.warn("Profil yuklanmadi:", error.message);
        $("user-code").textContent = "Profil yuklanmadi";
    }
}

/* SAVOLLAR BANKI */

async function loadQuestionBank() {
    try {
        state.bank = await apiRequest("/api/questions/bank");
        renderFeaturedQuestions();
        renderQuestionCategories();
    } catch (error) {
        $("featured-questions").textContent =
            "Savollarni yuklab bo‘lmadi: " + error.message;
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
    state.selectedQuestions = state.selectedQuestions.filter(
        item => item !== question
    );

    state.customQuestions = state.customQuestions.filter(
        item => item !== question
    );

    renderSelectedQuestions();
    renderFeaturedQuestions();
    renderQuestionCategories();
    renderCustomQuestions();
}

function renderQuestionOption(question) {
    const checked = isQuestionSelected(question) ? "checked" : "";

    return `
        <label class="question-option">
            <input
                type="checkbox"
                data-question="${escapeHTML(question)}"
                ${checked}
            >
            <span>${escapeHTML(question)}</span>
        </label>
    `;
}

function renderFeaturedQuestions() {
    if (!state.bank) return;

    const featured = state.bank.featured || [];

    $("featured-questions").innerHTML = featured
        .map(renderQuestionOption)
        .join("");
}

function renderQuestionCategories() {
    if (!state.bank) return;

    const container = $("question-categories");

    container.innerHTML = (state.bank.categories || [])
        .map(category => `
            <div>
                <h3 class="category-title">
                    ${escapeHTML(category.title)}
                </h3>
                <div class="question-list">
                    ${(category.questions || [])
                        .map(renderQuestionOption)
                        .join("")}
                </div>
            </div>
        `)
        .join("");
}

function renderSelectedQuestions() {
    const container = $("selected-questions");

    $("selected-count").textContent =
        `Tanlangan savollar: ${state.selectedQuestions.length} ta`;

    if (!state.selectedQuestions.length) {
        container.innerHTML =
            '<p class="small-muted">Hozircha savol tanlanmagan.</p>';
        return;
    }

    container.innerHTML = state.selectedQuestions
        .map((question, index) => `
            <div class="selected-item">
                <span>${index + 1}. ${escapeHTML(question)}</span>
                <button
                    class="remove-question"
                    data-remove-question="${escapeHTML(question)}"
                    type="button"
                >✕</button>
            </div>
        `)
        .join("");
}

function renderCustomQuestions() {
    const container = $("custom-question-list");

    if (!state.customQuestions.length) {
        container.innerHTML = "";
        return;
    }

    container.innerHTML = state.customQuestions
        .map(question => `
            <div class="custom-item">
                ✍️ ${escapeHTML(question)}
            </div>
        `)
        .join("");
}

$("featured-questions")?.addEventListener("change", event => {
    const input = event.target.closest("[data-question]");
    if (!input) return;

    const question = input.dataset.question;

    if (input.checked) {
        addQuestion(question);
    } else {
        removeQuestion(question);
    }
});

$("question-categories")?.addEventListener("change", event => {
    const input = event.target.closest("[data-question]");
    if (!input) return;

    const question = input.dataset.question;

    if (input.checked) {
        addQuestion(question);
    } else {
        removeQuestion(question);
    }
});

$("selected-questions")?.addEventListener("click", event => {
    const button = event.target.closest("[data-remove-question]");
    if (!button) return;

    removeQuestion(button.dataset.removeQuestion);
});

$("show-more-questions")?.addEventListener("click", () => {
    const area = $("all-questions");
    const hidden = area.classList.toggle("hidden");

    $("show-more-questions").textContent = hidden
        ? "Yana savollar"
        : "Savollarni yashirish";
});

$("add-custom-question")?.addEventListener("click", () => {
    const input = $("custom-question-input");
    const value = input.value.trim();

    if (!value) {
        showStatus("question-status", "Avval savolingizni yozing.", true);
        return;
    }

    if (value.length > 1000) {
        showStatus("question-status", "Savol juda uzun.", true);
        return;
    }

    addQuestion(value, true);
    input.value = "";
});

/* TANLANGAN SAVOLLAR UCHUN HAVOLA */

async function saveQuestionSet() {
    const button = $("save-question-set");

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

        const link = `${location.origin}/?questions=${encodeURIComponent(data.share_token)}`;

        $("question-share-link").value = link;
        $("question-share-area").classList.remove("hidden");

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
        await copyText($("question-share-link").value);
        showStatus("question-status", "Havola nusxalandi!");
    } catch (error) {
        showStatus("question-status", error.message, true);
    }
});

$("share-question-link")?.addEventListener("click", () => {
    try {
        shareTelegram(
            $("question-share-link").value,
            "Senga bir nechta savollarim bor. Javob berib yubor! 💌"
        );
    } catch (error) {
        showStatus("question-status", error.message, true);
    }
});

/* DO‘STLAR UCHUN SAVOLLAR HAVOLASI */

async function loadPublicQuestions(token) {
    state.publicToken = token;
    showPage("answer-form-page");

    $("public-questions-list").textContent = "Savollar yuklanmoqda...";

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
                    <textarea
                        id="public-answer-${question.id}"
                        data-answer-id="${question.id}"
                        maxlength="5000"
                        placeholder="Javobingizni yozing..."
                    ></textarea>
                </div>
            `).join("");

    } catch (error) {
        $("public-questions-list").textContent = error.message;
    }
}

async function submitAnswers() {
    const name = $("responder-name").value.trim();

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
        const text = field.value.trim();

        if (text) {
            answers.push({
                question_id: Number(field.dataset.answerId),
                answer_text: text
            });
        }
    });

    if (!answers.length) {
        showStatus("answer-status", "Kamida bitta savolga javob yozing.", true);
        return;
    }

    const button = $("submit-answers");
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

        $("submit-answers").classList.add("hidden");
        document.querySelectorAll("[data-answer-id]").forEach(field => {
            field.disabled = true;
        });

        $("responder-name").disabled = true;
        tg?.HapticFeedback?.notificationOccurred("success");

    } catch (error) {
        showStatus("answer-status", error.message, true);
    } finally {
        button.disabled = false;
    }
}

$("submit-answers")?.addEventListener("click", submitAnswers);

/* FOYDALANUVCHINING SAVOL TO‘PLAMLARI */

async function loadMyQuestionSets() {
    const container = $("my-question-sets");

    if (!tg?.initData) {
        container.textContent = "To‘plamlaringizni ko‘rish uchun Telegram orqali kiring.";
        return;
    }

    try {
        const data = await apiRequest("/api/questions/my", {
            headers: {
                Authorization: `tma ${tg.initData}`
            }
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
                ${
                    set.share_token
                        ? `<button data-view-answers="${escapeHTML(set.share_token)}">Javoblarni ko‘rish</button>`
                        : "<span>Eski to‘plam</span>"
                }
            </div>
        `).join("");

    } catch (error) {
        container.textContent = error.message;
    }
}

async function loadReceivedAnswers(token) {
    const container = $("received-answers");

    container.classList.remove("hidden");
    container.textContent = "Javoblar yuklanmoqda...";

    try {
        const data = await apiRequest(
            `/api/questions/my/${encodeURIComponent(token)}/answers`,
            {
                headers: {
                    Authorization: `tma ${tg.initData}`
                }
            }
        );

        const questions = data.questions || [];

        container.innerHTML = `
            <h3>📬 Kelgan javoblar</h3>
            ${questions.map(question => `
                <div class="answer-card">
                    <strong>${escapeHTML(question.question)}</strong>
                    ${
                        question.answers.length
                            ? question.answers.map(answer => `
                                <div class="answer-card">
                                    <strong>👤 ${escapeHTML(answer.name)}</strong>
                                    <p>${escapeHTML(answer.text)}</p>
                                </div>
                            `).join("")
                            : "<p>Hozircha javob yo‘q.</p>"
                    }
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
    if (!button) return;

    loadReceivedAnswers(button.dataset.viewAnswers);
});

$("answers")?.addEventListener("click", () => {
    loadMyQuestionSets();
});

/* SOVG‘A DIZAYNI */

const colorMap = {
    red: "#b92736",
    blue: "#2366ad",
    green: "#21834d",
    gold: "#b58a24",
    purple: "#7545a3",
    white: "#e7e7e7"
};

function updateGiftPreview() {
    if (!$("box-color")) return;

    const color = $("box-color").value;
    const ribbon = $("ribbon-color").value;
    const sticker = $("gift-sticker").value;
    const title = $("gift-title").value.trim();

    $("preview-box").style.background = colorMap[color] || colorMap.red;
    $("preview-sticker").textContent = sticker;
    $("preview-title").textContent = title || "Yangi yil mo‘jizasi";

    document.querySelector(".preview-ribbon").style.background =
        colorMap[ribbon] || colorMap.gold;
}

["box-color", "ribbon-color", "gift-sticker", "gift-title"]
    .forEach(id => $(id)?.addEventListener("input", updateGiftPreview));

/* SOVG‘A YARATISH */

async function createGift() {
    const sender = $("gift-sender").value.trim();
    const recipient = $("gift-recipient").value.trim();
    const title = $("gift-title").value.trim();
    const message = $("gift-message").value.trim();
    const button = $("create-gift-button");

    if (!sender || !title || !message) {
        showStatus(
            "gift-status",
            "Ismingiz, sovg‘a nomi va xabarni kiriting.",
            true
        );
        return;
    }

    button.disabled = true;
    showStatus("gift-status", "Sovg‘a tayyorlanmoqda...");

    try {
        const data = await apiRequest("/api/gifts/", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                sender_name: sender,
                recipient_name: recipient || null,
                title,
                message,
                box_color: $("box-color").value,
                ribbon_color: $("ribbon-color").value,
                sticker: $("gift-sticker").value
            })
        });

        const link = `${location.origin}/?gift=${data.id}`;

        $("gift-share-link").value = link;
        $("gift-share-area").classList.remove("hidden");

        showStatus("gift-status", "🎉 Sovg‘angiz yaratildi!");
        tg?.HapticFeedback?.notificationOccurred("success");

    } catch (error) {
        showStatus("gift-status", error.message, true);
    } finally {
        button.disabled = false;
    }
}

$("create-gift-button")?.addEventListener("click", createGift);

$("copy-gift-link")?.addEventListener("click", async () => {
    try {
        await copyText($("gift-share-link").value);
        showStatus("gift-status", "Havola nusxalandi!");
    } catch (error) {
        showStatus("gift-status", error.message, true);
    }
});

$("share-gift-link")?.addEventListener("click", () => {
    try {
        shareTelegram(
            $("gift-share-link").value,
            "Senga Yangi yil sovg‘am bor! 🎁"
        );
    } catch (error) {
        showStatus("gift-status", error.message, true);
    }
});

/* SOVG‘ANI OCHISH */

async function openGift(id) {
    showPage("home");
    $("gift-view").classList.remove("hidden");
    $("gift-view-content").textContent = "Sovg‘a yuklanmoqda...";

    try {
        const data = await apiRequest(
            `/api/gifts/${encodeURIComponent(id)}`
        );

        const content = $("gift-view-content");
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
        $("gift-view-content").textContent = error.message;
    }
}

$("close-gift-button")?.addEventListener("click", () => {
    $("gift-view").classList.add("hidden");
    showPage("home");
});

/* TAKLIF HAVOLASI */

function initializeInvite() {
    const link = `${location.origin}/`;
    $("invite-link").value = link;
}

$("copy-invite-button")?.addEventListener("click", async () => {
    try {
        await copyText($("invite-link").value);
        showStatus("invite-status", "Taklif havolasi nusxalandi!");
    } catch (error) {
        showStatus("invite-status", error.message, true);
    }
});

$("share-invite-button")?.addEventListener("click", () => {
    try {
        shareTelegram(
            $("invite-link").value,
            "QORBOBO 2027 ga qo‘shil! 🎄"
        );
    } catch (error) {
        showStatus("invite-status", error.message, true);
    }
});

/* ILOVANI ISHGA TUSHIRISH */

async function initializeApp() {
    initializeUser();
    initializeInvite();
    updateGiftPreview();

    await loadProfile();
    await loadQuestionBank();

    const params = new URLSearchParams(location.search);
    const giftId = params.get("gift");
    const questionToken = params.get("questions");

    if (questionToken) {
        await loadPublicQuestions(questionToken);
    } else if (giftId && /^\d+$/.test(giftId)) {
        await openGift(giftId);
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

/* TELEGRAM ORQAGA QAYTISH TUGMASI */

if (tg?.BackButton) {
    tg.BackButton.onClick(() => {
        if (!$("gift-view").classList.contains("hidden")) {
            $("gift-view").classList.add("hidden");
        }

        showPage("home");
        tg.BackButton.hide();
    });
}

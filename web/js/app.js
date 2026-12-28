"use strict";

/* QORBOBO 2027 — yagona boshqaruv */

const tg = window.Telegram?.WebApp;
const $ = id => document.getElementById(id);

if (tg) {
    tg.ready();
    tg.expand();

    try {
        tg.setHeaderColor("#081629");
        tg.setBackgroundColor("#081629");
    } catch (e) {}
}

const state = {
    currentPage: "home",
    giftId: null
};

function telegramUser() {
    return tg?.initDataUnsafe?.user || null;
}

function showStatus(id, message, error = false) {
    const el = $(id);
    if (!el) return;
    el.textContent = message;
    el.classList.toggle("error", error);
}

function showPage(name) {
    const page = $(name);
    if (!page || !page.classList.contains("page")) return;

    document.querySelectorAll(".page").forEach(p =>
        p.classList.toggle("active", p.id === name)
    );

    document.querySelectorAll(".nav-item").forEach(button =>
        button.classList.toggle("active", button.dataset.page === name)
    );

    $("gift-view")?.classList.add("hidden");

    state.currentPage = name;
    window.scrollTo({ top: 0, behavior: "smooth" });

    tg?.HapticFeedback?.selectionChanged();
}

function initializeUser() {
    const user = telegramUser();

    if (!user) return;

    const name = [user.first_name, user.last_name]
        .filter(Boolean).join(" ") || "Mehmon";

    $("user-name").textContent = name;
    $("profile-name").textContent = name;
    $("gift-sender").value = name;

    $("telegram-username").textContent = user.username
        ? "@" + user.username
        : "Username mavjud emas";
}

/* Profil ma'lumotlari — mavjud API */

async function loadProfile() {
    if (!tg?.initData) return;

    try {
        const response = await fetch("/api/users/me", {
            headers: {
                Authorization: `tma ${tg.initData}`
            }
        });

        if (!response.ok) return;

        const data = await response.json();

        if (data.user_code) {
            $("user-code").textContent = data.user_code;
        }

        if (data.first_name) {
            $("user-name").textContent = data.first_name;
            $("profile-name").textContent = data.first_name;
            $("gift-sender").value = data.first_name;
        }

        if (data.username) {
            $("telegram-username").textContent = "@" + data.username;
        }
    } catch (error) {
        console.error("Profil xatosi:", error);
    }
}

/* Barcha navigatsiya tugmalari */

document.addEventListener("click", event => {
    const nav = event.target.closest("[data-page]");
    const open = event.target.closest("[data-open-page]");

    if (nav) showPage(nav.dataset.page);
    if (open) showPage(open.dataset.openPage);
});

/* Sovg'a dizayni preview */

const colorMap = {
    red: "#b92736",
    blue: "#2366ad",
    green: "#21834d",
    gold: "#b58a24",
    purple: "#7545a3",
    white: "#e7e7e7"
};

function updateGiftPreview() {
    const color = $("box-color").value;
    const sticker = $("gift-sticker").value;
    const title = $("gift-title").value.trim();

    $("preview-box").style.background = colorMap[color] || colorMap.red;
    $("preview-sticker").textContent = sticker;
    $("preview-title").textContent = title || "Yangi yil mo‘jizasi";
}

["box-color", "ribbon-color", "gift-sticker", "gift-title"]
    .forEach(id => $(id)?.addEventListener("input", updateGiftPreview));

/* Sovg'a yaratish */

async function createGift() {
    const sender = $("gift-sender").value.trim();
    const recipient = $("gift-recipient").value.trim();
    const title = $("gift-title").value.trim();
    const message = $("gift-message").value.trim();
    const button = $("create-gift-button");

    if (!sender || !title || !message) {
        showStatus("gift-status", "Ism, sovg‘a nomi va xabarni kiriting.", true);
        return;
    }

    if (sender.length > 100 || title.length > 100 || message.length > 5000) {
        showStatus("gift-status", "Kiritilgan matn uzunligini tekshiring.", true);
        return;
    }

    button.disabled = true;
    showStatus("gift-status", "Sovg‘a tayyorlanmoqda...");

    try {
        const response = await fetch("/api/gifts/", {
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

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Sovg‘ani yaratib bo‘lmadi.");
        }

        const link = `${location.origin}/?gift=${data.id}`;

        $("gift-share-link").value = link;
        $("gift-share-area").classList.remove("hidden");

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

/* Havolani nusxalash */

async function copyText(text) {
    if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        return;
    }

    const input = document.createElement("textarea");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    const success = document.execCommand("copy");
    input.remove();

    if (!success) throw new Error("Nusxalash bajarilmadi.");
}

$("copy-gift-link")?.addEventListener("click", async () => {
    try {
        await copyText($("gift-share-link").value);
        showStatus("gift-status", "Havola nusxalandi!");
    } catch (e) {
        showStatus("gift-status", e.message, true);
    }
});

$("copy-invite-button")?.addEventListener("click", async () => {
    try {
        await copyText($("invite-link").value);
        showStatus("invite-status", "Taklif havolasi nusxalandi!");
    } catch (e) {
        showStatus("invite-status", e.message, true);
    }
});

/* Telegram orqali ulashish */

function shareTelegram(url, text) {
    const shareUrl =
        "https://t.me/share/url?url=" +
        encodeURIComponent(url) +
        "&text=" + encodeURIComponent(text);

    if (tg?.openTelegramLink) {
        tg.openTelegramLink(shareUrl);
    } else {
        window.open(shareUrl, "_blank");
    }
}

$("share-gift-link")?.addEventListener("click", () => {
    shareTelegram($("gift-share-link").value, "Senga Yangi yil sovg‘am bor! 🎁");
});

$("share-invite-button")?.addEventListener("click", () => {
    shareTelegram(
        $("invite-link").value,
        "QORBOBO 2027 ga qo‘shil! 🎄"
    );
});

/* Sovg'ani ko'rish */

async function openGift(id) {
    showPage("home");
    $("gift-view").classList.remove("hidden");
    $("gift-view-content").textContent = "Sovg‘a yuklanmoqda...";

    try {
        const response = await fetch(`/api/gifts/${encodeURIComponent(id)}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || "Sovg‘a topilmadi.");
        }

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

/* Ilovani ishga tushirish */

async function initializeApp() {
    initializeUser();
    updateGiftPreview();
    await loadProfile();

    const params = new URLSearchParams(location.search);
    const giftId = params.get("gift");

    if (giftId && /^\d+$/.test(giftId)) {
        await openGift(giftId);
    } else {
        showPage("home");
    }

    console.log("QORBOBO 2027 tayyor.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
} else {
    initializeApp();
}

if (tg?.BackButton) {
    tg.BackButton.onClick(() => {
        if (!$("gift-view").classList.contains("hidden")) {
            $("gift-view").classList.add("hidden");
        }
        showPage("home");
    });
}

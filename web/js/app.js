```javascript
/* =========================================
   QORBOBO 2027 — ASOSIY JAVASCRIPT
   ========================================= */

/* 1. Telegram Web App ulanishi */

const tg = window.Telegram?.WebApp;

if (tg) {
    tg.ready();
    tg.expand();

    try {
        tg.setHeaderColor("#081629");
        tg.setBackgroundColor("#081629");
    } catch (error) {
        console.warn("Telegram rang sozlamasi qo'llab-quvvatlanmadi.");
    }
}

/* 2. HTML elementlarini olish */

const elements = {
    userName: document.getElementById("user-name"),
    profileName: document.getElementById("profile-name"),
    username: document.getElementById("telegram-username"),
    userCode: document.getElementById("user-code"),

    recipientCode: document.getElementById("recipient-code"),
    wishMessage: document.getElementById("wish-message"),
    sendWishButton: document.getElementById("send-wish-button"),
    wishStatus: document.getElementById("wish-status"),

    createGiftButton: document.getElementById("create-gift-button"),
    giftStatus: document.getElementById("gift-status"),

    inviteLink: document.getElementById("invite-link"),
    copyInviteButton: document.getElementById("copy-invite-button"),
    inviteStatus: document.getElementById("invite-status")
};

/* 3. Telegram foydalanuvchisi */

function getTelegramUser() {
    return tg?.initDataUnsafe?.user || null;
}

function showUserInformation() {
    const user = getTelegramUser();

    if (!user) {
        if (elements.userName) elements.userName.textContent = "Aziz mehmon!";
        if (elements.profileName) elements.profileName.textContent = "Aziz mehmon!";
        if (elements.username) elements.username.textContent = "Telegram orqali ochilmagan";
        return;
    }

    const fullName = [
        user.first_name,
        user.last_name
    ].filter(Boolean).join(" ");

    if (elements.userName) {
        elements.userName.textContent = fullName || "Aziz mehmon!";
    }

    if (elements.profileName) {
        elements.profileName.textContent = fullName || "Aziz mehmon!";
    }

    if (elements.username) {
        elements.username.textContent = user.username
            ? "@" + user.username
            : "Username mavjud emas";
    }
}

/* 4. Sahifalar o'rtasida o'tish */

function showPage(pageName) {
    const pages = document.querySelectorAll(".page");
    const navItems = document.querySelectorAll(".nav-item");

    const selectedPage = document.getElementById(pageName);

    if (!selectedPage) {
        console.warn("Sahifa topilmadi:", pageName);
        return;
    }

    pages.forEach(page => page.classList.remove("active"));
    selectedPage.classList.add("active");

    navItems.forEach(item => {
        item.classList.toggle("active", item.dataset.page === pageName);
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

    if (tg?.HapticFeedback) {
        tg.HapticFeedback.selectionChanged();
    }
}

/* 5. Navigatsiya tugmalari */

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => {
        showPage(button.dataset.page);
    });
});

/* 6. Telegram orqaga qaytish tugmasi */

if (tg?.BackButton) {
    tg.BackButton.onClick(() => {
        showPage("home");
        tg.BackButton.hide();
    });
}

/* 7. Holat xabarlari */

function showStatus(element, message, type = "success") {
    if (!element) return;

    element.textContent = message;
    element.classList.toggle("error", type === "error");
}

/* 8. Profilni serverdan yuklash */

async function initializeProfile() {
    showUserInformation();

    if (!tg?.initData) {
        if (elements.userCode) {
            elements.userCode.textContent = "Telegram orqali oching";
        }
        return;
    }

    try {
        const response = await fetch("/api/users/me", {
            method: "GET",
            headers: {
                "Authorization": `tma ${tg.initData}`
            }
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Profilni yuklab bo'lmadi."
            );
        }

        if (elements.userCode) {
            elements.userCode.textContent = result.user_code;
        }

        const inviteLink =
            `https://t.me/Qorbobo2027_OfficialBot?start=${result.user_code}`;

        if (elements.inviteLink) {
            elements.inviteLink.textContent = inviteLink;
        }

        if (elements.userName && result.first_name) {
            elements.userName.textContent = result.first_name;
        }

        if (elements.profileName && result.first_name) {
            elements.profileName.textContent = result.first_name;
        }

        if (elements.username) {
            elements.username.textContent = result.username
                ? "@" + result.username
                : "Username mavjud emas";
        }

    } catch (error) {
        console.error("Profilni yuklash xatosi:", error);

        if (elements.userCode) {
            elements.userCode.textContent = "Yuklashda xatolik";
        }
    }
}

/* 9. Tilak formasini tekshirish */

function validateWish() {
    const recipientCode =
        elements.recipientCode?.value.trim() || "";

    const message =
        elements.wishMessage?.value.trim() || "";

    if (!/^[A-Za-z0-9]{8}$/.test(recipientCode)) {
        showStatus(
            elements.wishStatus,
            "Maxsus kod 8 ta harf yoki raqamdan iborat bo'lishi kerak.",
            "error"
        );
        return false;
    }

    if (!message) {
        showStatus(
            elements.wishStatus,
            "Tilak matnini kiriting.",
            "error"
        );
        return false;
    }

    if (message.length > 2000) {
        showStatus(
            elements.wishStatus,
            "Tilak 2000 belgidan oshmasligi kerak.",
            "error"
        );
        return false;
    }

    return true;
}

/* 10. Tilakni serverga yuborish */

async function sendWish() {
    if (!tg?.initData) {
        showStatus(
            elements.wishStatus,
            "Mini App'ni Telegram ichida oching.",
            "error"
        );
        return;
    }

    if (!validateWish()) return;

    const recipientCode = elements.recipientCode.value.trim().toUpperCase();
    const message = elements.wishMessage.value.trim();
    const button = elements.sendWishButton;

    if (button) button.disabled = true;

    showStatus(elements.wishStatus, "Tilak yuborilmoqda...");

    try {
        const response = await fetch("/api/wishes/send", {
            method: "POST",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `tma ${tg.initData}`
            },
            body: JSON.stringify({
                recipient_code: recipientCode,
                message: message
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(
                result.detail || "Tilakni yuborishda xatolik."
            );
        }

        showStatus(
            elements.wishStatus,
            result.message || "Tilagingiz yuborildi!"
        );

        elements.wishMessage.value = "";
        elements.recipientCode.value = "";

        if (tg?.HapticFeedback) {
            tg.HapticFeedback.notificationOccurred("success");
        }

    } catch (error) {
        console.error("Tilak yuborish xatosi:", error);

        showStatus(
            elements.wishStatus,
            error.message || "Server bilan bog'lanishda xatolik.",
            "error"
        );

        if (tg?.HapticFeedback) {
            tg.HapticFeedback.notificationOccurred("error");
        }

    } finally {
        if (button) button.disabled = false;
    }
}

/* 11. Tilak tugmasi — faqat bitta hodisa */

elements.sendWishButton?.addEventListener("click", sendWish);

/* 12. Sovg'a yaratish tugmasi */

elements.createGiftButton?.addEventListener("click", () => {
    showStatus(
        elements.giftStatus,
        "Sovg'a yaratish funksiyasi keyingi bosqichda ulanadi."
    );
});

/* 13. Taklif havolasini nusxalash */

elements.copyInviteButton?.addEventListener("click", async () => {
    const link = elements.inviteLink?.textContent.trim() || "";

    if (
        !link ||
        link === "Havola hali yaratilmagan" ||
        !link.includes("?start=")
    ) {
        showStatus(
            elements.inviteStatus,
            "Shaxsiy taklif havolasi hali yaratilmagan.",
            "error"
        );
        return;
    }

    try {
        await navigator.clipboard.writeText(link);

        showStatus(
            elements.inviteStatus,
            "Taklif havolasi nusxalandi!"
        );

        if (tg?.HapticFeedback) {
            tg.HapticFeedback.notificationOccurred("success");
        }

    } catch (error) {
        console.error("Havolani nusxalash xatosi:", error);

        showStatus(
            elements.inviteStatus,
            "Havolani nusxalab bo'lmadi.",
            "error"
        );
    }
});

/* 14. Ilovani ishga tushirish */

async function initializeApp() {
    await initializeProfile();
    showPage("home");

    console.log("QORBOBO 2027 Mini App ishga tushdi.");
}

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeApp);
} else {
    initializeApp();
}
```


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

/* 3. Foydalanuvchi ma'lumotlari */

function getTelegramUser() {
    if (!tg?.initDataUnsafe?.user) {
        return null;
    }

    return tg.initDataUnsafe.user;
}

function showUserInformation() {
    const user = getTelegramUser();

    if (!user) {
        elements.userName.textContent = "Aziz mehmon!";
        elements.profileName.textContent = "Aziz mehmon!";
        elements.username.textContent = "Telegram orqali ochilmagan";
        return;
    }

    const fullName = [
        user.first_name,
        user.last_name
    ].filter(Boolean).join(" ");

    elements.userName.textContent = fullName || "Aziz mehmon!";
    elements.profileName.textContent = fullName || "Aziz mehmon!";

    elements.username.textContent = user.username
        ? "@" + user.username
        : "Username mavjud emas";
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

    pages.forEach(page => {
        page.classList.remove("active");
    });

    selectedPage.classList.add("active");

    navItems.forEach(item => {
        item.classList.toggle(
            "active",
            item.dataset.page === pageName
        );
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

/* 7. Holat xabarlarini chiqarish */

function showStatus(element, message, type = "success") {
    if (!element) return;

    element.textContent = message;
    element.classList.toggle("error", type === "error");
}

/* 8. Maxfiy tilak formasini tekshirish */

function validateWish() {
    const recipientCode = elements.recipientCode.value.trim();
    const message = elements.wishMessage.value.trim();

    if (!recipientCode) {
        showStatus(
            elements.wishStatus,
            "Avval qabul qiluvchining maxsus kodini kiriting.",
            "error"
        );
        return false;
    }

    if (!/^[a-zA-Z0-9_-]{3,20}$/.test(recipientCode)) {
        showStatus(
            elements.wishStatus,
            "Maxsus kod formati noto'g'ri.",
            "error"
        );
        return false;
    }

    if (message.length < 3) {
        showStatus(
            elements.wishStatus,
            "Tilagingizni kamida 3 ta belgidan iborat qilib yozing.",
            "error"
        );
        return false;
    }

    if (message.length > 1000) {
        showStatus(
            elements.wishStatus,
            "Tilak 1000 belgidan oshmasligi kerak.",
            "error"
        );
        return false;
    }

    return true;
}

/* 9. Tilak yuborish tugmasi */

elements.sendWishButton?.addEventListener("click", () => {
    if (!validateWish()) return;

    /*
       DIQQAT:
       Anonim tilaklar uchun backend API hali yaratilmagan.
       Shu sababli hozircha xabar serverga yuborilmaydi.
    */

    showStatus(
        elements.wishStatus,
        "Tilak formasi tayyor. Serverga yuborish funksiyasi keyingi bosqichda ulanadi."
    );
});

/* 10. Sovg'a yaratish tugmasi */

elements.createGiftButton?.addEventListener("click", () => {
    showStatus(
        elements.giftStatus,
        "Sovg'a yaratish funksiyasi server bilan bog'lanish bosqichida."
    );
});

/* 11. Taklif havolasini tayyorlash */

function getInviteLink() {
    const botUsername = "Qorbobo2027_OfficialBot";

    /*
       Noyob kodni server bergandan keyingina
       haqiqiy taklif havolasini yaratamiz.
    */

    return `https://t.me/${botUsername}`;
}

/* 12. Taklif havolasini nusxalash */

elements.copyInviteButton?.addEventListener("click", async () => {
    const link = elements.inviteLink.textContent.trim();

    if (
        !link ||
        link === "Havola hali yaratilmagan" ||
        link === getInviteLink()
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
        showStatus(
            elements.inviteStatus,
            "Havolani nusxalab bo'lmadi.",
            "error"
        );
    }
});

/* 13. Profil ma'lumotlarini boshlang'ich ko'rsatish */
function initializeProfile() {
    showUserInformation();

    const user = getTelegramUser();

    if (user?.id) {
        /*
           Telegram ID maxfiy ma'lumot hisoblanadi.
           Uni ochiq profil kodi sifatida ko'rsatmaymiz.
           Noyob kod server tomonidan yaratiladi.
        */

        elements.userCode.textContent = "Serverdan kutilmoqda";
    }
}

/* 14. Ilovani ishga tushirish */

function initializeApp() {
    initializeProfile();
    showPage("home");

    console.log("QORBOBO 2027 Mini App ishga tushdi.");
}

document.addEventListener("DOMContentLoaded", initializeApp);

async function sendWish() {
    const tg = window.Telegram?.WebApp;
    const recipientCode = document.getElementById("recipient-code")?.value.trim();
    const message = document.getElementById("wish-message")?.value.trim();
    const status = document.getElementById("wish-status");

    if (!tg?.initData) {
        status.textContent = "Mini App'ni Telegram ichida oching.";
        return;
    }

    if (!recipientCode || !message) {
        status.textContent = "Kod va tilak matnini kiriting.";
        return;
    }

    const button = document.getElementById("send-wish-button");
    button.disabled = true;
    status.textContent = "Yuborilmoqda...";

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
            throw new Error(result.detail || "Yuborishda xatolik.");
        }

        status.textContent = result.message;
        document.getElementById("wish-message").value = "";
    } catch (error) {
        status.textContent = error.message;
    } finally {
        button.disabled = false;
    }
}

document.getElementById("send-wish-button")
    ?.addEventListener("click", sendWish);



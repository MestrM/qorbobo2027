
const tg = window.Telegram?.WebApp;

if (tg) {
    tg.ready();
    tg.expand();

    const user = tg.initDataUnsafe?.user;

    if (user) {
        document.getElementById("profileName").textContent =
            `🎅 ${user.first_name}`;
    }
}

function showSection(section) {
    document.querySelectorAll(".content-section").forEach(item => {
        item.classList.add("hidden");
    });

    document.querySelector(".hero").classList.toggle(
        "hidden", section !== "home"
    );
    document.querySelector(".countdown-card").classList.toggle(
        "hidden", section !== "home"
    );
    document.querySelector(".features").classList.toggle(
        "hidden", section !== "home"
    );

    if (section !== "home") {
        document.getElementById(section).classList.remove("hidden");
    }

    window.scrollTo({ top: 0, behavior: "smooth" });
}

function sendWish() {
    const recipient = document.getElementById("recipient").value.trim();
    const wish = document.getElementById("wishText").value.trim();

    if (!recipient || !wish) {
        alert("Iltimos, do‘stingiz kodini va tilagingizni kiriting.");
        return;
    }

    alert("Tilak shakli tayyor. Yuborish uchun server bilan ulanish hali qo‘shiladi.");
}

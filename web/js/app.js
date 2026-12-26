const tg = window.Telegram.WebApp;

document.addEventListener("DOMContentLoaded", () => {
    tg.ready();
    tg.expand();

    const loading = document.getElementById("loading");

    if (loading) {
        loading.textContent = "🎄 QORBOBO olamiga xush kelibsiz!";
    }

    console.log("QORBOBO 2027 Mini App ishga tushdi!");
});

// =====================================
// FILOTT ADMIN SPLASH CONTROL
// =====================================

// CREATOR NAME ANIMATION
document.addEventListener("DOMContentLoaded", function () {

    const creatorLetters = document.querySelectorAll(
        ".creator-letters span"
    );

    creatorLetters.forEach(function (letter) {
        letter.style.animationPlayState = "running";
    });

});

// =====================================
// SPLASH SCREEN TIMER
// =====================================

setTimeout(function () {

    const adminLoggedIn =
        localStorage.getItem("adminLoggedIn") === "true";

    const isAdmin =
        localStorage.getItem("isAdmin") === "true";

    if (adminLoggedIn && isAdmin) {

        // Already logged in
        window.location.href = "admin.html";

    } else {

        // Not logged in
        window.location.href = "admin-login.html";

    }

}, 5000);

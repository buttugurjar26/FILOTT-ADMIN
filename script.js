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

// Redirect to Admin Login Page
window.location.href = "admin-login.html";

}, 5000);

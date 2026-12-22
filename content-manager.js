// ===============================
// FILMY OTT CONTENT MANAGER
// ===============================

// ADMIN LOGIN CHECK
if (
    localStorage.getItem("adminLoggedIn") !== "true" ||
    localStorage.getItem("isAdmin") !== "true"
) {
    window.location.href = "admin-login.html";
}

console.log("Content Manager Loaded");

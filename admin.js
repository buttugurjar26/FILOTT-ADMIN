// ===============================
// FILMY OTT ADMIN PANEL
// ===============================

// ADMIN LOGIN CHECK
if (
    localStorage.getItem("adminLoggedIn") !== "true" ||
    localStorage.getItem("isAdmin") !== "true"
) {
    window.location.href = "admin-login.html";
}

console.log("FILMY OTT Admin Panel Loaded");

// ===============================
// NAVIGATION
// ===============================

function openAddMovie() {
    window.location.href = "add-movie.html";
}

function openManageMovies() {
    window.location.href = "manage-movies.html";
}

function openDashboard() {
    window.location.href = "admin-dashboard.html";
}

function goHome() {
    window.location.href = "home.html";
}

// ===============================
// ADMIN LOGOUT
// ===============================

async function adminLogout() {
    try {
        const { supabase } = await import("./supabase.js");
        const { error } = await supabase.auth.signOut({ scope: "local" });

        if (error) throw error;

        [
            "adminLoggedIn",
            "isAdmin",
            "userId",
            "userName",
            "userEmail",
            "isLoggedIn"
        ].forEach(key => localStorage.removeItem(key));

        window.location.replace("admin-login.html");
    } catch (error) {
        console.error("Admin Logout Error:", error);
        alert("Logout failed: " + error.message);
    }
}

// ===============================
// CARD CLICK SUPPORT
// ===============================

const addMovieCard = document.querySelector(".add-movie-card");
if (addMovieCard) {
    addMovieCard.addEventListener("click", openAddMovie);
}

const manageMoviesCard = document.querySelector(".manage-movies-card");
if (manageMoviesCard) {
    manageMoviesCard.addEventListener("click", openManageMovies);
}

const dashboardCard = document.querySelector(".dashboard-card");
if (dashboardCard) {
    dashboardCard.addEventListener("click", openDashboard);
}

// ===============================
// MAKE FUNCTIONS GLOBAL
// ===============================

window.openAddMovie = openAddMovie;
window.openManageMovies = openManageMovies;
window.openDashboard = openDashboard;
window.goHome = goHome;
window.adminLogout = adminLogout;

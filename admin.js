// ===============================
// FILOTT ADMIN PANEL
// ===============================

(async function verifyAdminAccess() {
    try {
        const { supabase } = await import("./supabase.js");
        const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
        if (sessionError) throw sessionError;
        const user = sessionData?.session?.user;
        if (!user || (user.email || "").toLowerCase() !== "lrgujjars26@gmail.com") {
            throw new Error("Admin session required");
        }

        const { data: adminRow, error: roleError } = await supabase.from("admin_users")
            .select("user_id").eq("user_id", user.id).maybeSingle();
        if (roleError) throw roleError;
        if (!adminRow) throw new Error("Admin role not found");
    } catch (error) {
        console.error("Admin Access Check:", error);
        localStorage.removeItem("adminLoggedIn");
        localStorage.removeItem("isAdmin");
        window.location.replace("admin-login.html");
    }
})();

console.log("FILOTT ADMIN Loaded");

function openAddMovie() { window.location.href = "add-movie.html"; }
function openManageMovies() { window.location.href = "manage-movies.html"; }
function openDashboard() { window.location.href = "admin-dashboard.html"; }
function goHome() { window.location.href = "home.html"; }

async function adminLogout() {
    try {
        const { supabase } = await import("./supabase.js");
        const { error } = await supabase.auth.signOut({ scope: "local" });
        if (error) throw error;
        ["adminLoggedIn", "isAdmin", "userId", "userName", "userEmail", "isLoggedIn"]
            .forEach(key => localStorage.removeItem(key));
        window.location.replace("admin-login.html");
    } catch (error) {
        console.error("Admin Logout Error:", error);
        alert("Logout failed: " + error.message);
    }
}

const addMovieCard = document.querySelector(".add-movie-card");
if (addMovieCard) addMovieCard.addEventListener("click", openAddMovie);
const manageMoviesCard = document.querySelector(".manage-movies-card");
if (manageMoviesCard) manageMoviesCard.addEventListener("click", openManageMovies);
const dashboardCard = document.querySelector(".dashboard-card");
if (dashboardCard) dashboardCard.addEventListener("click", openDashboard);

window.openAddMovie = openAddMovie;
window.openManageMovies = openManageMovies;
window.openDashboard = openDashboard;
window.goHome = goHome;
window.adminLogout = adminLogout;

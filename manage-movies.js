import { supabase } from "./supabase.js";
import { deleteMovieForAdmin } from "./movie-admin-common.js";

// =================================
// ADMIN AUTH CHECK
// =================================

async function checkAdminLogin() {

const { data, error } = await supabase.auth.getUser();

if (error || !data.user) {
    window.location.href = "admin-login.html";
    return false;
}

return true;

}

// =================================
// LOAD MOVIES
// =================================

let allMovies = [];

async function loadMovies() {

try {

    const { data, error } = await supabase
        .from("movies")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) throw error;

    // Only Add Movie films
    allMovies = (data || []).filter(movie =>
        movie.category !== null &&
        movie.category !== undefined &&
        String(movie.category).trim() !== ""
    );

    displayMovies(allMovies);

} catch (error) {

    console.error("Movie Load Error:", error);

    alert("Movies load nahi ho paayi: " + error.message);

}

}

// =================================
// DISPLAY MOVIES
// =================================

function displayMovies(movies) {

const container = document.getElementById("movieContainer");
const noResult = document.getElementById("noResult");

if (!container) return;

container.innerHTML = "";

if (!movies || movies.length === 0) {

    if (noResult) noResult.style.display = "block";

    return;
}

if (noResult) noResult.style.display = "none";

movies.forEach(movie => {

    const card = document.createElement("div");

    card.className = "movie-card";

    card.innerHTML = `

        <img src="${movie.poster_url || "logo-192.png"}">

        <h3>${movie.title || "Movie"}</h3>

        <p>${movie.category || "Movie"}</p>

        <div class="admin-actions">

            <button class="edit-btn"
                onclick="event.stopPropagation(); editMovie('${movie.id}')">
                ✏️ Edit
            </button>

            <button class="delete-btn"
                onclick="event.stopPropagation(); deleteMovie('${movie.id}')">
                🗑️ Delete
            </button>

        </div>

    `;

    container.appendChild(card);

});

}

// =================================
// EDIT MOVIE
// =================================

window.editMovie = function (movieId) {

window.location.href =
    "edit-movie.html?id=" + encodeURIComponent(movieId);

};

// =================================
// SHARED SECURE DELETE MOVIE
// =================================

window.deleteMovie = async function (movieId) {
    const ok = confirm("Are you sure you want to delete this movie?");
    if (!ok) return;

    const buttons = document.querySelectorAll(".delete-btn");
    buttons.forEach(button => { button.disabled = true; });

    try {
        await deleteMovieForAdmin(movieId);
        allMovies = allMovies.filter(movie => String(movie.id) !== String(movieId));
        displayMovies(allMovies);
        alert("✅ Movie Deleted Successfully!");
    } catch (error) {
        console.error("Movie Delete Error:", error);
        alert("❌ Movie Delete Failed: " + (error.message || "Unknown error"));
        await loadMovies();
    } finally {
        buttons.forEach(button => { button.disabled = false; });
    }
};

// =================================
// START
// =================================

async function startManageMovies() {

const isAdminLoggedIn = await checkAdminLogin();

if (!isAdminLoggedIn) return;

await loadMovies();

}

startManageMovies();

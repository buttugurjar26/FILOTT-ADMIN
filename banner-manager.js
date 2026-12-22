import { supabase } from "./supabase.js";

// ===============================
// ADMIN LOGIN CHECK
// ===============================

if (
localStorage.getItem("adminLoggedIn") !== "true" ||
localStorage.getItem("isAdmin") !== "true"
) {
window.location.href = "admin-login.html";
}

let moviesList = [];
let activeBanners = [];

// ===============================
// LOAD NORMAL MOVIES
// ===============================

async function loadBannerMovies() {

const container = document.getElementById("bannerMoviesGrid");
if (!container) return;

try {

    const { data: allMovies, error: movieError } = await supabase
        .from("movies")
        .select("*")
        .order("created_at", { ascending: false });

    if (movieError) throw movieError;

    // Only Add Movie films
    moviesList = (allMovies || []).filter(movie =>
        movie.category !== null &&
        movie.category !== undefined &&
        String(movie.category).trim() !== ""
    );

    // Fetch Active Banners
    const { data: banners, error: bannerError } = await supabase
        .from("banners")
        .select("*")
        .eq("is_active", true);

    if (bannerError) throw bannerError;

    activeBanners = banners || [];

    renderMovieGrid();

} catch (error) {

    console.error("Error loading banner manager data:", error);

    container.innerHTML =
        `<p class="empty-text">❌ Failed to load movies.</p>`;

}

}

// ===============================
// RENDER MOVIES GRID
// ===============================

function renderMovieGrid() {

const container = document.getElementById("bannerMoviesGrid");
if (!container) return;

container.innerHTML = "";

if (moviesList.length === 0) {

    container.innerHTML =
        `<p class="empty-text">No Movies Found</p>`;

    return;
}

moviesList.forEach(movie => {

    const activeBanner = activeBanners.find(
        b => String(b.movie_id || "") === String(movie.id) ||
        (b.image_url && b.image_url === movie.poster_url)
    );

    const isBanner = Boolean(activeBanner);

    const card = document.createElement("div");
    card.className = "movie-card";

    card.innerHTML = `
        <img src="${movie.poster_url || "logo-192.png"}" alt="${movie.title}">

        <h3>${movie.title}</h3>

        <button
            class="banner-btn ${isBanner ? 'banner-on' : 'make-banner'}"
            onclick="toggleBanner('${movie.id}', '${movie.poster_url || 'banner1.jpg'}', ${isBanner})">

            ${isBanner ? 'Banner ON' : 'Make Banner'}

        </button>
    `;

    container.appendChild(card);

});

}

// ===============================
// TOGGLE BANNER STATUS
// ===============================

window.toggleBanner = async function(movieId, posterUrl, isCurrentlyBanner) {

try {

    if (isCurrentlyBanner) {

        const { error } = await supabase
            .from("banners")
            .delete()
            .or(`movie_id.eq.${movieId},image_url.eq.${posterUrl}`);

        if (error) throw error;

    } else {

        // Count only selected banners that belong to visible Add Movie cards.
        // Ignore duplicate or orphan banner rows so hidden records do not block selection.
        const selectedMovieIds = new Set(
            moviesList
                .filter(movie => activeBanners.some(b =>
                    String(b.movie_id || "") === String(movie.id) ||
                    (b.image_url && b.image_url === movie.poster_url)
                ))
                .map(movie => String(movie.id))
        );

        if (selectedMovieIds.size >= 7) {
            alert("Maximum 7 banner movies can be selected.");
            return;
        }

        const { error } = await supabase
            .from("banners")
            .insert([
                {
                    movie_id: movieId,
                    image_url: posterUrl,
                    title: "Home Banner",
                    is_active: true
                }
            ]);

        if (error) throw error;

    }

    await loadBannerMovies();

} catch (error) {

    console.error("Toggle Banner Error:", error);

    alert("❌ Error updating banner status: " + error.message);

}

};

// ===============================
// INITIAL LOAD
// ===============================

document.addEventListener("DOMContentLoaded", () => {
loadBannerMovies();
});

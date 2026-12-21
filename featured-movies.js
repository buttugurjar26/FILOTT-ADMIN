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

const movieList = document.getElementById("movieList");

// ===============================
// LOAD NORMAL MOVIES
// ===============================

async function loadMovies() {

try {

    const { data: allMovies, error } = await supabase
        .from("movies")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) throw error;

    // Only Add Movie films
    const movies = (allMovies || []).filter(movie =>
        movie.category !== null &&
        movie.category !== undefined &&
        String(movie.category).trim() !== ""
    );

    movieList.innerHTML = "";

    if (movies.length === 0) {

        movieList.innerHTML =
            "<p class='empty-text'>No Movies Found</p>";

        return;
    }

    movies.forEach(movie => {

        const isFeatured = Boolean(movie.featured);

        movieList.innerHTML += `

            <div class="movie-card">

                <img src="${movie.poster_url || 'logo-192.png'}">

                <h3>${movie.title}</h3>

                <button
                    class="banner-btn ${isFeatured ? 'banner-on' : 'make-banner'}"
                    onclick="toggleFeatured('${movie.id}', ${isFeatured})">

                    ${isFeatured ? 'Featured ON' : 'Make Featured'}

                </button>

            </div>

        `;

    });

} catch (error) {

    console.error("Featured Movies Error:", error);

    movieList.innerHTML =
        "<p class='empty-text'>❌ Failed to Load Movies</p>";

}

}

// ===============================
// TOGGLE FEATURED STATUS
// ===============================

window.toggleFeatured = async function(id, currentStatus) {

try {

    const { error } = await supabase
        .from("movies")
        .update({
            featured: !currentStatus
        })
        .eq("id", id);

    if (error) throw error;

    await loadMovies();

} catch (error) {

    console.error("Toggle Featured Error:", error);

    alert("❌ " + error.message);

}

};

// ===============================
// INITIAL LOAD
// ===============================

loadMovies();

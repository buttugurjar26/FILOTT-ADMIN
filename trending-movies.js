import { supabase } from "./supabase.js";

// ===============================
// MOVIE LIST
// ===============================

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

    // Remove all Upcoming / Coming Soon movies
    const movies = (allMovies || []).filter(movie => {
        return movie.coming_soon !== true &&
               movie.is_upcoming_movie !== true;
    });

    movieList.innerHTML = "";

    if (movies.length === 0) {
        movieList.innerHTML =
            "<p class='empty-text'>No Movies Found</p>";
        return;
    }

    movies.forEach(movie => {

        const isTrending = Boolean(movie.trending);

        const card = document.createElement("div");
        card.className = "movie-card";

        card.innerHTML = `

            <img
                src="${movie.poster_url || 'logo-192.png'}"
                alt="${movie.title || 'Movie'}"
            >

            <h3>${movie.title || "Movie"}</h3>

            <button
                class="trending-btn ${isTrending ? 'active' : ''}"
                onclick="toggleTrending('${movie.id}', ${isTrending})">

                ${isTrending ? "Trending ON" : "Make Trending"}

            </button>

        `;

        movieList.appendChild(card);

    });

} catch (error) {

    console.error("Trending Movies Error:", error);

    movieList.innerHTML =
        "<p class='empty-text'>❌ Failed to Load Movies</p>";

}

}

// ===============================
// TOGGLE TRENDING
// ===============================

window.toggleTrending = async function(id, status) {

try {

    const { error } = await supabase
        .from("movies")
        .update({
            trending: !status
        })
        .eq("id", id);

    if (error) throw error;

    await loadMovies();

} catch (error) {

    console.error("Toggle Trending Error:", error);

    alert("❌ " + error.message);

}

};

// ===============================
// INITIAL LOAD
// ===============================

loadMovies();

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

    // Exclude Coming Soon movies
    const movies = (allMovies || []).filter(movie =>
        movie.coming_soon !== true &&
        movie.is_upcoming_movie !== true
    );

    movieList.innerHTML = "";

    if (movies.length === 0) {

        movieList.innerHTML =
            "<p class='empty-text'>No Movies Found</p>";

        return;
    }

    movies.forEach(movie => {

        movieList.innerHTML += `

            <div class="movie-card">

                <img src="${movie.poster_url || 'logo-192.png'}">

                <h3>${movie.title || "Movie"}</h3>

                <button
                    class="trending-btn ${movie.trending ? 'active' : ''}"
                    onclick="toggleTrending('${movie.id}', ${Boolean(movie.trending)})">

                    ${movie.trending ? "Trending ON" : "Make Trending"}

                </button>

            </div>

        `;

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

import { supabase } from "./supabase.js";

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
            `<p class="empty-text">No Movies Found</p>`;

        return;
    }

    movies.forEach(movie => {

        const isLatest = Boolean(movie.latest);

        movieList.innerHTML += `

            <div class="movie-card">

                <div class="movie-info">

                    <img src="${movie.poster_url || 'logo-192.png'}">

                    <h3>${movie.title || "Movie"}</h3>

                </div>

                <button
                    class="toggle-btn ${isLatest ? 'toggle-on' : 'toggle-off'}"
                    onclick="toggleLatest('${movie.id}', ${isLatest})">

                    ${isLatest ? 'Latest ON' : 'Make Latest'}

                </button>

            </div>

        `;

    });

} catch (error) {

    console.error("Latest Movies Error:", error);

    movieList.innerHTML =
        `<p class="empty-text">❌ Failed to Load Movies</p>`;

}

}

// ===============================
// TOGGLE LATEST STATUS
// ===============================

window.toggleLatest = async function(id, status) {

try {

    const { error } = await supabase
        .from("movies")
        .update({
            latest: !status
        })
        .eq("id", id);

    if (error) throw error;

    await loadMovies();

} catch (error) {

    console.error("Toggle Latest Error:", error);

    alert("❌ " + error.message);

}

};

// ===============================
// INITIAL LOAD
// ===============================

loadMovies();

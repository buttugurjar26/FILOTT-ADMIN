import { supabase } from "./supabase.js";

const movieList = document.getElementById("movieList");

// ===============================
// LOAD MOVIES
// ===============================

async function loadMovies() {

const { data, error } = await supabase
    .from("movies")
    .select("*")
    .order("created_at", { ascending: false });

if (error) {
    console.log(error);
    return;
}

movieList.innerHTML = "";

if (!data || data.length === 0) {
    movieList.innerHTML =
        `<p class="empty-text">No Movies Found</p>`;
    return;
}

data.forEach(movie => {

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

}

// ===============================
// TOGGLE LATEST STATUS
// ===============================

window.toggleLatest = async function(id, status) {

const { error } = await supabase
    .from("movies")
    .update({
        latest: !status
    })
    .eq("id", id);

if (error) {
    console.log(error);
    alert("❌ " + error.message);
    return;
}

loadMovies();

};

// ===============================
// INITIAL LOAD
// ===============================

loadMovies();

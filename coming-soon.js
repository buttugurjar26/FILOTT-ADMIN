import { supabase } from "./supabase.js";

const movieList = document.getElementById("movieList");

let moviesList = [];

// LOAD UPCOMING MOVIES
async function loadMovies() {

movieList.innerHTML =
    `<p class="loading-text">Loading Movies...</p>`;

const { data, error } = await supabase
    .from("movies")
    .select("*")
    .eq("is_upcoming_movie", true)
    .order("created_at", { ascending: false });

if (error) {
    console.error(error);
    movieList.innerHTML =
        `<p class="empty-text">❌ Failed to load movies.</p>`;
    return;
}

moviesList = data || [];
movieList.innerHTML = "";

if (moviesList.length === 0) {
    movieList.innerHTML =
        `<p class="empty-text">No Upcoming Movies Found</p>`;
    return;
}

moviesList.forEach(movie => {

    const isComingSoon = Boolean(movie.coming_soon);

    const card = document.createElement("div");
    card.className = "movie-card";

    card.innerHTML = `
        <div class="movie-info">

            <img
                src="${movie.poster_url || 'logo-192.png'}"
                alt="Movie Poster"
            >

            <h3>${movie.title || "Movie"}</h3>

            <p class="release-date">
                📅 ${movie.release_date || "Date not added"}
            </p>

            ${
                movie.trailer_url
                ? `<a class="trailer-link"
                    href="${movie.trailer_url}"
                    target="_blank">
                    ▶ Watch Trailer
                   </a>`
                : `<span class="no-trailer">Trailer Not Added</span>`
            }

        </div>

        <button
            class="toggle-btn ${isComingSoon ? 'toggle-on' : 'toggle-off'}"
            data-action="toggle"
            data-id="${movie.id}">
            ${isComingSoon ? "Coming Soon ON" : "Coming Soon OFF"}
        </button>

        <button
            class="edit-btn"
            data-action="edit"
            data-id="${movie.id}">
            ✏️ Edit
        </button>

        <button
            class="delete-btn"
            data-action="delete"
            data-id="${movie.id}">
            🗑️ Delete
        </button>
    `;

    movieList.appendChild(card);

});

}

// BUTTON ACTIONS
movieList.addEventListener("click", async (event) => {

const button = event.target.closest("button[data-action]");

if (!button) return;

const id = button.dataset.id;
const action = button.dataset.action;

const movie = moviesList.find(
    item => String(item.id) === String(id)
);

if (!movie) return;


// COMING SOON ON/OFF
if (action === "toggle") {

    const { error } = await supabase
        .from("movies")
        .update({
            coming_soon: !Boolean(movie.coming_soon)
        })
        .eq("id", id);

    if (error) {
        alert("❌ " + error.message);
        return;
    }

    await loadMovies();
}


// EDIT MOVIE
if (action === "edit") {

    window.location.href =
        `add-coming-soon.html?id=${encodeURIComponent(id)}`;

}


// DELETE MOVIE
if (action === "delete") {

    const confirmDelete = confirm(
        "Are you sure you want to delete this upcoming movie?"
    );

    if (!confirmDelete) return;

    const { error } = await supabase
        .from("movies")
        .delete()
        .eq("id", id);

    if (error) {
        alert("❌ " + error.message);
        return;
    }

    alert("✅ Movie Deleted Successfully");

    await loadMovies();
}

});

// INITIAL LOAD
loadMovies();

import { supabase } from "./supabase.js";

const CLOUD_NAME = "peni6puh";
const UPLOAD_PRESET = "filmy-ott";

const movieList = document.getElementById("movieList");
const movieTitle = document.getElementById("movieTitle");
const moviePoster = document.getElementById("moviePoster");
const movieTrailer = document.getElementById("movieTrailer");
const releaseDate = document.getElementById("releaseDate");
const saveBtn = document.getElementById("saveComingSoonBtn");

let editingMovieId = null;
let moviesList = [];

// CLOUDINARY UPLOAD
async function uploadFile(file) {

const formData = new FormData();

formData.append("file", file);
formData.append("upload_preset", UPLOAD_PRESET);

const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    {
        method: "POST",
        body: formData
    }
);

const result = await response.json();

if (!response.ok) {
    throw new Error(result.error?.message || "Upload Failed");
}

return result.secure_url;

}

// LOAD COMING SOON MOVIES
async function loadMovies() {

movieList.innerHTML =
    `<p class="loading-text">Loading Movies...</p>`;

const { data, error } = await supabase
    .from("movies")
    .select("*")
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
        `<p class="empty-text">No Movies Found</p>`;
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
                alt="${movie.title || 'Movie'}"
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

// SAVE / UPDATE MOVIE
saveBtn.addEventListener("click", async () => {

const title = movieTitle.value.trim();
const date = releaseDate.value;

if (!title) {
    alert("Please enter Movie Name");
    return;
}

if (!date) {
    alert("Please select Release Date");
    return;
}

const posterFile = moviePoster.files[0];
const trailerFile = movieTrailer.files[0];

saveBtn.disabled = true;
saveBtn.textContent = "Please Wait...";

try {

    let posterUrl = "";
    let trailerUrl = "";

    const oldMovie = moviesList.find(
        movie => movie.id === editingMovieId
    );

    // Keep old files when editing without selecting replacements
    posterUrl = oldMovie?.poster_url || "";
    trailerUrl = oldMovie?.trailer_url || "";

    if (posterFile) {
        posterUrl = await uploadFile(posterFile);
    }

    if (trailerFile) {
        trailerUrl = await uploadFile(trailerFile);
    }

    if (!editingMovieId && (!posterUrl || !trailerUrl)) {
        throw new Error("Please upload Poster and Trailer");
    }

    const movieData = {
        title: title,
        poster_url: posterUrl,
        trailer_url: trailerUrl,
        release_date: date,
        coming_soon: true
    };

    let result;

    if (editingMovieId) {

        result = await supabase
            .from("movies")
            .update(movieData)
            .eq("id", editingMovieId);

    } else {

        result = await supabase
            .from("movies")
            .insert([movieData]);

    }

    if (result.error) throw result.error;

    alert(
        editingMovieId
        ? "✅ Movie Updated Successfully"
        : "✅ Coming Soon Movie Added Successfully"
    );

    resetForm();
    await loadMovies();

} catch (error) {

    console.error(error);
    alert("❌ " + error.message);

} finally {

    saveBtn.disabled = false;
    saveBtn.innerHTML =
        `<i class="fa-solid fa-plus"></i> Add Coming Soon Movie`;

}

});

// MOVIE LIST BUTTON ACTIONS
movieList.addEventListener("click", async (event) => {

const button = event.target.closest("button[data-action]");

if (!button) return;

const id = button.dataset.id;
const action = button.dataset.action;

const movie = moviesList.find(item => String(item.id) === String(id));

if (!movie) return;


// TOGGLE COMING SOON
if (action === "toggle") {

    const { error } = await supabase
        .from("movies")
        .update({
            coming_soon: !movie.coming_soon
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

    editingMovieId = movie.id;

    movieTitle.value = movie.title || "";
    releaseDate.value = movie.release_date || "";

    moviePoster.value = "";
    movieTrailer.value = "";

    saveBtn.innerHTML =
        `<i class="fa-solid fa-save"></i> Update Movie`;

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


// DELETE MOVIE
if (action === "delete") {

    const confirmDelete = confirm(
        "Are you sure you want to delete this movie?"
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

    if (editingMovieId === movie.id) {
        resetForm();
    }

    alert("✅ Movie Deleted Successfully");

    await loadMovies();

}

});

// RESET FORM
function resetForm() {

editingMovieId = null;

movieTitle.value = "";
moviePoster.value = "";
movieTrailer.value = "";
releaseDate.value = "";

saveBtn.innerHTML =
    `<i class="fa-solid fa-plus"></i> Add Coming Soon Movie`;

}

// INITIAL LOAD
loadMovies();

import { supabase } from "./supabase.js";

const movieList = document.getElementById("movieList");

let moviesList = [];

// Date Format: YYYY-MM-DD to DD-MM-YYYY
function formatDate(dateString) {
if (!dateString) return "Date not added";

const parts = dateString.split("-");

if (parts.length !== 3) return dateString;

return `${parts[2]}-${parts[1]}-${parts[0]}`;

}

// Load Upcoming Movies
async function loadMovies() {

movieList.innerHTML = `
    <p class="loading-text">Loading Movies...</p>
`;

const { data, error } = await supabase
    .from("movies")
    .select("*")
    .eq("is_upcoming_movie", true)
    .order("created_at", { ascending: false });

if (error) {
    console.error(error);

    movieList.innerHTML = `
        <p class="empty-text">❌ Failed to load movies.</p>
    `;
    return;
}

moviesList = data || [];

movieList.innerHTML = "";

if (moviesList.length === 0) {
    movieList.innerHTML = `
        <p class="empty-text">No Upcoming Movies Found</p>
    `;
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
                📅 ${formatDate(movie.release_date)}
            </p>

        </div>

        <button
            class="toggle-btn ${isComingSoon ? 'toggle-on' : 'toggle-off'}"
            data-action="toggle"
            data-id="${movie.id}"
        >
            ${isComingSoon ? "Coming Soon ON" : "Coming Soon OFF"}
        </button>

        <button
            class="edit-btn"
            data-action="edit"
            data-id="${movie.id}"
        >
            ✏️ Edit
        </button>

        <button
            class="delete-btn"
            data-action="delete"
            data-id="${movie.id}"
        >
            🗑️ Delete
        </button>
    `;

    movieList.appendChild(card);
});

}

// Button Actions
movieList.addEventListener("click", async (event) => {

const button = event.target.closest("button[data-action]");

if (!button) return;

const id = button.dataset.id;
const action = button.dataset.action;

const movie = moviesList.find(
    item => String(item.id) === String(id)
);

if (!movie) return;


// Coming Soon ON / OFF
if (action === "toggle") {

    button.disabled = true;

    const { error } = await supabase
        .from("movies")
        .update({
            coming_soon: !Boolean(movie.coming_soon)
        })
        .eq("id", id);

    if (error) {
        alert("❌ " + error.message);
        button.disabled = false;
        return;
    }

    await loadMovies();
}


// Edit Movie
if (action === "edit") {

    window.location.href =
        `edit-coming-soon.html?id=${encodeURIComponent(id)}`;
}


// Delete Movie — same implementation as Manage Movies
if (action === "delete") {

    const ok = confirm(
        "Are you sure you want to delete this upcoming movie?"
    );

    if (!ok) return;

    const buttons = movieList.querySelectorAll(".delete-btn");

    buttons.forEach(button => {
        button.disabled = true;
    });

    try {

        const { data: sessionData, error: sessionError } =
            await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {

            alert("Please login again!");

            window.location.href = "admin-login.html";

            return;

        }

        const { data, error } = await supabase.functions.invoke(
            "admin-delete-movie",
            {
                body: {
                    movieId: id
                }
            }
        );

        console.log("Delete Function Response:", data);
        console.log("Delete Function Error:", error);

        let deletionSuccessful = false;

        if (!error && data && data.success === true) {

            deletionSuccessful = true;

        } else {

            console.warn(
                "Edge Function did not confirm deletion. Checking database..."
            );

            const { data: remainingMovie, error: verifyError } = await supabase
                .from("movies")
                .select("id")
                .eq("id", id)
                .maybeSingle();

            if (verifyError) {
                throw new Error("Could not verify deletion: " + verifyError.message);
            }

            deletionSuccessful = remainingMovie === null;

        }

        if (!deletionSuccessful) {

            const message =
                data?.message ||
                error?.message ||
                "Movie still exists in database.";

            throw new Error(message);

        }

        alert("✅ Movie Deleted Successfully!");

        await loadMovies();

    } catch (deleteError) {

        console.error("Coming Soon Delete Error:", deleteError);

        alert(
            "❌ Movie Delete Failed: " +
            (deleteError.message || "Unknown error")
        );

        await loadMovies();

    } finally {

        buttons.forEach(button => {
            button.disabled = false;
        });

    }

}
});
 
// Start
loadMovies();

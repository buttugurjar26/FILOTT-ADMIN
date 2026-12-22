import { supabase } from "./supabase.js";
import { loadMovieForAdminEdit, updateMovieForAdminEdit } from "./movie-admin-common.js";

// ===============================
// HTML ELEMENTS
// ===============================
const movieTitle = document.getElementById("movieTitle");
const moviePoster = document.getElementById("moviePoster");
const movieTrailer = document.getElementById("movieTrailer");
const releaseDate = document.getElementById("releaseDate");

const posterStatus = document.getElementById("posterStatus");
const trailerStatus = document.getElementById("trailerStatus");

const saveBtn = document.getElementById("saveComingSoonBtn");
const formHeading = document.getElementById("formHeading");

// ===============================
// CLOUDINARY SETTINGS
// ===============================
const CLOUD_NAME = "peni6puh";
const UPLOAD_PRESET = "filmy-ott";

// ===============================
// EDIT MODE
// ===============================
const params = new URLSearchParams(window.location.search);
const editId = params.get("id");

let oldPosterUrl = "";
let oldTrailerUrl = "";
let oldComingSoonStatus = true;

// ===============================
// CLOUDINARY UPLOAD FUNCTION
// ===============================
async function uploadToCloudinary(file, type) {

const resourceType = type === "Poster" ? "image" : "video";

const uploadUrl =
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;

const formData = new FormData();

formData.append("file", file);
formData.append("upload_preset", UPLOAD_PRESET);

const response = await fetch(uploadUrl, {
    method: "POST",
    body: formData
});

const result = await response.json();

if (!response.ok) {
    throw new Error(
        result.error?.message || `${type} Upload Failed`
    );
}

if (!result.secure_url) {
    throw new Error(`${type} URL नहीं मिला।`);
}

return result.secure_url;

}

// ===============================
// FILE SELECTION STATUS
// ===============================
moviePoster.addEventListener("change", () => {

posterStatus.textContent = moviePoster.files[0]
    ? "Selected: " + moviePoster.files[0].name
    : (oldPosterUrl
        ? "Existing Poster Available"
        : "No Poster Selected");

});

movieTrailer.addEventListener("change", () => {

trailerStatus.textContent = movieTrailer.files[0]
    ? "Selected: " + movieTrailer.files[0].name
    : (oldTrailerUrl
        ? "Existing Trailer Available"
        : "No Trailer Selected");

});

// ===============================
// LOAD MOVIE FOR EDIT
// ===============================
async function loadMovieForEdit() {

if (!editId) return;

formHeading.textContent = "✏️ Edit Upcoming Movie";
saveBtn.innerHTML = "Update Upcoming Movie";

saveBtn.disabled = true;

let data;
try {
    data = await loadMovieForAdminEdit(editId);
} catch (error) {
    console.error("Coming Soon Edit Load Error:", error);
    alert("❌ Movie Details Load नहीं हो सके: " + error.message);
    saveBtn.disabled = false;
    return;
}

movieTitle.value = data.title || "";
releaseDate.value = data.release_date || "";

oldPosterUrl = data.poster_url || "";
oldTrailerUrl = data.trailer_url || "";

oldComingSoonStatus = Boolean(data.coming_soon);

posterStatus.textContent = oldPosterUrl
    ? "✅ Existing Poster Available"
    : "No Poster Available";

trailerStatus.textContent = oldTrailerUrl
    ? "✅ Existing Trailer Available"
    : "No Trailer Available";

saveBtn.disabled = false;

}

// ===============================
// SAVE / UPDATE MOVIE
// ===============================
saveBtn.addEventListener("click", async () => {

const title = movieTitle.value.trim();
const date = releaseDate.value;

if (!title) {
    alert("कृपया Movie Name दर्ज करें।");
    movieTitle.focus();
    return;
}

if (!date) {
    alert("कृपया Release Date चुनें।");
    releaseDate.focus();
    return;
}

const posterFile = moviePoster.files[0];
const trailerFile = movieTrailer.files[0];

// New movie requires both files
if (!editId && (!posterFile || !trailerFile)) {

    alert("कृपया Movie Poster और Trailer दोनों अपलोड करें।");
    return;
}

saveBtn.disabled = true;
saveBtn.textContent = "Please Wait...";

try {

    let posterUrl = oldPosterUrl;
    let trailerUrl = oldTrailerUrl;

    // ===============================
    // POSTER UPLOAD
    // ===============================
    if (posterFile) {

        posterStatus.textContent = "Uploading Poster...";

        posterUrl = await uploadToCloudinary(
            posterFile,
            "Poster"
        );

        posterStatus.textContent = "✅ Poster Uploaded";
    }

    // ===============================
    // TRAILER UPLOAD
    // ===============================
    if (trailerFile) {

        trailerStatus.textContent = "Uploading Trailer...";

        trailerUrl = await uploadToCloudinary(
            trailerFile,
            "Trailer"
        );

        trailerStatus.textContent = "✅ Trailer Uploaded";
    }

    if (!posterUrl || !trailerUrl) {
        throw new Error("Poster और Trailer दोनों जरूरी हैं।");
    }

    // ===============================
    // SUPABASE DATA
    // ===============================
    const movieData = {

        title: title,

        poster_url: posterUrl,

        trailer_url: trailerUrl,

        release_date: date,

        coming_soon: editId
            ? oldComingSoonStatus
            : true,

        is_upcoming_movie: true
    };

    let result;

    // UPDATE
    if (editId) {

        result = await updateMovieForAdminEdit(editId, movieData);

    }

    // INSERT
    else {

        result = await supabase
            .from("movies")
            .insert([movieData]);

    }

    if (result?.error) {
        throw result.error;
    }

    alert(
        editId
            ? "✅ Upcoming Movie Updated Successfully!"
            : "✅ Upcoming Movie Added Successfully!"
    );

    window.location.href = "coming-soon.html";

}

catch (error) {

    console.error("Coming Soon Error:", error);

    alert("❌ Error: " + error.message);

    saveBtn.disabled = false;

    saveBtn.innerHTML = editId
        ? "Update Upcoming Movie"
        : "Add Coming Soon Movie";
}

});

// ===============================
// START
// ===============================
loadMovieForEdit();

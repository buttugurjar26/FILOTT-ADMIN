import { supabase } from "./supabase.js";

// HTML Elements
const movieTitle = document.getElementById("movieTitle");
const moviePoster = document.getElementById("moviePoster");
const movieTrailer = document.getElementById("movieTrailer");
const releaseDate = document.getElementById("releaseDate");

const posterStatus = document.getElementById("posterStatus");
const trailerStatus = document.getElementById("trailerStatus");

const saveBtn = document.getElementById("saveComingSoonBtn");
const formHeading = document.getElementById("formHeading");

// Cloudinary Settings
const CLOUD_NAME = "peni6puh";
const UPLOAD_PRESET = "filmy-ott";
const UPLOAD_URL = "https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload";

// Edit Mode
const params = new URLSearchParams(window.location.search);
const editId = params.get("id");

let oldPosterUrl = "";
let oldTrailerUrl = "";
let oldComingSoonStatus = true;

// Cloudinary Upload Function
async function uploadToCloudinary(file, type) {
const formData = new FormData();

formData.append("file", file);
formData.append("upload_preset", UPLOAD_PRESET);

const response = await fetch(UPLOAD_URL, {
    method: "POST",
    body: formData
});

const result = await response.json();

if (!response.ok) {
    throw new Error(result.error?.message || `${type} Upload Failed`);
}

return result.secure_url;

}

// File Selection Status
moviePoster.addEventListener("change", () => {
posterStatus.textContent = moviePoster.files[0]
? "Selected: " + moviePoster.files[0].name
: (oldPosterUrl ? "Existing Poster Available" : "No Poster Selected");
});

movieTrailer.addEventListener("change", () => {
trailerStatus.textContent = movieTrailer.files[0]
? "Selected: " + movieTrailer.files[0].name
: (oldTrailerUrl ? "Existing Trailer Available" : "No Trailer Selected");
});

// Load Existing Movie for Editing
async function loadMovieForEdit() {
if (!editId) return;

formHeading.textContent = "✏️ Edit Upcoming Movie";
saveBtn.innerHTML = "Update Upcoming Movie";

const { data, error } = await supabase
    .from("movies")
    .select("*")
    .eq("id", editId)
    .single();

if (error || !data) {
    alert("❌ Movie Details Load नहीं हो सके।");
    return;
}

movieTitle.value = data.title || "";
releaseDate.value = data.release_date || "";

oldPosterUrl = data.poster_url || "";
oldTrailerUrl = data.trailer_url || "";
oldComingSoonStatus = Boolean(data.coming_soon);

posterStatus.textContent = oldPosterUrl
    ? "Existing Poster Available"
    : "No Poster Available";

trailerStatus.textContent = oldTrailerUrl
    ? "Existing Trailer Available"
    : "No Trailer Available";

}

// Save / Update Movie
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

    // Upload Poster
    if (posterFile) {
        posterStatus.textContent = "Uploading Poster...";
        posterUrl = await uploadToCloudinary(posterFile, "Poster");
        posterStatus.textContent = "✅ Poster Uploaded";
    }

    // Upload Trailer
    if (trailerFile) {
        trailerStatus.textContent = "Uploading Trailer...";
        trailerUrl = await uploadToCloudinary(trailerFile, "Trailer");
        trailerStatus.textContent = "✅ Trailer Uploaded";
    }

    if (!posterUrl || !trailerUrl) {
        throw new Error("Poster और Trailer दोनों जरूरी हैं।");
    }

    const movieData = {
        title: title,
        poster_url: posterUrl,
        trailer_url: trailerUrl,
        release_date: date,
        coming_soon: editId ? oldComingSoonStatus : true,
        is_upcoming_movie: true
    };

    let result;

    if (editId) {
        result = await supabase
            .from("movies")
            .update(movieData)
            .eq("id", editId);
    } else {
        result = await supabase
            .from("movies")
            .insert([movieData]);
    }

    if (result.error) {
        throw result.error;
    }

    alert(editId
        ? "✅ Upcoming Movie Updated Successfully!"
        : "✅ Upcoming Movie Added Successfully!"
    );

    window.location.href = "coming-soon.html";

} catch (error) {
    console.error("Coming Soon Error:", error);
    alert("❌ Error: " + error.message);

    saveBtn.disabled = false;
    saveBtn.innerHTML = editId
        ? "Update Upcoming Movie"
        : "Add Coming Soon Movie";
}

});

// Start
loadMovieForEdit();

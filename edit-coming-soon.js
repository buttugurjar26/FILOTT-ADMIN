import { loadMovieForAdminEdit, updateMovieForAdminEdit } from "./movie-admin-common.js";

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");
const titleInput = document.getElementById("movieTitle");
const posterInput = document.getElementById("moviePoster");
const trailerInput = document.getElementById("movieTrailer");
const dateInput = document.getElementById("releaseDate");
const posterPreview = document.getElementById("posterPreview");
const trailerPreview = document.getElementById("trailerPreview");
const posterStatus = document.getElementById("posterStatus");
const trailerStatus = document.getElementById("trailerStatus");
const updateBtn = document.getElementById("updateComingSoonBtn");
const uploadStatus = document.getElementById("uploadStatus");

const CLOUD_NAME = "peni6puh";
const UPLOAD_PRESET = "filmy-ott";
let oldPosterUrl = "";
let oldTrailerUrl = "";
let oldComingSoonStatus = true;

async function uploadToCloudinary(file, type) {
  const resourceType = type === "Poster" ? "image" : "video";
  const formData = new FormData();
  formData.append("file", file);
  formData.append("upload_preset", UPLOAD_PRESET);
  const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`, {
    method: "POST",
    body: formData
  });
  const result = await response.json();
  if (!response.ok || !result.secure_url) {
    throw new Error(result.error?.message || type + " upload failed");
  }
  return result.secure_url;
}

async function loadMovie() {
  if (!movieId) {
    alert("Movie ID Not Found");
    window.location.href = "coming-soon.html";
    return;
  }
  updateBtn.disabled = true;
  try {
    const movie = await loadMovieForAdminEdit(movieId);
    if (!movie.is_upcoming_movie) {
      throw new Error("This record is not a Coming Soon movie.");
    }
    titleInput.value = movie.title || "";
    dateInput.value = movie.release_date || "";
    oldPosterUrl = movie.poster_url || "";
    oldTrailerUrl = movie.trailer_url || "";
    oldComingSoonStatus = Boolean(movie.coming_soon);

    if (oldPosterUrl) {
      posterPreview.src = oldPosterUrl;
      posterPreview.hidden = false;
      posterStatus.textContent = "Existing poster loaded. Select a new file only if you want to replace it.";
    } else {
      posterPreview.hidden = true;
      posterStatus.textContent = "No existing poster found.";
    }
    if (oldTrailerUrl) {
      trailerPreview.src = oldTrailerUrl;
      trailerPreview.hidden = false;
      trailerStatus.textContent = "Existing trailer loaded. Select a new file only if you want to replace it.";
    } else {
      trailerPreview.hidden = true;
      trailerStatus.textContent = "No existing trailer found.";
    }
  } catch (error) {
    console.error("Coming Soon edit load error:", error);
    alert("Movie load failed: " + error.message);
    window.location.href = "coming-soon.html";
  } finally {
    updateBtn.disabled = false;
  }
}

posterInput.addEventListener("change", () => {
  posterStatus.textContent = posterInput.files[0]
    ? "Selected: " + posterInput.files[0].name
    : "Existing poster will be kept.";
});
trailerInput.addEventListener("change", () => {
  trailerStatus.textContent = trailerInput.files[0]
    ? "Selected: " + trailerInput.files[0].name
    : "Existing trailer will be kept.";
});

updateBtn.addEventListener("click", async () => {
  const title = titleInput.value.trim();
  const releaseDate = dateInput.value;
  if (!title || !releaseDate) {
    alert("Please enter Movie Name and Release Date.");
    return;
  }
  updateBtn.disabled = true;
  uploadStatus.style.display = "block";
  uploadStatus.textContent = "Please wait...";
  try {
    let posterUrl = oldPosterUrl;
    let trailerUrl = oldTrailerUrl;
    if (posterInput.files[0]) {
      uploadStatus.textContent = "Uploading new poster...";
      posterUrl = await uploadToCloudinary(posterInput.files[0], "Poster");
    }
    if (trailerInput.files[0]) {
      uploadStatus.textContent = "Uploading new trailer...";
      trailerUrl = await uploadToCloudinary(trailerInput.files[0], "Trailer");
    }
    if (!posterUrl || !trailerUrl) {
      throw new Error("Poster and Trailer must both be available.");
    }
    uploadStatus.textContent = "Updating Coming Soon movie...";
    await updateMovieForAdminEdit(movieId, {
      title,
      poster_url: posterUrl,
      trailer_url: trailerUrl,
      release_date: releaseDate,
      coming_soon: oldComingSoonStatus,
      is_upcoming_movie: true
    });
    uploadStatus.textContent = "Coming Soon Movie Updated Successfully!";
    setTimeout(() => { window.location.href = "coming-soon.html"; }, 900);
  } catch (error) {
    console.error("Coming Soon update error:", error);
    uploadStatus.textContent = "Update failed: " + error.message;
    updateBtn.disabled = false;
  }
});

loadMovie();
import { supabase } from "./supabase.js";

const CLOUD_NAME = "peni6puh";
const UPLOAD_PRESET = "filmy-ott";

let castCounter = 0;

// =====================================
// CLOUDINARY UPLOAD
// =====================================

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

const data = await response.json();

if (!response.ok || !data.secure_url) {
    console.error("Cloudinary Error:", data);
    throw new Error("Cloudinary upload failed.");
}

return data.secure_url;

}

// =====================================
// ADD CAST BOX
// =====================================

function addCastBox() {

castCounter++;

const container = document.getElementById("castContainer");

const castBox = document.createElement("div");

castBox.className = "cast-box";
castBox.dataset.castId = castCounter;

castBox.innerHTML = `
    <div class="cast-box-header">
        <strong>Cast ${castCounter}</strong>

        <button type="button" class="remove-cast-btn">
            <i class="fa-solid fa-trash"></i>
            Remove
        </button>
    </div>

    <input
        type="text"
        class="cast-name"
        placeholder="Cast Name"
    >

    <label>Cast Image</label>

    <input
        type="file"
        class="cast-image"
        accept="image/*"
    >
`;

container.appendChild(castBox);

const removeBtn = castBox.querySelector(".remove-cast-btn");

removeBtn.addEventListener("click", function () {
    castBox.remove();
    updateCastNumbers();
});

}

// =====================================
// UPDATE CAST NUMBERS
// =====================================

function updateCastNumbers() {

const boxes = document.querySelectorAll(".cast-box");

boxes.forEach(function (box, index) {

    const title = box.querySelector(".cast-box-header strong");

    if (title) {
        title.textContent = "Cast " + (index + 1);
    }

});

}

// =====================================
// ADD CAST BUTTON
// =====================================

document.addEventListener("DOMContentLoaded", function () {

const addCastBtn = document.getElementById("addCastBtn");

if (addCastBtn) {

    addCastBtn.addEventListener("click", function () {
        addCastBox();
    });

}

});


// =====================================
// AUTOMATIC MOVIE RUNTIME DETECTION
// =====================================
function formatRuntime(seconds) {
    const total = Math.round(Number(seconds));
    if (!Number.isFinite(total) || total <= 0) return null;
    const hours = Math.floor(total / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    return hours > 0 ? `${hours}h ${minutes}m` : `${minutes}m`;
}

function extractDurationFromMetadata(value) {
    if (!value || typeof value !== "object") return null;
    const candidates = [
        value.duration,
        value.contentDetails?.duration,
        value.video?.duration,
        value.metadata?.duration
    ];
    for (const candidate of candidates) {
        if (typeof candidate === "number" && candidate > 0) return candidate;
        if (typeof candidate === "string") {
            if (/^PT/i.test(candidate)) {
                const m = candidate.match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?$/i);
                if (m) return (Number(m[1] || 0) * 3600) + (Number(m[2] || 0) * 60) + Number(m[3] || 0);
            }
            const n = Number(candidate);
            if (Number.isFinite(n) && n > 0) return n;
        }
    }
    return null;
}

async function getDirectVideoDuration(url) {
    return new Promise(resolve => {
        const video = document.createElement("video");
        let finished = false;
        const done = value => {
            if (finished) return;
            finished = true;
            video.removeAttribute("src");
            video.load();
            resolve(value);
        };
        video.preload = "metadata";
        video.onloadedmetadata = () => done(video.duration);
        video.onerror = () => done(null);
        video.src = url;
        setTimeout(() => done(null), 15000);
    });
}

async function detectMovieRuntime(watchUrl) {
    const url = new URL(watchUrl);
    const host = url.hostname.toLowerCase();
    const isWistia = host.includes("wistia.com") || host.includes("wistia.net") || host === "wi.st";
    const isVideoBB = host.includes("videobb.com");
    const isGoogleDrive = host.includes("drive.google.com") || host.includes("docs.google.com");

    // Wistia's public oEmbed response includes the exact duration in seconds.
    if (isWistia) {
        try {
            const endpoint = "https://fast.wistia.com/oembed?url=" + encodeURIComponent(watchUrl);
            const response = await fetch(endpoint);
            if (response.ok) {
                const data = await response.json();
                const seconds = extractDurationFromMetadata(data);
                if (seconds) return formatRuntime(seconds);
            }
        } catch (error) {
            console.warn("Wistia runtime lookup failed:", error);
        }
    }

    // VideoBB oEmbed / watch metadata: use duration only if the provider returns it.
    if (isVideoBB) {
        try {
            const endpoint = "https://videobb.com/api/oembed?url=" + encodeURIComponent(watchUrl);
            const response = await fetch(endpoint);
            if (response.ok) {
                const data = await response.json();
                const seconds = extractDurationFromMetadata(data);
                if (seconds) return formatRuntime(seconds);
            }
        } catch (error) {
            console.warn("VideoBB runtime lookup failed:", error);
        }
    }

    // Public Google Drive files: try a direct media metadata request.
    if (isGoogleDrive) {
        const match = watchUrl.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
                      watchUrl.match(/[?&]id=([a-zA-Z0-9_-]+)/);
        if (match) {
            const directUrl = "https://drive.google.com/uc?export=download&id=" + match[1];
            const seconds = await getDirectVideoDuration(directUrl);
            if (seconds) return formatRuntime(seconds);
        }
    }

    // Direct MP4 / WebM / HLS media links can expose duration through HTMLMediaElement.
    if (/\.(mp4|webm|ogv|m3u8)(?:$|[?#])/i.test(url.pathname + url.search)) {
        const seconds = await getDirectVideoDuration(watchUrl);
        if (seconds) return formatRuntime(seconds);
    }

    // Vioo and iframe-only providers do not expose duration to another site's
    // JavaScript unless their API explicitly supports it. Never guess a runtime.
    return null;
}

// =====================================
// SAVE MOVIE
// =====================================

window.saveMovie = async function () {

const status = document.getElementById("uploadStatus");

const saveButton = document.getElementById("saveMovieBtn");

// =================================
// MOVIE DATA
// =================================

const title = document.getElementById("movieName").value.trim();

const description = document.getElementById("movieDescription").value.trim();

const posterFile = document.getElementById("moviePoster").files[0];

const trailerFile = document.getElementById("movieTrailer").files[0];

const watchUrl = document.getElementById("watchMovieLink").value.trim();

const category = document.getElementById("movieCategory").value;

const releaseDate = document.getElementById("movieYear").value;

// =================================
// REQUIRED FIELD VALIDATION
// =================================

if (
    !title ||
    !description ||
    !posterFile ||
    !trailerFile ||
    !watchUrl ||
    !category ||
    !releaseDate
) {

    status.style.display = "block";

    status.innerHTML = "❌ Please fill all required movie fields.";

    return;
}

// =================================
// RELEASE DATE VALIDATION
// =================================

// Date format: YYYY-MM-DD
// Past and future dates both allowed.

const dateParts = releaseDate.split("-");

const validDateFormat =
    dateParts.length === 3 &&
    /^\d{4}-\d{2}-\d{2}$/.test(releaseDate);

if (!validDateFormat) {

    status.style.display = "block";

    status.innerHTML = "❌ Please select a valid Release Date.";

    return;
}

const year = Number(dateParts[0]);
const month = Number(dateParts[1]);
const day = Number(dateParts[2]);

const checkDate = new Date(year, month - 1, day);

if (
    checkDate.getFullYear() !== year ||
    checkDate.getMonth() !== month - 1 ||
    checkDate.getDate() !== day
) {

    status.style.display = "block";

    status.innerHTML = "❌ Please select a valid Release Date.";

    return;
}

// =================================
// WATCH URL VALIDATION
// =================================

try {

    const parsedUrl = new URL(watchUrl);

    if (!["http:", "https:"].includes(parsedUrl.protocol)) {
        throw new Error("Invalid URL");
    }

} catch (error) {

    status.style.display = "block";

    status.innerHTML = "❌ Please enter a valid Watch Movie link.";

    return;
}

// =================================
// GET CAST
// =================================

const castBoxes = document.querySelectorAll(".cast-box");

const castData = [];

for (const box of castBoxes) {

    const nameInput = box.querySelector(".cast-name");

    const imageInput = box.querySelector(".cast-image");

    const castName = nameInput
        ? nameInput.value.trim()
        : "";

    const castImage = imageInput?.files[0];

    if (!castName && !castImage) {
        continue;
    }

    if (!castName) {

        status.style.display = "block";

        status.innerHTML = "❌ Please enter Cast Name.";

        return;
    }

    if (!castImage) {

        status.style.display = "block";

        status.innerHTML = "❌ Please select image for " + castName + ".";

        return;
    }

    castData.push({
        name: castName,
        file: castImage
    });

}

try {

    saveButton.disabled = true;

    status.style.display = "block";

    // =================================
    // POSTER UPLOAD
    // =================================

    status.innerHTML = "📤 Uploading Poster...";

    const posterUrl = await uploadFile(posterFile);

    // =================================
    // TRAILER UPLOAD
    // =================================

    status.innerHTML = "🎬 Uploading Trailer...";

    const trailerUrl = await uploadFile(trailerFile);

    // =================================
    // DETECT MOVIE RUNTIME
    // =================================
    status.innerHTML = "⏱️ Detecting Movie Runtime...";
    const detectedRuntime = await detectMovieRuntime(watchUrl);

    // =================================
    // SAVE MOVIE
    // =================================
    status.innerHTML = detectedRuntime
        ? `☁️ Saving Movie (Runtime: ${detectedRuntime})...`
        : "☁️ Saving Movie (Runtime not available from this link)...";

    const releaseYear = year;

    const {
        data: movie,
        error: movieError
    } = await supabase
        .from("movies")
        .insert([
            {
                title: title,

                category: category,

                movieyear: releaseYear,

                release_date: releaseDate,

                description: description,

                poster_url: posterUrl,

                trailer_url: trailerUrl,

                watch_url: watchUrl,

                duration: detectedRuntime,

                // Regular Add Movie entries must never be marked as upcoming.
                coming_soon: false,
                is_upcoming_movie: false
            }
        ])
        .select()
        .single();

    if (movieError) {
        throw movieError;
    }

    // =================================
    // UPLOAD CAST
    // =================================

    for (let i = 0; i < castData.length; i++) {

        const cast = castData[i];

        status.innerHTML =
            "👤 Uploading Cast " +
            (i + 1) +
            " of " +
            castData.length +
            "...";

        const castImageUrl = await uploadFile(cast.file);

        const {
            error: castError
        } = await supabase
            .from("movie_cast")
            .insert([
                {
                    movie_id: movie.id,

                    name: cast.name,

                    image_url: castImageUrl
                }
            ]);

        if (castError) {
            throw castError;
        }

    }

    // =================================
    // NOTIFICATION
    // =================================

    status.innerHTML = "🔔 Creating notification...";

    const {
        error: notificationError
    } = await supabase
        .from("notifications")
        .insert([
            {
                title: "🎬 New Movie Added",

                message:
                    `"${title}" is now available to watch.`,

                movie_id: movie.id,

                poster_url: posterUrl
            }
        ]);

    if (notificationError) {

        console.log(
            "Notification Error:",
            notificationError
        );

    }

    // =================================
    // SUCCESS
    // =================================

    status.innerHTML = "✅ Movie Added Successfully!";

    // =================================
    // RESET FORM
    // =================================

    document.getElementById("movieName").value = "";

    document.getElementById("movieDescription").value = "";

    document.getElementById("moviePoster").value = "";

    document.getElementById("movieTrailer").value = "";

    document.getElementById("watchMovieLink").value = "";

    document.getElementById("movieCategory").selectedIndex = 0;

    document.getElementById("movieYear").value = "";

    document.getElementById("castContainer").innerHTML = "";

    castCounter = 0;

} catch (error) {

    console.error("Add Movie Error:", error);

    status.style.display = "block";

    status.innerHTML = "❌ Upload Failed: " + error.message;

} finally {

    saveButton.disabled = false;

}

};

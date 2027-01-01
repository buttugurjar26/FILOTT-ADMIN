// =====================================
// CATEGORY PICKER (FONT AWESOME)
// =====================================
document.addEventListener("DOMContentLoaded", function () {
    const picker = document.getElementById("movieCategoryPicker");
    const trigger = document.getElementById("categoryPickerTrigger");
    const menu = document.getElementById("categoryPickerMenu");
    const select = document.getElementById("movieCategory");
    const label = document.getElementById("categoryPickerLabel");
    const chips = document.getElementById("selectedCategoryChips");
    if (!picker || !trigger || !menu || !select || !label) return;
    function renderCategoryChips() {
        if (!chips) return;
        chips.innerHTML = "";
        Array.from(select.options).filter(item => item.selected && item.value).forEach(item => {
            const chip = document.createElement("span");
            chip.className = "selected-category-chip";
            chip.innerHTML = `<span>${item.value}</span><button type="button" aria-label="Remove ${item.value} category">&times;</button>`;
            chip.querySelector("button").addEventListener("click", () => {
                item.selected = false;
                const option = menu.querySelector(`.category-option[data-value="${CSS.escape(item.value)}"]`);
                option?.classList.remove("selected");
                label.textContent = Array.from(select.options).filter(x => x.selected && x.value).map(x => x.value).join(", ") || "Select up to 3 Categories";
                renderCategoryChips();
                renderCategoryChips();
            select.dispatchEvent(new Event("change", { bubbles: true }));
            });
            chips.appendChild(chip);
        });
    }

    trigger.addEventListener("click", function () {
        const isOpen = picker.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(isOpen));
    });

    menu.querySelectorAll(".category-option").forEach(function (option) {
        option.addEventListener("click", function () {
            const value = option.dataset.value;
            const selected = Array.from(select.options).filter(item => item.selected).map(item => item.value);
            const alreadySelected = option.classList.contains("selected");
            if (!alreadySelected && selected.length >= 3) {
                label.textContent = "Maximum 3 categories";
                return;
            }
            option.classList.toggle("selected", !alreadySelected);
            const selectOption = Array.from(select.options).find(item => item.value === value);
            if (selectOption) selectOption.selected = !alreadySelected;
            const values = Array.from(select.options).filter(item => item.selected).map(item => item.value);
            label.textContent = values.length ? values.join(", ") : "Select up to 3 Categories";
            select.dispatchEvent(new Event("change", { bubbles: true }));
        });
    });

    document.addEventListener("click", function (event) {
        if (!picker.contains(event.target)) {
            picker.classList.remove("open");
            trigger.setAttribute("aria-expanded", "false");
        }
    });
});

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

const category = Array.from(document.getElementById("movieCategory").selectedOptions).map(option => option.value).join(", ");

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
    // SAVE MOVIE
    // =================================
    status.innerHTML = "☁️ Saving Movie...";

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

    Array.from(document.getElementById("movieCategory").options).forEach(option => option.selected = false);\n    document.querySelectorAll("#movieCategoryMenu .category-option, #movieCategoryPicker .category-option").forEach(option => option.classList.remove("selected"));\n    document.getElementById("categoryPickerLabel").textContent = "Select up to 3 Categories";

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

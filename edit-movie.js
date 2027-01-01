import { supabase } from "./supabase.js";
import { loadMovieForAdminEdit, updateMovieForAdminEdit } from "./movie-admin-common.js";

const CLOUD_NAME = "peni6puh";
const UPLOAD_PRESET = "filmy-ott";

const params = new URLSearchParams(window.location.search);
const movieId = params.get("id");

let oldPoster = "";
let oldVideo = "";

function renderEditCategoryChips() {
    const select = document.getElementById("movieCategory");
    const chips = document.getElementById("selectedCategoryChips");
    const label = document.getElementById("categoryPickerLabel");
    if (!select || !chips || !label) return;
    const values = Array.from(select.options).filter(item => item.selected && item.value).map(item => item.value);
    label.textContent = values.join(", ") || "Select up to 3 Categories";
    chips.replaceChildren();
    values.forEach(value => {
        const chip = document.createElement("span");
        chip.className = "selected-category-chip";
        const name = document.createElement("span");
        name.textContent = value;
        const remove = document.createElement("button");
        remove.type = "button";
        remove.className = "remove-category-chip";
        remove.setAttribute("aria-label", "Remove " + value);
        remove.textContent = "×";
        remove.addEventListener("click", event => {
            event.preventDefault();
            event.stopPropagation();
            const option = Array.from(select.options).find(item => item.value === value);
            if (option) option.selected = false;
            document.querySelectorAll("#movieCategoryPicker .category-option").forEach(button => {
                if (button.dataset.value === value) button.classList.remove("selected");
            });
            renderEditCategoryChips();
        });
        chip.append(name, remove);
        chips.appendChild(chip);
    });
}
// ===============================
// CLOUDINARY UPLOAD
// ===============================

async function uploadFile(file) {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    const response = await fetch(
        `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
        { method: "POST", body: formData }
    );

    const data = await response.json();
    if (!data.secure_url) {
        throw new Error("Cloudinary Upload Failed");
    }
    return data.secure_url;
}

// ===============================
// LOAD MOVIE
// ===============================

async function loadMovie() {
    if (!movieId) {
        alert("Movie ID Not Found");
        return;
    }

    let data;
    try {
        data = await loadMovieForAdminEdit(movieId);
    } catch (error) {
        console.error("Edit Movie Load Error:", error);
        alert("Movie Not Found: " + error.message);
        return;
    }

    document.getElementById("movieName").value = data.title || "";
    document.getElementById("movieDescription").value = data.description || "";

    const categorySelect = document.getElementById("movieCategory");
    const savedCategories = String(data.category || "").split(",").map(value => value.trim()).filter(Boolean).slice(0, 3);
    savedCategories.forEach(value => {
        let option = Array.from(categorySelect.options).find(item => item.value === value);
        if (!option) {
            option = new Option(value, value);
            categorySelect.add(option);
        }
        option.selected = true;
        const pickerOption = document.querySelector('#movieCategoryPicker .category-option[data-value="' + CSS.escape(value) + '"]');
        if (pickerOption) pickerOption.classList.add("selected");
        else {
            const menu = document.getElementById("categoryPickerMenu");
            const button = document.createElement("button");
            button.type = "button";
            button.className = "category-option selected";
            button.dataset.value = value;
            button.textContent = value;
            menu.appendChild(button);
            button.addEventListener("click", () => toggleEditCategory(button, value));
        }
    });
    document.getElementById("categoryPickerLabel").textContent = savedCategories.join(", ") || "Select up to 3 Categories";
    renderEditCategoryChips();
    document.getElementById("movieYear").value = data.movieyear || "";

    oldPoster = data.poster_url || "";
    oldVideo = data.video_url || "";
}

// ===============================
// UPDATE MOVIE
// ===============================

window.updateMovie = async function () {
    const status = document.getElementById("uploadStatus");

    const title = document.getElementById("movieName").value.trim();
    const description = document.getElementById("movieDescription").value.trim();
    const category = Array.from(document.getElementById("movieCategory").selectedOptions).map(option => option.value).join(", ");
    const year = document.getElementById("movieYear").value;

    const posterFile = document.getElementById("moviePoster").files[0];
    const videoFile = document.getElementById("movieVideo").files[0];

    status.style.display = "block";

    if (
        title === "" ||
        description === "" ||
        category === "" ||
        year === ""
    ) {
        status.innerHTML = "❌ Please fill all required fields.";
        return;
    }

    try {
        let posterUrl = oldPoster;
        let videoUrl = oldVideo;

        if (posterFile) {
            status.innerHTML = "📤 Uploading Poster...";
            posterUrl = await uploadFile(posterFile);
        }

        if (videoFile) {
            status.innerHTML = "🎬 Uploading Video...";
            videoUrl = await uploadFile(videoFile);
        }

        status.innerHTML = "☁️ Updating Movie...";

        await updateMovieForAdminEdit(movieId, {
            title: title,
            description: description,
            category: category,
            movieyear: Number(year),
            poster_url: posterUrl,
            video_url: videoUrl
        });

        status.innerHTML = "✅ Movie Updated Successfully.";

        setTimeout(() => {
            window.location.href = "manage-movies.html";
        }, 1000);

    } catch (error) {
        console.log(error);
        status.innerHTML = "❌ Update Failed : " + error.message;
    }
};

// ===============================
// CATEGORY PICKER EVENTS
// ===============================
function toggleEditCategory(button, value) {
    const select = document.getElementById("movieCategory");
    const option = Array.from(select.options).find(item => item.value === value);
    if (!option) return;
    const selectedCount = Array.from(select.options).filter(item => item.selected && item.value).length;
    if (!option.selected && selectedCount >= 3) {
        document.getElementById("categoryPickerLabel").textContent = "Maximum 3 categories";
        return;
    }
    option.selected = !option.selected;
    button.classList.toggle("selected", option.selected);
    renderEditCategoryChips();
}

function setupEditCategoryPicker() {
    const picker = document.getElementById("movieCategoryPicker");
    const trigger = document.getElementById("categoryPickerTrigger");
    const menu = document.getElementById("categoryPickerMenu");
    if (!picker || !trigger || !menu) return;

    trigger.addEventListener("click", event => {
        event.preventDefault();
        const open = picker.classList.toggle("open");
        trigger.setAttribute("aria-expanded", String(open));
    });

    menu.querySelectorAll(".category-option").forEach(button => {
        button.addEventListener("click", event => {
            event.preventDefault();
            toggleEditCategory(button, button.dataset.value);
        });
    });

    document.addEventListener("click", event => {
        if (!picker.contains(event.target)) {
            picker.classList.remove("open");
            trigger.setAttribute("aria-expanded", "false");
        }
    });
}

// ===============================
// START
// ===============================

if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
        setupEditCategoryPicker();
        loadMovie();
    }, { once: true });
} else {
    setupEditCategoryPicker();
    loadMovie();
}
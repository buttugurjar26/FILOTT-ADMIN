import { supabase } from "./supabase.js";

const newsForm = document.getElementById("newsForm");
const newsList = document.getElementById("newsList");
const newsStatus = document.getElementById("newsStatus");

let editNewsId = null;

// ===============================
// SAVE / UPDATE NEWS
// ===============================

newsForm.addEventListener("submit", async (e) => {

e.preventDefault();

const title =
document.getElementById("newsTitle").value.trim();

const type =
document.getElementById("newsType").value;

const description =
document.getElementById("newsDescription").value.trim();

if (title === "" || description === "") {

    newsStatus.innerHTML = "❌ Fill all fields.";

    return;

}

try {

    if (editNewsId === null) {

        const { error } = await supabase
        .from("news")
        .insert([{
            title,
            type,
            description
        }]);

        if (error) throw error;

        newsStatus.innerHTML =
        "✅ News Added Successfully.";

    }

    else {

        const { error } = await supabase
        .from("news")
        .update({
            title,
            type,
            description
        })
        .eq("id", editNewsId);

        if (error) throw error;

        newsStatus.innerHTML =
        "✅ News Updated Successfully.";

        editNewsId = null;

        document.querySelector(".save-btn").innerHTML =
        '<i class="fas fa-save"></i> Save News';

    }

    newsForm.reset();

    await loadNews();

}

catch (error) {

    console.log(error);

    newsStatus.innerHTML =
    "❌ " + error.message;

}

});

// ===============================
// LOAD NEWS
// ===============================

async function loadNews() {

newsList.innerHTML = "Loading...";

const { data, error } = await supabase
.from("news")
.select("*")
.order("created_at", { ascending: false });

if (error) {

    console.log(error);

    newsList.innerHTML = "Failed to load.";

    return;

}

newsList.innerHTML = "";

if (!data || data.length === 0) {

    newsList.innerHTML =
    "<p>No News Available.</p>";

    return;

}

data.forEach((item) => {

    const card = document.createElement("div");

    card.className = "news-card";

    const title = document.createElement("h3");
    title.textContent = item.title;

    const type = document.createElement("small");
    type.textContent = item.type;

    const description = document.createElement("p");
    description.textContent = item.description;

    const actions = document.createElement("div");
    actions.className = "card-actions";

    const editBtn = document.createElement("button");
    editBtn.className = "edit-btn";
    editBtn.textContent = "Edit";
    editBtn.onclick = () => window.editNews(item.id);

    const deleteBtn = document.createElement("button");
    deleteBtn.className = "delete-btn";
    deleteBtn.type = "button";
    deleteBtn.textContent = "Delete";
    deleteBtn.addEventListener("click", (event) => {
        event.preventDefault();
        event.stopPropagation();
        window.deleteNews(item.id);
    });

    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);

    card.appendChild(title);
    card.appendChild(type);
    card.appendChild(description);
    card.appendChild(actions);

    newsList.appendChild(card);

});

}

// ===============================
// DELETE NEWS
// ===============================

window.deleteNews = async (id) => {

if (!confirm("Delete this news?")) return;

try {
    newsStatus.style.display = "block";
    newsStatus.textContent = "Deleting news...";

    const { data, error } = await supabase
        .from("news")
        .delete()
        .eq("id", id)
        .select("id");

    if (error) throw error;

    if (!data || data.length === 0) {
        throw new Error("News delete nahi hui. Supabase DELETE permission (RLS Policy) check karein.");
    }

    newsStatus.textContent = "News deleted successfully.";
} catch (error) {
    console.error("Delete News Error:", error);
    newsStatus.textContent = "Delete failed: " + error.message;
    alert("News delete nahi hui: " + error.message);
    return;
}

if (editNewsId === id) {

    editNewsId = null;

    newsForm.reset();

    document.querySelector(".save-btn").innerHTML =
    '<i class="fas fa-save"></i> Save News';

}

await loadNews();

};

// ===============================
// EDIT NEWS
// ===============================

window.editNews = async (id) => {

const { data, error } = await supabase
.from("news")
.select("*")
.eq("id", id)
.single();

if (error) {

    alert(error.message);

    return;

}

editNewsId = id;

document.getElementById("newsTitle").value =
data.title;

document.getElementById("newsType").value =
data.type;

document.getElementById("newsDescription").value =
data.description;

document.querySelector(".save-btn").innerHTML =
'<i class="fas fa-edit"></i> Update News';

window.scrollTo({
    top: 0,
    behavior: "smooth"
});

};

// ===============================
// INITIAL LOAD
// ===============================

loadNews();

import { supabase } from "./supabase.js";

const statusBox = document.getElementById("globalStatus");
const notificationList = document.getElementById("notificationsList");
const commentsList = document.getElementById("commentsList");
const ratingsList = document.getElementById("movieRatingsList");

function status(message) {
    statusBox.textContent = message;
    statusBox.classList.add("show");
}
function node(tag, className, value) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (value !== undefined && value !== null) el.textContent = String(value);
    return el;
}
function dateText(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}
function addDeleteButton(card, label, handler) {
    const actions = node("div", "item-actions");
    const button = node("button", "delete-btn", "🗑 Delete");
    button.type = "button";
    button.addEventListener("click", () => handler(button));
    actions.appendChild(button);
    card.appendChild(actions);
}
function showError(container, message) {
    container.replaceChildren(node("div", "error", message));
}
function showEmpty(container, message) {
    container.replaceChildren(node("div", "empty", message));
}
async function confirmedDelete(button, question, table, id, successMessage, afterDelete) {
    if (!confirm(question)) return;
    button.disabled = true;
    button.textContent = "Deleting...";
    try {
        const { data, error } = await supabase.from(table).delete().eq("id", id).select("id");
        if (error) throw error;
        if (!data || data.length === 0) throw new Error("Record delete nahi hua. Supabase RLS DELETE policy aur record ID check karein.");
        status(successMessage);
        await afterDelete();
    } catch (error) {
        console.error("Delete error:", error);
        button.disabled = false;
        button.textContent = "🗑 Delete";
        status("Delete failed: " + error.message);
        alert("Delete nahi hua: " + error.message);
    }
}

async function loadNotifications() {
    notificationList.replaceChildren(node("div", "loading", "Loading notifications..."));
    const { data, error } = await supabase.from("notifications").select("id,title,message,created_at,is_read").order("created_at", { ascending: false });
    if (error) return showError(notificationList, "Notifications load nahi hui: " + error.message);
    if (!data?.length) return showEmpty(notificationList, "No notifications found.");
    notificationList.replaceChildren();
    data.forEach(item => {
        const card = node("article", "item");
        card.appendChild(node("h3", "", item.title || "Notification"));
        card.appendChild(node("p", "", item.message || "No message"));
        const meta = node("div", "meta");
        meta.appendChild(node("span", "", "Date: " + dateText(item.created_at)));
        if (item.is_read !== undefined) meta.appendChild(node("span", "", item.is_read ? "Read" : "Unread"));
        card.appendChild(meta);
        addDeleteButton(card, "Delete", button => confirmedDelete(button, "Kya aap is notification ko delete karna chahte hain?", "notifications", item.id, "Notification deleted successfully.", loadNotifications));
        notificationList.appendChild(card);
    });
}

async function loadComments() {
    commentsList.replaceChildren(node("div", "loading", "Loading comments..."));
    const { data: comments, error } = await supabase.from("comments").select("id,text,movie_id,user_id,created_at").order("created_at", { ascending: false });
    if (error) return showError(commentsList, "Comments load nahi hue: " + error.message);
    if (!comments?.length) return showEmpty(commentsList, "No comments found.");
    const movieIds = [...new Set(comments.map(c => c.movie_id).filter(Boolean).map(String))];
    const userIds = [...new Set(comments.map(c => c.user_id).filter(Boolean))];
    const [movieResult, profileResult] = await Promise.all([
        movieIds.length ? supabase.from("movies").select("id,title").in("id", movieIds) : Promise.resolve({data:[],error:null}),
        userIds.length ? supabase.from("profiles").select("id,name,username,full_name").in("id", userIds) : Promise.resolve({data:[],error:null})
    ]);
    const movieMap = Object.fromEntries((movieResult.data || []).map(m => [String(m.id), m.title || "Movie"]));
    const profileMap = Object.fromEntries((profileResult.data || []).map(p => [p.id, p.name || p.full_name || p.username || "User"]));
    commentsList.replaceChildren();
    comments.forEach(item => {
        const card = node("article", "item");
        card.appendChild(node("h3", "", profileMap[item.user_id] || (item.user_id ? "User: " + item.user_id : "Guest User")));
        card.appendChild(node("p", "", item.text || "Empty comment"));
        const meta = node("div", "meta");
        meta.appendChild(node("span", "", "Movie: " + (movieMap[String(item.movie_id)] || item.movie_id || "Unknown")));
        meta.appendChild(node("span", "", "Date: " + dateText(item.created_at)));
        card.appendChild(meta);
        addDeleteButton(card, "Delete", button => confirmedDelete(button, "Kya aap is comment ko permanently delete karna chahte hain?", "comments", item.id, "Comment deleted successfully.", loadComments));
        commentsList.appendChild(card);
    });
}

async function loadMovieRatings() {
    ratingsList.replaceChildren(node("div", "loading", "Loading movie ratings..."));
    const { data, error } = await supabase.from("movies").select("id,title,rating").order("rating", { ascending: false });
    if (error) return showError(ratingsList, "Movie ratings load nahi hui: " + error.message);
    const rated = (data || []).filter(movie => Number(movie.rating || 0) > 0);
    if (!rated.length) return showEmpty(ratingsList, "Kisi movie ki rating set nahi hai.");
    ratingsList.replaceChildren();
    rated.forEach(movie => {
        const card = node("article", "item");
        card.appendChild(node("h3", "", movie.title || "Untitled Movie"));
        card.appendChild(node("p", "", "Current rating: " + Number(movie.rating).toFixed(1)));
        const meta = node("div", "meta");
        meta.appendChild(node("span", "", "Movie ID: " + movie.id));
        card.appendChild(meta);
        const actions = node("div", "item-actions");
        const button = node("button", "delete-btn", "🗑 Delete Rating");
        button.type = "button";
        button.addEventListener("click", async () => {
            if (!confirm("Is movie ki rating ko 0 karke clear karna chahte hain?")) return;
            button.disabled = true;
            button.textContent = "Clearing...";
            try {
                const { data: updated, error: updateError } = await supabase.from("movies").update({ rating: 0 }).eq("id", movie.id).select("id");
                if (updateError) throw updateError;
                if (!updated?.length) throw new Error("Rating clear nahi hui. Supabase movies table ki UPDATE RLS policy check karein.");
                status("Movie rating cleared successfully.");
                await loadMovieRatings();
            } catch (err) {
                button.disabled = false;
                button.textContent = "🗑 Delete Rating";
                status("Rating clear failed: " + err.message);
                alert("Rating clear nahi hui: " + err.message);
            }
        });
        actions.appendChild(button);
        card.appendChild(actions);
        ratingsList.appendChild(card);
    });
}

document.querySelectorAll(".tab").forEach(tab => {
    tab.addEventListener("click", () => {
        document.querySelectorAll(".tab").forEach(item => item.classList.toggle("active", item === tab));
        document.querySelectorAll(".panel").forEach(panel => panel.classList.toggle("active", panel.id === tab.dataset.target));
        statusBox.classList.remove("show");
    });
});

loadNotifications();
loadComments();
loadMovieRatings();

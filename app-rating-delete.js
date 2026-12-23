import { supabase } from "./supabase.js";

const list = document.getElementById("ratingsList");
const statusBox = document.getElementById("status");

function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = String(text ?? "");
    return node;
}
function showStatus(message) {
    statusBox.textContent = message;
    statusBox.classList.add("show");
}

async function loadRatings() {
    list.replaceChildren(el("div", "loading", "Loading app ratings..."));
    const { data: ratings, error } = await supabase
        .from("app_reviews")
        .select("id,rating,title,review,created_at")
        .order("created_at", { ascending: false });

    if (error) {
        list.replaceChildren(el("div", "error", "App ratings load nahi hui: " + error.message));
        console.error("App ratings load error:", error);
        return;
    }
    if (!ratings || ratings.length === 0) {
        list.replaceChildren(el("div", "empty", "No app rating found."));
        return;
    }

    list.replaceChildren();
    ratings.forEach(rating => {
        const card = el("article", "item");
        card.appendChild(el("h3", "", rating.title || "FILMY OTT Review"));
        card.appendChild(el("p", "", "Rating: " + Number(rating.rating).toFixed(1) + " / 5"));
        card.appendChild(el("p", "", "Review: " + (rating.review || "—")));
        const meta = el("div", "meta");
        meta.appendChild(el("span", "", "Date: " + (rating.created_at ? new Date(rating.created_at).toLocaleString() : "—")));
        card.appendChild(meta);

        const actions = el("div", "actions");
        const button = el("button", "delete-btn", "🗑 Delete Rating");
        button.type = "button";
        button.addEventListener("click", async () => {
            if (!confirm("Is app rating ko delete karna chahte hain?")) return;
            button.disabled = true;
            button.textContent = "Deleting...";
            try {
                const { data: deleted, error: deleteError } = await supabase
                    .from("app_reviews").delete().eq("id", rating.id).select("id");
                if (deleteError) throw deleteError;
                if (!deleted || deleted.length === 0) throw new Error("Rating delete nahi hui. Supabase app_reviews DELETE RLS policy check karein.");
                showStatus("App rating deleted successfully.");
                await loadRatings();
            } catch (e) {
                button.disabled = false;
                button.textContent = "🗑 Delete Rating";
                showStatus("Rating delete failed: " + e.message);
                alert("Rating delete nahi hui: " + e.message);
            }
        });
        actions.appendChild(button);
        card.appendChild(actions);
        list.appendChild(card);
    });
}
loadRatings();

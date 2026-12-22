import { supabase } from "./supabase.js";

const list = document.getElementById("notificationsList");
const statusBox = document.getElementById("notificationStatus");

function showStatus(message) {
    statusBox.textContent = message;
    statusBox.classList.add("show");
}

function formatDate(value) {
    if (!value) return "Date unavailable";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "Date unavailable" : date.toLocaleString();
}

function makeText(tag, className, value) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    element.textContent = value == null || value === "" ? "" : String(value);
    return element;
}

async function loadNotifications() {
    list.innerHTML = '<div class="loading"><i class="fa-solid fa-spinner fa-spin"></i> Loading notifications...</div>';

    const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Load notifications error:", error);
        list.innerHTML = "";
        list.appendChild(makeText("div", "error-state", "Unable to load notifications: " + error.message));
        return;
    }

    list.innerHTML = "";

    if (!data || data.length === 0) {
        list.appendChild(makeText("div", "empty-state", "No notifications found."));
        return;
    }

    data.forEach((item) => {
        const card = makeText("article", "notification-card", "");
        card.appendChild(makeText("h3", "", item.title || "Notification"));
        card.appendChild(makeText("p", "", item.message || "No message"));

        const meta = makeText("div", "notification-meta", "");
        meta.appendChild(makeText("span", "", "Date: " + formatDate(item.created_at)));
        if (item.is_read !== undefined) {
            meta.appendChild(makeText("span", "", item.is_read ? "Read" : "Unread"));
        }
        card.appendChild(meta);

        const actions = makeText("div", "card-actions", "");
        const button = makeText("button", "delete-btn", "🗑 Delete");
        button.type = "button";
        button.addEventListener("click", () => deleteNotification(item.id, button));
        actions.appendChild(button);
        card.appendChild(actions);
        list.appendChild(card);
    });
}

async function deleteNotification(id, button) {
    if (id === undefined || id === null) {
        alert("Notification ID nahi mila.");
        return;
    }
    if (!confirm("Kya aap is notification ko delete karna chahte hain?")) return;

    button.disabled = true;
    button.textContent = "Deleting...";

    try {
        const { data, error } = await supabase
            .from("notifications")
            .delete()
            .eq("id", id)
            .select("id");

        if (error) throw error;
        if (!data || data.length === 0) {
            throw new Error("Notification delete nahi hui. Supabase notifications table ki DELETE RLS Policy check karein.");
        }

        showStatus("Notification deleted successfully.");
        await loadNotifications();
    } catch (error) {
        console.error("Delete notification error:", error);
        button.disabled = false;
        button.textContent = "🗑 Delete";
        showStatus("Delete failed: " + error.message);
        alert("Notification delete nahi hui: " + error.message);
    }
}

loadNotifications();

import { supabase } from "./supabase.js";

// =====================================
// FILOTT ADMIN - SECURE PASSWORD RESET
// =====================================

const form = document.getElementById("adminResetPasswordForm");
const newPassword = document.getElementById("newPassword");
const confirmPassword = document.getElementById("confirmPassword");
const updateButton = document.getElementById("updatePasswordBtn");
const message = document.getElementById("resetMessage");

const ADMIN_EMAIL = "lrgujjars26@gmail.com";
const isAdminReset = new URLSearchParams(window.location.search).get("role") === "admin";

function showMessage(text, type = "error") {
    message.textContent = text;
    message.className = "message " + type;
}

function setLoading(loading) {
    updateButton.disabled = loading;
    updateButton.textContent = loading ? "Updating..." : "Update Password";
}

function setupPasswordToggle(buttonId, input) {
    const button = document.getElementById(buttonId);
    if (!button || !input) return;

    button.addEventListener("click", () => {
        const show = input.type === "password";
        input.type = show ? "text" : "password";
        button.innerHTML = show
            ? '<i class="fa-solid fa-eye-slash"></i>'
            : '<i class="fa-solid fa-eye"></i>';
        button.setAttribute("aria-label", show ? "Hide password" : "Show password");
    });
}

setupPasswordToggle("toggleNewPassword", newPassword);
setupPasswordToggle("toggleConfirmPassword", confirmPassword);

async function verifyAdminRecoverySession() {
    if (!isAdminReset) {
        throw new Error("Invalid Admin password reset link. Please request a new link.");
    }

    const { data, error } = await supabase.auth.getUser();

    if (error || !data.user) {
        throw new Error("Reset link expired or invalid. Please request a new password reset link.");
    }

    if (data.user.email?.toLowerCase() !== ADMIN_EMAIL.toLowerCase()) {
        throw new Error("This reset link is not authorized for the Admin account.");
    }

    return data.user;
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();
    showMessage("");

    if (newPassword.value.length < 8) {
        showMessage("Password must be at least 8 characters long.");
        newPassword.focus();
        return;
    }

    if (newPassword.value !== confirmPassword.value) {
        showMessage("New password and confirm password do not match.");
        confirmPassword.focus();
        return;
    }

    setLoading(true);

    try {
        await verifyAdminRecoverySession();

        const { error } = await supabase.auth.updateUser({
            password: newPassword.value
        });

        if (error) throw error;

        showMessage("Password updated successfully. Redirecting to Admin Login...", "success");

        await supabase.auth.signOut();

        setTimeout(() => {
            window.location.replace("admin-login.html");
        }, 1800);

    } catch (error) {
        console.error("Admin Password Reset Error:", error);
        showMessage(error.message || "Unable to update password. Please try again.");
        setLoading(false);
    }
});

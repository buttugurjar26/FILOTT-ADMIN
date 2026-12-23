import { supabase } from "./supabase.js";

const ADMIN_EMAIL = "lrgujjars26@gmail.com";

document.addEventListener("DOMContentLoaded", () => {
    const loginBtn = document.getElementById("loginBtn");
    if (loginBtn) loginBtn.addEventListener("click", window.adminLogin);
    const forgotBtn = document.getElementById("adminForgotPassword");
    if (forgotBtn) forgotBtn.addEventListener("click", window.adminForgotPassword);
});

window.adminLogin = async function () {
    const emailInput = document.getElementById("adminEmail");
    const passwordInput = document.getElementById("adminPassword");
    const error = document.getElementById("error");
    const email = emailInput.value.trim().toLowerCase();
    const password = passwordInput.value;

    if (error) error.innerText = "";
    if (!email || !password) {
        if (error) error.innerText = "Please enter email and password";
        return;
    }
    if (email !== ADMIN_EMAIL) {
        if (error) {
            error.innerText = "This email is not authorized for Admin login.";
            error.style.color = "red";
        }
        return;
    }

    const loginBtn = document.getElementById("loginBtn");
    if (loginBtn) loginBtn.disabled = true;
    try {
        const { data, error: loginError } = await supabase.auth.signInWithPassword({ email, password });
        if (loginError) throw loginError;
        if (!data.user || !data.session) throw new Error("Login failed");

        const { data: adminRow, error: roleError } = await supabase.from("admin_users")
            .select("user_id").eq("user_id", data.user.id).maybeSingle();
        if (roleError) throw roleError;
        if (!adminRow) throw new Error("Admin access is not enabled. Run the Admin SQL setup first.");

        ["userId", "userName", "userEmail", "isLoggedIn"].forEach(key => localStorage.removeItem(key));
        localStorage.setItem("adminLoggedIn", "true");
        localStorage.setItem("isAdmin", "true");
        window.location.href = "admin.html";
    } catch (err) {
        console.error("Admin Login Error:", err);
        await supabase.auth.signOut({ scope: "local" });
        localStorage.removeItem("adminLoggedIn");
        localStorage.removeItem("isAdmin");
        if (error) {
            error.innerText = err.message || "Invalid Email or Password";
            error.style.color = "red";
        }
    } finally {
        if (loginBtn) loginBtn.disabled = false;
    }
};

window.adminForgotPassword = async function () {
    const emailInput = document.getElementById("adminEmail");
    const email = emailInput.value.trim();
    if (!email) {
        alert("Please enter your Admin email first.");
        emailInput.focus();
        return;
    }
    if (email.toLowerCase() !== ADMIN_EMAIL) {
        alert("This email is not authorized for Admin login.");
        return;
    }
    try {
        const { error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: "https://buttugurjar26.github.io/FILOTT-ADMIN/admin-reset-password.html?role=admin"
        });
        if (error) throw error;
        alert("Password reset link sent. Please check your email.");
    } catch (err) {
        console.error("Admin Reset Error:", err);
        alert("Reset link failed: " + err.message);
    }
};

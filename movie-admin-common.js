import { supabase } from "./supabase.js";

// Shared helpers for both movie management screens.

export async function loadMovieForAdminEdit(movieId) {
    if (!movieId) throw new Error("Movie ID Not Found");
    const { data, error } = await supabase
        .from("movies").select("*").eq("id", movieId).single();
    if (error) throw error;
    if (!data) throw new Error("Movie Not Found");
    return data;
}

export async function updateMovieForAdminEdit(movieId, movieData) {
    if (!movieId) throw new Error("Movie ID Not Found");
    const { error } = await supabase
        .from("movies").update(movieData).eq("id", movieId);
    if (error) throw error;
}

async function verifyMovieDeletion(movieId) {
    const { data, error } = await supabase
        .from("movies").select("id").eq("id", movieId).maybeSingle();
    if (error) throw new Error("Could not verify deletion: " + error.message);
    return data === null;
}

export async function deleteMovieForAdmin(movieId) {
    const { data: sessionData, error: sessionError } =
        await supabase.auth.getSession();
    if (sessionError || !sessionData.session) {
        window.location.href = "admin-login.html";
        throw new Error("Please login again!");
    }

    const { data, error } = await supabase.functions.invoke(
        "admin-delete-movie", { body: { movieId } }
    );

    console.log("Shared Delete Function Response:", data);
    console.log("Shared Delete Function Error:", error);

    let deleted = !error && data?.success === true;
    if (!deleted) deleted = await verifyMovieDeletion(movieId);

    if (!deleted) {
        throw new Error(
            data?.message || error?.message || "Movie still exists in database."
        );
    }
    return true;
}

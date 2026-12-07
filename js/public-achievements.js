// =====================================
// PUBLIC ACHIEVEMENTS AND AWARDS
// =====================================
// Escape HTML to safely display achievement content
function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}
async function loadPublicAchievements() {
    const container = document.getElementById("publicAchievementsList");

    if (!container) return;

    try {
        const { data: achievements, error } = await supabaseClient
            .from("achievements")
            .select("*")
            .eq("status", "published")
            .order("created_at", { ascending: false });

        if (error) throw error;

        if (!achievements || achievements.length === 0) {
            container.innerHTML =
                "<p>No achievements published yet. Check back soon!</p>";
            return;
        }

        container.innerHTML = achievements.map(item => {
            let imageHTML = "";

            if (item.image_path) {
                const { data } = supabaseClient
                    .storage
                    .from("achievements-media")
                    .getPublicUrl(item.image_path);

                imageHTML = `
                    <img src="${data.publicUrl}"
                         alt="Achievement: ${escapeHTML(item.title)}">
                `;
            }

            return `
                <article class="tma-achievement-card">
                    ${imageHTML}

                    <h3>${escapeHTML(item.title)}</h3>

                    <p>${escapeHTML(item.description)}</p>

                    <span>${escapeHTML(item.category)}</span>

                    <small>
                        ${escapeHTML(item.achievement_date || "")}
                    </small>
                </article>
            `;
        }).join("");

    } catch (error) {
        console.error("Public achievements error:", error);

        container.innerHTML =
            "<p>Unable to load achievements at this time.</p>";
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadPublicAchievements();
});
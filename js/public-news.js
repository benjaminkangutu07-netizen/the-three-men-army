
async function loadPublicNews() {
    const newsGrid = document.getElementById("publicNewsGrid");

    if (!newsGrid) return;

    try {
        const { data: news, error } = await supabaseClient
            .from("news")
            .select("id, title, content, created_at")
            .eq("status", "published")
            .order("created_at", { ascending: false });

        if (error) throw error;

        newsGrid.innerHTML = "";

        if (!news || news.length === 0) {
            newsGrid.innerHTML = `
                <p style="color:white; text-align:center; grid-column:1/-1;">
                    No published news updates available yet.
                </p>
            `;
            return;
        }

        news.forEach(item => {
            const card = document.createElement("article");
            card.className = "tma-news-card";

            const date = new Date(item.created_at).toLocaleDateString();

            const banner = document.createElement("div");
            banner.className = "tma-news-banner";
            banner.textContent = "📢";

            const content = document.createElement("div");
            content.className = "tma-news-content";

            const tag = document.createElement("span");
            tag.className = "tma-news-tag";
            tag.textContent = "THREE MEN ARMY • NEWS";

            const heading = document.createElement("h3");
            heading.textContent = item.title;

            const paragraph = document.createElement("p");
            paragraph.textContent = item.content;

            const dateText = document.createElement("small");
            dateText.style.color = "#ffd700";
            dateText.textContent = date;

            content.append(tag, heading, paragraph, dateText);
            card.append(banner, content);
            newsGrid.appendChild(card);
        });

    } catch (error) {
        console.error("Public news loading error:", error);

        newsGrid.innerHTML = `
            <p style="color:white; text-align:center; grid-column:1/-1;">
                Unable to load news updates. Please try again later.
            </p>
        `;
    }
}

document.addEventListener("DOMContentLoaded", loadPublicNews);


/* =========================================
   THREE MEN ARMY
   PUBLIC MEMORIES GALLERY
========================================= */

async function loadPublicMemories() {

    const container = document.getElementById("publicMemoriesList");

    if (!container) return;

    try {

        const { data: memories, error } = await supabaseClient
            .from("memories_gallery")
            .select("id, title, caption, image_path, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        container.innerHTML = "";

        if (!memories || memories.length === 0) {

            container.innerHTML = `
                <p style="color:#000;text-align:center;grid-column:1/-1;">
                    No memories have been uploaded yet.
                </p>
            `;

            return;
        }

        memories.forEach(memory => {

            const imageUrl = supabaseClient
                .storage
                .from("gallery-photos")
                .getPublicUrl(memory.image_path).data.publicUrl;

            const card = document.createElement("article");

            card.style.cssText = `
                background:#151515;
                border:1px solid #6B4E0B;
                border-radius:14px;
                padding:20px;
                text-align:center;
                color:#fff;
            `;

            const image = document.createElement("img");

            image.src = imageUrl;
            image.alt = memory.title;
            image.loading = "lazy";
            image.style.cursor = "pointer";

image.title = "Click to view full photo";

image.addEventListener("click", () => {

    window.open(image.src, "_blank", "noopener");

});
            image.style.cssText = `
                width:190px;
                height:190px;
                max-width:100%;
                object-fit:cover;
                border-radius:50%;
                border:4px solid #D4AF37;
                display:block;
                margin:0 auto 18px;
            `;

            const title = document.createElement("h3");

            title.textContent = memory.title;

            title.style.cssText = `
                color:#D4AF37;
                margin-bottom:10px;
            `;

            const caption = document.createElement("p");

            caption.textContent = memory.caption || "";

            caption.style.cssText = `
                color:#eee;
                line-height:1.7;
            `;

            card.append(image, title, caption);

            container.appendChild(card);

        });

    } catch (error) {

        console.error("Memories Gallery Error:", error);

        container.innerHTML = `
            <p style="color:#000;text-align:center;grid-column:1/-1;">
                Unable to load memories. Please try again later.
            </p>
        `;

    }

}

// Run after the HTML is ready.
if (document.readyState === "loading") {

    document.addEventListener("DOMContentLoaded", loadPublicMemories);

} else {

    loadPublicMemories();

}

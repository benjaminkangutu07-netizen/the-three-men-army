
/* =========================================
   THREE MEN ARMY
   PUBLIC MEMORIES GALLERY
   Loads photos from the Admin Gallery
========================================= */


async function loadPublicMemories() {

    const container = document.getElementById("publicMemoriesList");

    if (!container) return;

    try {

        const { data: photos, error } = await supabaseClient
            .from("gallery")
            .select("id, title, caption, image_url, created_at")
            .order("created_at", { ascending: false });

        if (error) throw error;

        const validPhotos = (photos || []).filter(photo =>
            photo.image_url && photo.image_url.trim() !== ""
        );

        if (!validPhotos.length) {

            container.innerHTML = `
                <p style="color:#000;text-align:center;grid-column:1/-1;">
                    No memories have been uploaded yet.
                </p>
            `;

            return;
        }

        container.innerHTML = "";

        validPhotos.forEach(photo => {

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

            image.src = photo.image_url;
            image.alt = photo.title || "Three Men Army memory";
            image.loading = "lazy";
            image.title = "Click to view full photo";

   
image.style.cssText = `
    width: 200px !important;
    height: 200px !important;
    min-width: 200px;
    max-width: 200px !important;
    aspect-ratio: 1 / 1;
    object-fit: cover;
    border-radius: 50% !important;
    border: 3px solid #D4AF37;
    display: block;
    margin: 0 auto 18px;
    cursor: zoom-in;
    transition: transform 0.3s ease;
`;

image.addEventListener("mouseenter", () => {
    image.style.transform = "scale(1.08)";
});

image.addEventListener("mouseleave", () => {
    image.style.transform = "scale(1)";
});

            image.addEventListener("click", () => {
                window.open(image.src, "_blank", "noopener");
            });

            image.onerror = () => {
                image.style.display = "none";
            };

            const title = document.createElement("h3");

            title.textContent = photo.title || "Our Memories";

            title.style.cssText = `
                color:#D4AF37;
                margin-bottom:10px;
            `;

            const caption = document.createElement("p");

            caption.textContent = photo.caption || "";

            caption.style.cssText = `
                color:#eee;
                line-height:1.7;
            `;

            card.append(image, title, caption);

            container.appendChild(card);

        });

        console.log("Public gallery photos loaded:", validPhotos.length);

    } catch (error) {

        console.error("Public Memories Gallery Error:", error);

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

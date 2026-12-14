
document.addEventListener("DOMContentLoaded", async () => {

    const projectsContainer =
        document.getElementById("publicProjectsList");

    if (!projectsContainer) {
        console.error("Public projects container not found.");
        return;
    }

    try {

        const { data: projects, error } = await supabaseClient
            .from("member_projects")
            .select(`
                id,
                title,
                description,
                technologies,
                image_url,
                project_url,
                created_at
            `)
            .eq("is_published", true)
            .order("created_at", { ascending: false });

        if (error) throw error;

        projectsContainer.replaceChildren();

        if (!projects || projects.length === 0) {
            projectsContainer.innerHTML = `
                <p style="color: white; text-align: center; grid-column: 1 / -1;">
                    No ICT projects have been published yet.
                </p>
            `;
            return;
        }

        projects.forEach(project => {

            const card = document.createElement("div");
            card.className = "ict-card";

            if (project.image_url) {
                const image = document.createElement("img");
                image.src = project.image_url;
                image.alt = project.title || "ICT project";
                image.className = "ict-card-image";
                card.appendChild(image);
            }

            const content = document.createElement("div");
            content.className = "ict-card-content";

            const title = document.createElement("h3");
            title.textContent = project.title || "Untitled Project";
            content.appendChild(title);

            const description = document.createElement("p");
            description.textContent =
                project.description || "No description available.";
            content.appendChild(description);

            if (Array.isArray(project.technologies) &&
                project.technologies.length > 0) {

                const technologies = document.createElement("p");
                technologies.className = "project-technologies";
                technologies.textContent =
                    "Technologies: " + project.technologies.join(", ");

                content.appendChild(technologies);
            }

            if (project.project_url) {
                const link = document.createElement("a");
                link.href = project.project_url;
                link.textContent = "View Project";
                link.target = "_blank";
                link.rel = "noopener noreferrer";
                link.className = "project-link";

                content.appendChild(link);
            }

            card.appendChild(content);
            projectsContainer.appendChild(card);

        });

        console.log("Published ICT projects loaded successfully.");

    } catch (error) {

        console.error("Error loading public ICT projects:", error);

        projectsContainer.textContent =
            "Unable to load ICT projects. Please try again later.";

    }

});

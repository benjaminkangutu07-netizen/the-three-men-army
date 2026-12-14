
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
                created_at,
                team_members(name)
            `)
            .eq("is_published", true)
            .order("created_at", { ascending: false });

        if (error) throw error;

        projectsContainer.replaceChildren();

        if (!projects || projects.length === 0) {
            projectsContainer.textContent =
                "No ICT projects have been published yet.";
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

image.addEventListener("click", () => {
    openGalleryImage(image.src);
});

card.appendChild(image);
            }

            const content = document.createElement("div");
            content.className = "ict-card-content";

            const title = document.createElement("h3");
            title.textContent = project.title || "Untitled Project";
            content.appendChild(title);

            const member = document.createElement("p");
            member.textContent =
                "Member: " +
                (project.team_members?.name || "Member information unavailable");
            content.appendChild(member);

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

            const detailsLink = document.createElement("a");
            detailsLink.href =
                "members/project-details.html?id=" +
                encodeURIComponent(project.id);
            detailsLink.textContent = "View Details";
            detailsLink.className = "project-link";

            content.appendChild(detailsLink);

            if (project.project_url) {
                const projectLink = document.createElement("a");
                projectLink.href = project.project_url;
                projectLink.textContent = "View Project";
                projectLink.target = "_blank";
                projectLink.rel = "noopener noreferrer";
                projectLink.className = "project-link";

                content.appendChild(projectLink);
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

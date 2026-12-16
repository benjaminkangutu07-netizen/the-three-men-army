
document.addEventListener("DOMContentLoaded", async () => {

    const message = document.getElementById("projectMessage");
    const details = document.getElementById("projectDetails");

    try {

        const params = new URLSearchParams(window.location.search);
        const projectId = params.get("id");

        if (!projectId) {
            throw new Error("Project ID is missing.");
        }

        const { data: project, error } = await supabaseClient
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
            .eq("id", projectId)
            .eq("is_published", true)
            .maybeSingle();

        if (error) throw error;

        if (!project) {
            throw new Error("Project not found or not published.");
        }

        document.getElementById("projectTitle").textContent =
            project.title || "Untitled Project";

        document.getElementById("projectMember").textContent =
            "Member: " +
            (project.team_members?.name || "Information unavailable");

        document.getElementById("projectDescription").textContent =
            project.description || "No description available.";

        document.getElementById("projectTechnologies").textContent =
            "Technologies: " +
            (Array.isArray(project.technologies)
                ? project.technologies.join(", ")
                : "Not specified");

        document.getElementById("projectDate").textContent =
            "Date added: " +
            new Date(project.created_at).toLocaleDateString();

        if (project.image_url) {
            const image = document.getElementById("projectImage");
            image.src = project.image_url;
            image.style.display = "block";
        }

        if (project.project_url) {
            const link = document.getElementById("projectUrl");
            link.href = project.project_url;
            link.style.display = "inline-block";
        }

        message.style.display = "none";
        details.style.display = "block";

        console.log("Project details loaded successfully.");

    } catch (error) {

        console.error("Project details error:", error);

        message.textContent = error.message ||
            "Unable to load project details.";

    }

});

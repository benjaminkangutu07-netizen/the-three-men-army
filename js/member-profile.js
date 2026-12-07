
const params = new URLSearchParams(window.location.search);
const memberName = params.get("name");

const profileContainer = document.getElementById("memberProfile");

function escapeProfileHTML(value = "") {
    return String(value).replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

async function loadMemberProfile() {
    try {
        if (!memberName) {
            throw new Error("Member profile was not specified.");
        }

        const { data: members, error } = await supabaseClient
    .from("team_members")
    .select("*")
    .ilike("name", memberName);

if (error) throw error;

const member = members?.[0];

if (!member) {
    throw new Error("No matching member found in Supabase.");
}
await loadMemberProjects(member.id);
        if (error) throw error;

        const skills = Array.isArray(member.skills)
            ? member.skills
            : [];

        const achievements = Array.isArray(member.achievements)
            ? member.achievements
            : [];

        const safeImage = member.image_url &&
            member.image_url.startsWith("https://")
            ? member.image_url
            : "";

        profileContainer.innerHTML = `
            <section class="member-profile-card">

                <div class="member-profile-header">
                    ${
                        safeImage
                        ? `<img
                            src="${escapeProfileHTML(safeImage)}"
                            alt="${escapeProfileHTML(member.name)}"
                            class="member-profile-photo"
                        >`
                        : `<div class="member-profile-placeholder">
                            PROFILE PHOTO
                        </div>`
                    }

                    <h1>${escapeProfileHTML(member.name)}</h1>

                    <p class="member-role">
                        ${escapeProfileHTML(member.role || "THREE MEN ARMY MEMBER")}
                    </p>
                </div>

                <div class="member-profile-section">
                    <h2>ABOUT ME</h2>
                    <p>${escapeProfileHTML(member.bio || "Biography coming soon.")}</p>
                </div>

                <div class="member-profile-section">
                    <h2>MY SKILLS</h2>
                    <div class="profile-tags">
                        ${
                            skills.length
                            ? skills.map(skill =>
                                `<span>${escapeProfileHTML(skill)}</span>`
                            ).join("")
                            : "<p>Skills coming soon.</p>"
                        }
                    </div>
                </div>

                <div class="member-profile-section">
                    <h2>MY ACHIEVEMENTS</h2>
                    <ul>
                        ${
                            achievements.length
                            ? achievements.map(item =>
                                `<li>${escapeProfileHTML(item)}</li>`
                            ).join("")
                            : "<li>Achievements coming soon.</li>"
                        }
                    </ul>
                </div>

            </section>
        `;

    } catch (error) {
        console.error("Profile loading error:", error);

        profileContainer.innerHTML = `
            <div class="profile-error">
                <h2>Profile unavailable</h2>
                <p>This member could not be found. Please check back later.</p>
            </div>
        `;
    }
}

async function loadMemberProjects(memberId) {
    const projectsContainer = document.getElementById("memberProjects");

    if (!projectsContainer) return;

    try {
        const { data: projects, error } = await supabaseClient
            .from("member_projects")
            .select("*")
            .eq("member_id", memberId)
            .order("created_at", { ascending: false });

        if (error) throw error;

        projectsContainer.innerHTML = projects.length
            ? projects.map(project => `
                <article class="member-project-card">

                    ${
                        project.image_url
                        ? `<img
                            src="${escapeProfileHTML(project.image_url)}"
                            alt="${escapeProfileHTML(project.title)}">
                        `
                        : ""
                    }

                    <h3>${escapeProfileHTML(project.title)}</h3>

                    <p>${escapeProfileHTML(project.description || "")}</p>

                    <p>
                        Technologies:
                        ${escapeProfileHTML(
                            Array.isArray(project.technologies)
                                ? project.technologies.join(", ")
                                : ""
                        )}
                    </p>

                    ${
                        project.project_url
                        ? `<a href="${escapeProfileHTML(project.project_url)}"
                             target="_blank"
                             rel="noopener noreferrer">
                             VIEW PROJECT
                           </a>`
                        : ""
                    }

                </article>
            `).join("")
            : "<p>No projects have been added for this member yet.</p>";

    } catch (error) {
        console.error("Member projects loading error:", error);
        projectsContainer.innerHTML = "<p>Projects could not be loaded.</p>";
    }
}

loadMemberProfile();


/* =====================================================
   THREE MEN ARMY - ADMIN DASHBOARD
   Supabase administration
===================================================== */

"use strict";

const db = supabaseClient;

let teamMembersCache = [];
let projectsCache = [];
let galleryCache = [];
let newsCache = [];
let achievementsCache = [];
let eventsCache = [];
let partnersCache = [];
let resourcesCache = [];
let announcementsCache = [];
let feedbackCache = [];
let registrationsCache = [];
let visitorsCache = [];


/* =====================================================
   GENERAL HELPERS
===================================================== */

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[character]);
}

function showMessage(id, message, isError = false) {
    const element = document.getElementById(id);
    if (!element) return;

    element.textContent = message;
    element.style.color = isError ? "#dc2626" : "#15803d";
}

function getValue(id) {
    return document.getElementById(id)?.value?.trim() || "";
}

function setValue(id, value) {
    const element = document.getElementById(id);
    if (element) element.value = value ?? "";
}

function formatDate(value) {
    if (!value) return "Not available";

    return new Date(value).toLocaleDateString();
}

function renderEmpty(container, message) {
    if (container) {
        container.innerHTML = `<p>${escapeHTML(message)}</p>`;
    }
}

async function getRows(table, orderColumn = "created_at") {
    const { data, error } = await db
        .from(table)
        .select("*")
        .order(orderColumn, { ascending: false });

    if (error) {
        console.error(`Error loading ${table}:`, error);
        throw error;
    }

    return data || [];
}

async function updateCount(table, elementId) {
    const element = document.getElementById(elementId);
    if (!element) return;

    const { count, error } = await db
        .from(table)
        .select("*", { count: "exact", head: true });

    if (error) {
        console.error(`Count error for ${table}:`, error);
        element.textContent = "0";
        return;
    }

    element.textContent = count ?? 0;
}


/* =====================================================
   AUTHENTICATION
===================================================== */

async function handleAdminLogin(event) {
    event.preventDefault();

    const email = getValue("adminEmail");
    const password = document.getElementById("adminPassword")?.value || "";
    const button = document.getElementById("loginButton");

    showMessage("loginMessage", "Checking administrator account...");

    if (button) {
        button.disabled = true;
        button.textContent = "Signing in...";
    }

    try {
        const { error: loginError } = await db.auth.signInWithPassword({
            email,
            password
        });

        if (loginError) throw loginError;

        const { data: isAdmin, error: adminError } =
            await db.rpc("is_admin");

        if (adminError) throw adminError;

        if (!isAdmin) {
            await db.auth.signOut();
            throw new Error("This account does not have administrator access.");
        }

        window.location.href = "dashboard.html";

    } catch (error) {
        console.error("Admin login error:", error);
        showMessage("loginMessage", error.message, true);

        if (button) {
            button.disabled = false;
            button.textContent = "Login";
        }
    }
}


async function verifyAdminAccess() {
    try {
        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        if (sessionError) {
            console.error("Session error:", sessionError);
            return false;
        }

        if (!sessionData.session) {
            window.location.href = "login.html";
            return false;
        }

        const { data: isAdmin, error } =
            await db.rpc("is_admin");

        if (error) {
            console.error("Admin verification error:", error);
            alert("Unable to verify administrator access. Check your connection and refresh.");
            return false;
        }

        if (isAdmin !== true) {
            await db.auth.signOut();
            window.location.href = "login.html";
            return false;
        }

        console.log("Administrator verified successfully.");

        await initializeDashboard();

        return true;

    } catch (error) {
        console.error("Administrator verification failed:", error);
        alert("Dashboard verification failed: " + error.message);
        return false;
    }
}


async function adminLogout() {
    const confirmed = confirm("Are you sure you want to sign out?");
    if (!confirmed) return;

    const { error } = await db.auth.signOut();

    if (error) {
        alert("Unable to sign out: " + error.message);
        return;
    }

    window.location.href = "login.html";
}


/* =====================================================
   DASHBOARD INITIALIZATION
===================================================== */

async function initializeDashboard() {
    setupNavigation();
    setupForms();

    await loadDashboardStatistics();

    await Promise.allSettled([
        loadTeamMembers(),
        loadProjects(),
        loadGallery(),
        loadNews(),
        loadAchievements(),
        loadEvents(),
        loadPartnerApplications(),
        loadResources(),
        loadPartnerAnnouncements(),
        loadFeedback(),
        loadEventRegistrations(),
        loadWebsiteAnalytics()
    ]);

    console.log("Admin dashboard initialization completed.");
}


/* =====================================================
   NAVIGATION
===================================================== */

function setupNavigation() {
    const links = document.querySelectorAll(".admin-sidebar nav a");

    links.forEach(link => {
        link.addEventListener("click", event => {
            const target = link.getAttribute("href");

            if (!target || !target.startsWith("#")) return;

            event.preventDefault();

            const sectionId = target.substring(1);
            const section = document.getElementById(sectionId);

            if (!section) return;

            document.querySelectorAll(".admin-section").forEach(item => {
                item.classList.remove("active");
            });

            section.classList.add("active");

            links.forEach(item => item.classList.remove("active"));
            link.classList.add("active");

            history.replaceState(null, "", target);
        });
    });

    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", adminLogout);
    }
}


/* =====================================================
   DASHBOARD STATISTICS
===================================================== */

async function loadDashboardStatistics() {
    await Promise.all([
        updateCount("team_members", "totalTeam"),
        updateCount("ict_projects", "totalProjects"),
        updateCount("gallery", "totalGallery"),
        updateCount("news", "totalNews"),
        updateCount("partner_applications", "totalPartners"),
        updateCount("website_visits", "totalVisits")
    ]);
}


/* =====================================================
   TEAM MEMBERS
===================================================== */
async function loadTeamMembers() {
    const container = document.getElementById("teamContent");
    if (!container) return;

    try {
        teamMembersCache = await getRows("team_members");

        if (!teamMembersCache.length) {
            renderEmpty(container, "No team members found.");
            return;
        }

        container.innerHTML = teamMembersCache.map(member => `
            <div class="management-card">
                <div class="team-member-photo-placeholder">
                    <h3>${escapeHTML(member.name)}</h3>
                </div>

                <p><strong>Role:</strong>
                    ${escapeHTML(member.role || "Not specified")}
                </p>

                <p>${escapeHTML(member.bio || "")}</p>

                <p><strong>Skills:</strong>
                    ${escapeHTML((member.skills || []).join(", "))}
                </p>

                <button class="edit-button"
                    onclick="editTeamMember('${member.id}')">Edit</button>

                <button class="delete-button"
                    onclick="deleteTeamMember('${member.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        console.error("Team members loading error:", error);
        renderEmpty(container, "Unable to load team members.");
    }
}
async function saveTeamMember(event) {
    event.preventDefault();

    const id = getValue("teamMemberId");

    const member = {
        name: getValue("teamName"),
        role: getValue("teamRole"),
        bio: getValue("teamBio"),
        skills: getValue("teamSkills")
            .split(",").map(item => item.trim()).filter(Boolean),
        achievements: getValue("teamAchievements")
            .split(",").map(item => item.trim()).filter(Boolean)
    };

    if (!member.name) {
        showMessage("teamFormMessage", "Enter the member's name.", true);
        return;
    }

    const result = id
        ? await db.from("team_members").update(member).eq("id", id)
        : await db.from("team_members").insert([member]);

    if (result.error) {
        showMessage("teamFormMessage", result.error.message, true);
        return;
    }

    resetTeamForm();
    showMessage("teamFormMessage", "Team member saved successfully.");

    await loadTeamMembers();
    await loadDashboardStatistics();
}


function editTeamMember(id) {
    const member = teamMembersCache.find(item => item.id === id);
    if (!member) return;

    setValue("teamMemberId", member.id);
    setValue("teamName", member.name);
    setValue("teamRole", member.role);
    setValue("teamBio", member.bio);
    setValue("teamSkills", (member.skills || []).join(", "));
    setValue("teamAchievements", (member.achievements || []).join(", "));

    const button = document.getElementById("saveTeamButton");
    if (button) button.textContent = "Update Member";

    document.getElementById("teamForm")?.scrollIntoView({
        behavior: "smooth"
    });
}


function resetTeamForm() {
    document.getElementById("teamForm")?.reset();
    setValue("teamMemberId", "");

    const button = document.getElementById("saveTeamButton");
    if (button) button.textContent = "Save Team Member";
}


async function deleteTeamMember(id) {
    if (!confirm("Delete this team member?")) return;

    const { error } = await db
        .from("team_members")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadTeamMembers();
    await loadDashboardStatistics();
}


/* =====================================================
   ICT PROJECTS
===================================================== */

async function loadProjects() {
    const container = document.getElementById("projectsContent");
    if (!container) return;

    try {
        projectsCache = await getRows("ict_projects");

        if (!projectsCache.length) {
            renderEmpty(container, "No projects found.");
            return;
        }

        container.innerHTML = projectsCache.map(project => `
            <div class="management-card">
                <h3>${escapeHTML(project.title)}</h3>
                <p>${escapeHTML(project.description || "")}</p>
                <p><strong>Technology:</strong>
                    ${escapeHTML(project.technology || "Not specified")}
                </p>
                ${project.project_url ? `
                    <p><a href="${escapeHTML(project.project_url)}"
                       target="_blank" rel="noopener noreferrer">
                       View Project</a></p>
                ` : ""}
                <button class="edit-button"
                    onclick="editProject('${project.id}')">Edit</button>
                <button class="delete-button"
                    onclick="deleteProject('${project.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load projects.");
    }
}


async function saveProject(event) {
    event.preventDefault();

    const id = getValue("projectId");

    const project = {
        title: getValue("projectTitle"),
        description: getValue("projectDescription"),
        technology: getValue("projectTechnologies"),
        project_url: getValue("projectLink")
    };

    if (!project.title) {
        showMessage("projectFormMessage", "Project title is required.", true);
        return;
    }

    const result = id
        ? await db.from("ict_projects").update(project).eq("id", id)
        : await db.from("ict_projects").insert([project]);

    if (result.error) {
        showMessage("projectFormMessage", result.error.message, true);
        return;
    }

    resetProjectForm();
    showMessage("projectFormMessage", "Project saved successfully.");

    await loadProjects();
    await loadDashboardStatistics();
}


function editProject(id) {
    const project = projectsCache.find(item => item.id === id);
    if (!project) return;

    setValue("projectId", project.id);
    setValue("projectTitle", project.title);
    setValue("projectDescription", project.description);
    setValue("projectTechnologies", project.technology);
    setValue("projectLink", project.project_url);

    const heading = document.getElementById("projectFormTitle");
    if (heading) heading.textContent = "Edit ICT Project";

    const button = document.getElementById("saveProjectButton");
    if (button) button.textContent = "Update Project";

    document.getElementById("projectForm")?.scrollIntoView({
        behavior: "smooth"
    });
}


function resetProjectForm() {
    document.getElementById("projectForm")?.reset();
    setValue("projectId", "");

    const heading = document.getElementById("projectFormTitle");
    if (heading) heading.textContent = "Add New ICT Project";

    const button = document.getElementById("saveProjectButton");
    if (button) button.textContent = "Save Project";
}


async function deleteProject(id) {
    if (!confirm("Delete this project?")) return;

    const { error } = await db
        .from("ict_projects")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadProjects();
    await loadDashboardStatistics();
}


/* =====================================================
   GALLERY
===================================================== */

async function loadGallery() {
    const container = document.getElementById("galleryContent");
    if (!container) return;

    try {
        galleryCache = await getRows("gallery");

        if (!galleryCache.length) {
            renderEmpty(container, "No gallery images found.");
            return;
        }

        const validPhotos = galleryCache.filter(item =>
    item.image_url && item.image_url.trim() !== ""
);

if (!validPhotos.length) {
    renderEmpty(container, "No gallery photos available.");
    return;
}

container.innerHTML = validPhotos.map(item => `
    <div class="management-card">
        <img
            src="${escapeHTML(item.image_url)}"
            alt="${escapeHTML(item.title || "Gallery photo")}"
            class="gallery-photo"
            onerror="this.style.display='none'"
        >

        <h3>${escapeHTML(item.title || "Untitled Photo")}</h3>
        <p>${escapeHTML(item.caption || "")}</p>

        <button class="delete-button"
            onclick="deleteGalleryItem('${item.id}')">
            Delete
        </button>
    </div>
`).join("");


    } catch (error) {
        renderEmpty(container, "Unable to load gallery.");
    }
}



async function saveGalleryItem(event) {
    event.preventDefault();

    const fileInput = document.getElementById("galleryImage");
    const file = fileInput.files[0];

    const id = getValue("galleryId");

    const existingItem = galleryCache.find(
        item => item.id === id
    );

    const title = getValue("galleryTitle");
    const caption = getValue("galleryDescription");

    if (!title) {
        showMessage("galleryFormMessage", "Enter a photo title.", true);
        return;
    }

    let imageUrl = existingItem?.image_url || "";

    // Upload a newly selected image
    if (file) {
        if (!file.type.startsWith("image/")) {
            showMessage("galleryFormMessage", "Please select an image file.", true);
            return;
        }

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
        const filePath = `${Date.now()}-${safeName}`;

        const { error: uploadError } = await db.storage
            .from("gallery-photos")
            .upload(filePath, file);

        if (uploadError) {
            showMessage("galleryFormMessage", uploadError.message, true);
            return;
        }

        const { data } = db.storage
            .from("gallery-photos")
            .getPublicUrl(filePath);

        imageUrl = data.publicUrl;
    }

    if (!imageUrl) {
        showMessage("galleryFormMessage", "Please select a photo.", true);
        return;
    }

    const item = {
        title,
        image_url: imageUrl,
        caption
    };

    const result = id
        ? await db.from("gallery").update(item).eq("id", id)
        : await db.from("gallery").insert([item]);

    if (result.error) {
        showMessage("galleryFormMessage", result.error.message, true);
        return;
    }

    document.getElementById("galleryForm").reset();
    setValue("galleryId", "");

    showMessage("galleryFormMessage", "Gallery photo uploaded successfully.");

    await loadGallery();
    await loadDashboardStatistics();
}



async function deleteGalleryItem(id) {
    if (!confirm("Delete this gallery item?")) return;

    const { error } = await db.from("gallery").delete().eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadGallery();
    await loadDashboardStatistics();
}


/* =====================================================
   NEWS
===================================================== */

async function loadNews() {
    const container = document.getElementById("newsContentList");
    if (!container) return;

    try {
        newsCache = await getRows("news");

        if (!newsCache.length) {
            renderEmpty(container, "No news articles found.");
            return;
        }

        container.innerHTML = newsCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.content)}</p>
                <p>Status: ${escapeHTML(item.status || "Draft")}</p>
                <button class="edit-button"
                    onclick="editNews('${item.id}')">Edit</button>
                <button class="delete-button"
                    onclick="deleteNews('${item.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load news.");
    }
}


async function saveNews(event) {
    event.preventDefault();

    const id = getValue("newsId");

    const article = {
        title: getValue("newsTitle"),
        content: getValue("newsContent"),
        status: document.getElementById("newsPublished")?.checked
            ? "published" : "draft"
    };

    if (!article.title || !article.content) {
        showMessage("newsFormMessage", "Complete the title and content.", true);
        return;
    }

    const result = id
        ? await db.from("news").update(article).eq("id", id)
        : await db.from("news").insert([article]);

    if (result.error) {
        showMessage("newsFormMessage", result.error.message, true);
        return;
    }

    document.getElementById("newsForm")?.reset();
    setValue("newsId", "");

    showMessage("newsFormMessage", "News article saved.");
    await loadNews();
    await loadDashboardStatistics();
}


function editNews(id) {
    const item = newsCache.find(row => row.id === id);
    if (!item) return;

    setValue("newsId", item.id);
    setValue("newsTitle", item.title);
    setValue("newsContent", item.content);

    const published = document.getElementById("newsPublished");
    if (published) published.checked = item.status === "published";
}


async function deleteNews(id) {
    if (!confirm("Delete this news article?")) return;

    const { error } = await db.from("news").delete().eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadNews();
    await loadDashboardStatistics();
}


/* =====================================================
   ACHIEVEMENTS
===================================================== */

async function loadAchievements() {
    const container = document.getElementById("achievementsContent");
    if (!container) return;

    try {
        achievementsCache = await getRows("achievements");

        if (!achievementsCache.length) {
            renderEmpty(container, "No achievements found.");
            return;
        }

        container.innerHTML = achievementsCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.description)}</p>
                <p>Category: ${escapeHTML(item.category)}</p>
                <p>Status: ${escapeHTML(item.status)}</p>
                <p>Date: ${formatDate(item.achievement_date)}</p>
                <button class="edit-button"
                    onclick="editAchievement('${item.id}')">Edit</button>
                <button class="delete-button"
                    onclick="deleteAchievement('${item.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load achievements.");
    }
}


async function saveAchievement(event) {
    event.preventDefault();

    const id = getValue("achievementId");

    const achievement = {
        title: getValue("achievementTitle"),
        description: getValue("achievementDescription"),
        category: "General",
        achievement_date: getValue("achievementDate") || null,
        status: "published"
    };

    if (!achievement.title || !achievement.description) {
        showMessage("achievementFormMessage",
            "Complete the title and description.", true);
        return;
    }

    const result = id
        ? await db.from("achievements").update(achievement).eq("id", id)
        : await db.from("achievements").insert([achievement]);

    if (result.error) {
        showMessage("achievementFormMessage", result.error.message, true);
        return;
    }

    document.getElementById("achievementForm")?.reset();
    setValue("achievementId", "");

    showMessage("achievementFormMessage", "Achievement saved.");
    await loadAchievements();
}


function editAchievement(id) {
    const item = achievementsCache.find(row => row.id === id);
    if (!item) return;

    setValue("achievementId", item.id);
    setValue("achievementTitle", item.title);
    setValue("achievementDescription", item.description);
    setValue("achievementDate", item.achievement_date);
}


async function deleteAchievement(id) {
    if (!confirm("Delete this achievement?")) return;

    const { error } = await db.from("achievements").delete().eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadAchievements();
}


/* =====================================================
   EVENTS
===================================================== */

async function loadEvents() {
    const container = document.getElementById("eventsContent");
    if (!container) return;

    try {
        eventsCache = await getRows("events", "event_date");

        if (!eventsCache.length) {
            renderEmpty(container, "No events found.");
            return;
        }

        container.innerHTML = eventsCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.description)}</p>
                <p>Location: ${escapeHTML(item.location || "Not specified")}</p>
                <p>Date: ${formatDate(item.event_date)}</p>
                <p>Category: ${escapeHTML(item.category)}</p>
                <p>Status: ${escapeHTML(item.status)}</p>
                <button class="edit-button"
                    onclick="editEvent('${item.id}')">Edit</button>
                <button class="delete-button"
                    onclick="deleteEvent('${item.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load events.");
    }
}


async function saveEvent(event) {
    event.preventDefault();

    const id = getValue("eventId");

    const eventData = {
        title: getValue("eventTitle"),
        description: getValue("eventDescription"),
        location: getValue("eventLocation") || null,
        event_date: getValue("eventDate"),
        category: getValue("eventCategory") || "General",
        status: "upcoming"
    };

    if (!eventData.title || !eventData.description || !eventData.event_date) {
        showMessage("eventFormMessage",
            "Complete the required event fields.", true);
        return;
    }

    const result = id
        ? await db.from("events").update(eventData).eq("id", id)
        : await db.from("events").insert([eventData]);

    if (result.error) {
        showMessage("eventFormMessage", result.error.message, true);
        return;
    }

    document.getElementById("eventForm")?.reset();
    setValue("eventId", "");

    showMessage("eventFormMessage", "Event saved.");
    await loadEvents();
}


function editEvent(id) {
    const item = eventsCache.find(row => row.id === id);
    if (!item) return;

    setValue("eventId", item.id);
    setValue("eventTitle", item.title);
    setValue("eventDescription", item.description);
    setValue("eventLocation", item.location);
    setValue("eventDate", item.event_date);
    setValue("eventCategory", item.category);
}


async function deleteEvent(id) {
    if (!confirm("Delete this event?")) return;

    const { error } = await db.from("events").delete().eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadEvents();
    await loadEventRegistrations();
}


/* =====================================================
   EVENT REGISTRATIONS
===================================================== */


/* =====================================================
   PARTNER APPLICATIONS
===================================================== */

async function loadPartnerApplications() {
    const container = document.getElementById("partnersContent");
    if (!container) return;

    try {
        partnersCache = await getRows("partner_applications");

        const pending = partnersCache.filter(
            item => item.status === "pending"
        );

        const approved = partnersCache.filter(
            item => item.status === "approved"
        );

        const rejected = partnersCache.filter(
            item => item.status === "rejected"
        );

        document.getElementById("pendingApplications").textContent =
            pending.length;

        document.getElementById("approvedApplications").textContent =
            approved.length;

        document.getElementById("rejectedApplications").textContent =
            rejected.length;

        function renderApplications(items) {
            if (!items.length) {
                return "<p>No applications in this section.</p>";
            }

            return items.map(item => `
                <div class="management-card">
                    <h3>${escapeHTML(item.full_name)}</h3>
                    <p>Email/user ID: ${escapeHTML(item.user_id)}</p>
                    <p>Phone: ${escapeHTML(item.phone || "Not provided")}</p>
                    <p>Institution: ${escapeHTML(item.institution || "Not provided")}</p>
                    <p>Status: ${escapeHTML(item.status)}</p>
                    <p>Applied: ${formatDate(item.created_at)}</p>

                    ${item.status === "pending" ? `
                        <button class="edit-button"
                            onclick="updatePartnerStatus('${item.id}', 'approved')">
                            Approve
                        </button>

                        <button class="delete-button"
                            onclick="updatePartnerStatus('${item.id}', 'rejected')">
                            Reject
                        </button>
                    ` : ""}
                </div>
            `).join("");
        }

        container.innerHTML = `
            <h3>Pending Applications (${pending.length})</h3>
            ${renderApplications(pending)}

            <h3>Approved Applications (${approved.length})</h3>
            ${renderApplications(approved)}

            <h3>Rejected Applications (${rejected.length})</h3>
            ${renderApplications(rejected)}
        `;

    } catch (error) {
        console.error("Partner applications error:", error);
        renderEmpty(container, "Unable to load partner applications.");
    }
}
/* =====================================================
   EVENT REGISTRATIONS
===================================================== */

async function loadEventRegistrations() {
    const container = document.getElementById("eventRegistrationsContent");

    if (!container) return;

    try {
        registrationsCache = await getRows("event_registrations");

        if (!registrationsCache.length) {
            renderEmpty(container, "No event registrations found.");
            return;
        }

        container.innerHTML = registrationsCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.full_name || "Name unavailable")}</h3>
                <p>Email: ${escapeHTML(item.email || "Not provided")}</p>
                <p>Phone: ${escapeHTML(item.phone || "Not provided")}</p>
                <p>Event ID: ${escapeHTML(item.event_id || "Not provided")}</p>
                <p>Registration status: ${escapeHTML(item.status || "Registered")}</p>
                <p>Attendance: ${escapeHTML(item.attendance || "Pending")}</p>
                <p>Registered: ${formatDate(item.created_at)}</p>
            </div>
        `).join("");

        console.log("Event registrations loaded successfully.");

    } catch (error) {
        console.error("Event registrations error:", error);
        renderEmpty(container, "Unable to load event registrations.");
    }
}

async function updatePartnerStatus(id, status) {
    const { error } = await db
        .from("partner_applications")
        .update({ status })
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadPartnerApplications();
    await loadDashboardStatistics();
}


/* =====================================================
   PARTNER RESOURCES
===================================================== */

async function loadResources() {
    const container = document.getElementById("resourcesContent");
    if (!container) return;

    try {
        resourcesCache = await getRows("partner_resources");

        if (!resourcesCache.length) {
            renderEmpty(container, "No resources found.");
            return;
        }

        container.innerHTML = resourcesCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.description || "")}</p>
                <p>File: ${escapeHTML(item.file_name)}</p>
                <p>Status: ${escapeHTML(item.status)}</p>
                <a href="${escapeHTML(item.file_path)}"
                   target="_blank" rel="noopener noreferrer">
                   Open Resource
                </a>
                <button class="edit-button"
                    onclick="editResource('${item.id}')">Edit</button>
                <button class="delete-button"
                    onclick="deleteResource('${item.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load resources.");
    }
}


async function saveResource(event) {
    event.preventDefault();

    const id = getValue("resourceId");
    const path = getValue("resourceUrl");

    const resource = {
        title: getValue("resourceTitle"),
        description: getValue("resourceDescription"),
        file_path: path,
        file_name: path.split("/").pop() || "Resource",
        status: "published"
    };

    if (!resource.title || !resource.file_path) {
        showMessage("resourceFormMessage",
            "Enter a title and resource URL.", true);
        return;
    }

    const result = id
        ? await db.from("partner_resources").update(resource).eq("id", id)
        : await db.from("partner_resources").insert([resource]);

    if (result.error) {
        showMessage("resourceFormMessage", result.error.message, true);
        return;
    }

    document.getElementById("resourceForm")?.reset();
    setValue("resourceId", "");

    showMessage("resourceFormMessage", "Resource saved.");
    await loadResources();
}


function editResource(id) {
    const item = resourcesCache.find(row => row.id === id);
    if (!item) return;

    setValue("resourceId", item.id);
    setValue("resourceTitle", item.title);
    setValue("resourceDescription", item.description);
    setValue("resourceUrl", item.file_path);
}


async function deleteResource(id) {
    if (!confirm("Delete this resource record?")) return;

    const { error } = await db
        .from("partner_resources")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadResources();
}


/* =====================================================
   PARTNER ANNOUNCEMENTS
===================================================== */

async function loadPartnerAnnouncements() {
    const container = document.getElementById("announcementsContent");
    if (!container) return;

    try {
        announcementsCache = await getRows("partner_announcements");

        if (!announcementsCache.length) {
            renderEmpty(container, "No announcements found.");
            return;
        }

        container.innerHTML = announcementsCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.title)}</h3>
                <p>${escapeHTML(item.content)}</p>
                <p>Status: ${escapeHTML(item.status)}</p>
                <button class="edit-button"
                    onclick="editAnnouncement('${item.id}')">Edit</button>
                <button class="delete-button"
                    onclick="deleteAnnouncement('${item.id}')">Delete</button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load announcements.");
    }
}


async function saveAnnouncement(event) {
    event.preventDefault();

    const id = getValue("announcementId");

    const announcement = {
        title: getValue("announcementTitle"),
        content: getValue("announcementContent"),
        status: "published"
    };

    if (!announcement.title || !announcement.content) {
        showMessage("announcementFormMessage",
            "Enter a title and announcement.", true);
        return;
    }

    const result = id
        ? await db.from("partner_announcements")
            .update(announcement).eq("id", id)
        : await db.from("partner_announcements").insert([announcement]);

    if (result.error) {
        showMessage("announcementFormMessage", result.error.message, true);
        return;
    }

    document.getElementById("announcementForm")?.reset();
    setValue("announcementId", "");

    showMessage("announcementFormMessage", "Announcement saved.");
    await loadPartnerAnnouncements();
}


function editAnnouncement(id) {
    const item = announcementsCache.find(row => row.id === id);
    if (!item) return;

    setValue("announcementId", item.id);
    setValue("announcementTitle", item.title);
    setValue("announcementContent", item.content);
}


async function deleteAnnouncement(id) {
    if (!confirm("Delete this announcement?")) return;

    const { error } = await db
        .from("partner_announcements")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadPartnerAnnouncements();
}


/* =====================================================
   FEEDBACK
===================================================== */

async function loadFeedback() {
    const container = document.getElementById("feedbackContent");
    if (!container) return;

    try {
        feedbackCache = await getRows("feedback");

        if (!feedbackCache.length) {
            renderEmpty(container, "No feedback received.");
            return;
        }

        container.innerHTML = feedbackCache.map(item => `
            <div class="management-card">
                <h3>${escapeHTML(item.subject)}</h3>
                <p>From: ${escapeHTML(item.name || "Anonymous")}</p>
                <p>Email: ${escapeHTML(item.email || "Not provided")}</p>
                <p>Category: ${escapeHTML(item.category)}</p>
                <p>${escapeHTML(item.message)}</p>
                <p>Status: ${escapeHTML(item.status)}</p>
                <p>Admin response: ${escapeHTML(item.admin_response || "None")}</p>

                <button class="edit-button"
                    onclick="respondToFeedback('${item.id}')">
                    Respond
                </button>

                <button class="delete-button"
                    onclick="deleteFeedback('${item.id}')">
                    Delete
                </button>
            </div>
        `).join("");

    } catch (error) {
        renderEmpty(container, "Unable to load feedback.");
    }
}


async function respondToFeedback(id) {
    const response = prompt("Enter your response to this feedback:");
    if (response === null) return;

    const { error } = await db
        .from("feedback")
        .update({
            admin_response: response,
            status: "responded"
        })
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadFeedback();
}


async function deleteFeedback(id) {
    if (!confirm("Delete this feedback?")) return;

    const { error } = await db.from("feedback").delete().eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadFeedback();
}


/* =====================================================
   WEBSITE ANALYTICS
===================================================== */

let websiteCharts = {};

async function loadWebsiteAnalytics() {
    const container = document.getElementById("analyticsContent");
    if (!container) return;

    try {
        const { data, error } = await db
            .from("website_visits")
            .select("*")
            .order("visited_at", { ascending: false })
            .limit(10);

        if (error) throw error;

        visitorsCache = data || [];

        container.innerHTML = `
            <div class="analytics-chart">
                <h3>Daily Website Visits (Last 7 Days)</h3>
                <canvas id="dailyWebsiteVisitsChart"></canvas>
            </div>

            <div class="analytics-chart">
                <h3>Monthly Website Visits (Last 6 Months)</h3>
                <canvas id="monthlyWebsiteVisitsChart"></canvas>
            </div>

            <div class="analytics-chart">
                <h3>Annual Website Visits (Last 5 Years)</h3>
                <canvas id="annualWebsiteVisitsChart"></canvas>
            </div>

<h3>Recent Website Visitors</h3>

<p class="visitor-count">
    Showing the latest ${visitorsCache.length} visitors
</p>

<div id="recentWebsiteVisitors" class="visitors-grid">
    ${visitorsCache.length ? visitorsCache.map(item => `
        <div class="visitor-card">

            <h4>Website Visitor</h4>

            <p><strong>Visitor:</strong>
                ${escapeHTML(item.visitor_id)}</p>

            <p><strong>Page:</strong>
                ${escapeHTML(item.page_path || "Unknown")}</p>

            <p><strong>Date:</strong>
                ${formatDate(item.visited_at)}</p>

            <p><strong>Location:</strong>
                ${escapeHTML([
                    item.location_city,
                    item.location_region,
                    item.location_country
                ].filter(Boolean).join(", ") || "Unavailable")}</p>

            <p><strong>Device:</strong>
                ${escapeHTML(item.device_type || "Unavailable")}</p>

            <p><strong>Browser:</strong>
                ${escapeHTML(item.browser || "Unavailable")}</p>

            <button class="delete-button"
                onclick="deleteWebsiteVisit('${item.id}')">
                Delete Visit
            </button>

        </div>
    `).join("") : "<p>No website visits recorded.</p>"}
</div>
        `;

        // Count visits within a date range.
        async function countVisits(start, end) {
            const { count, error } = await db
                .from("website_visits")
                .select("*", { count: "exact", head: true })
                .gte("visited_at", start.toISOString())
                .lt("visited_at", end.toISOString());

            if (error) throw error;
            return count ?? 0;
        }

        // DAILY: LAST 7 DAYS
        const dailyLabels = [];
        const dailyCounts = [];

        for (let i = 6; i >= 0; i--) {
            const start = new Date();
            start.setHours(0, 0, 0, 0);
            start.setDate(start.getDate() - i);

            const end = new Date(start);
            end.setDate(end.getDate() + 1);

            dailyLabels.push(
                start.toLocaleDateString("en-KE")
            );

            dailyCounts.push(await countVisits(start, end));
        }

        // MONTHLY: LAST 6 MONTHS
        const monthlyLabels = [];
        const monthlyCounts = [];

        for (let i = 5; i >= 0; i--) {
            const start = new Date();
            start.setDate(1);
            start.setHours(0, 0, 0, 0);
            start.setMonth(start.getMonth() - i);

            const end = new Date(start);
            end.setMonth(end.getMonth() + 1);

            monthlyLabels.push(
                start.toLocaleDateString("en", {
                    month: "short",
                    year: "numeric"
                })
            );

            monthlyCounts.push(await countVisits(start, end));
        }

        // ANNUAL: LAST 5 YEARS
        const annualLabels = [];
        const annualCounts = [];

        const currentYear = new Date().getFullYear();

        for (let i = 4; i >= 0; i--) {
            const year = currentYear - i;

            const start = new Date(year, 0, 1);
            const end = new Date(year + 1, 0, 1);

            annualLabels.push(String(year));
            annualCounts.push(await countVisits(start, end));
        }

        // DESTROY OLD CHARTS BEFORE REDRAWING
        Object.values(websiteCharts).forEach(chart => chart.destroy());
        websiteCharts = {};

     
// SHARED PREMIUM CHART OPTIONS
const premiumChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
        intersect: false,
        mode: "index"
    },
    animation: {
        duration: 1200,
        easing: "easeOutQuart"
    },
    plugins: {
        legend: {
            display: true,
            labels: {
                color: "#061a40",
                font: {
                    size: 13,
                    weight: "bold"
                },
                usePointStyle: true,
                padding: 20
            }
        },
        tooltip: {
            backgroundColor: "#061a40",
            titleColor: "#FFD700",
            bodyColor: "#FFFFFF",
            borderColor: "#D4AF37",
            borderWidth: 1,
            padding: 14,
            cornerRadius: 10,
            displayColors: true,
            callbacks: {
                label: function(context) {
                    return context.dataset.label + ": " +
                        Number(context.parsed.y).toLocaleString() +
                        " visits";
                }
            }
        }
    },
    scales: {
        x: {
            grid: {
                display: false
            },
            ticks: {
                color: "#334155",
                font: {
                    weight: "600"
                }
            },
            border: {
                display: false
            }
        },
        y: {
            beginAtZero: true,
            grid: {
                color: "rgba(6, 26, 64, 0.08)"
            },
            ticks: {
                color: "#334155",
                precision: 0
            },
            border: {
                display: false
            }
        }
    }
};

// DAILY CHART
const dailyCanvas = document.getElementById("dailyWebsiteVisitsChart");
const dailyCtx = dailyCanvas.getContext("2d");

const dailyGradient = dailyCtx.createLinearGradient(0, 0, 0, 280);
dailyGradient.addColorStop(0, "rgba(8, 121, 201, 0.35)");
dailyGradient.addColorStop(1, "rgba(8, 121, 201, 0.02)");

websiteCharts.daily = new Chart(dailyCanvas, {
    type: "line",
    data: {
        labels: dailyLabels,
        datasets: [{
            label: "Daily Visits",
            data: dailyCounts,
            borderColor: "#0879C9",
            backgroundColor: dailyGradient,
            fill: true,
            tension: 0.4,
            borderWidth: 4,
            pointRadius: 5,
            pointHoverRadius: 9,
            pointBackgroundColor: "#D4AF37",
            pointBorderColor: "#FFFFFF",
            pointBorderWidth: 2
        }]
    },
    options: premiumChartOptions
});

// MONTHLY CHART
websiteCharts.monthly = new Chart(
    document.getElementById("monthlyWebsiteVisitsChart"),
    {
        type: "bar",
        data: {
            labels: monthlyLabels,
            datasets: [{
                label: "Monthly Visits",
                data: monthlyCounts,
                backgroundColor: "#0879C9",
                hoverBackgroundColor: "#D4AF37",
                borderRadius: 10,
                borderSkipped: false,
                barPercentage: 0.65,
                maxBarThickness: 55
            }]
        },
        options: premiumChartOptions
    }
);

// ANNUAL CHART
websiteCharts.annual = new Chart(
    document.getElementById("annualWebsiteVisitsChart"),
    {
        type: "bar",
        data: {
            labels: annualLabels,
            datasets: [{
                label: "Annual Visits",
                data: annualCounts,
                backgroundColor: "#D4AF37",
                hoverBackgroundColor: "#0879C9",
                borderRadius: 10,
                borderSkipped: false,
                barPercentage: 0.55,
                maxBarThickness: 65
            }]
        },
        options: premiumChartOptions
    }
);

console.log("Premium analytics charts loaded successfully.");


        console.log("Daily, monthly and annual analytics loaded.");

    } catch (error) {
        console.error("Analytics error:", error);
        renderEmpty(container, "Unable to load website analytics.");
    }
}


async function loadRecentWebsiteVisitors() {
    const container = document.getElementById("recentWebsiteVisitors");
    if (!container) return;

    try {
        const { data, error } = await db
            .from("website_visits")
            .select("*")
            .order("visited_at", { ascending: false })
            .limit(10);

        if (error) throw error;

        visitorsCache = data || [];

        container.innerHTML = visitorsCache.length
            ? visitorsCache.map(item => `
                <div class="visitor-card">
                    <h4>Website Visitor</h4>
                    <p><strong>Visitor:</strong> ${escapeHTML(item.visitor_id)}</p>
                    <p><strong>Page:</strong> ${escapeHTML(item.page_path || "Unknown")}</p>
                    <p><strong>Date:</strong> ${formatDate(item.visited_at)}</p>
                    <p><strong>Location:</strong> ${escapeHTML([
                        item.location_city,
                        item.location_region,
                        item.location_country
                    ].filter(Boolean).join(", ") || "Unavailable")}</p>
                    <p><strong>Device:</strong> ${escapeHTML(item.device_type || "Unavailable")}</p>
                    <p><strong>Browser:</strong> ${escapeHTML(item.browser || "Unavailable")}</p>
                    <button class="delete-button"
                        onclick="deleteWebsiteVisit('${item.id}')">
                        Delete Visit
                    </button>
                                </div>
            `).join("")
            : "<p>No website visits recorded.</p>";

        const countLabel = document.querySelector(".visitor-count");

        if (countLabel) {
            countLabel.textContent =
                `Showing the latest ${visitorsCache.length} visitors`;
        }

    } catch (error) {
        console.error("Recent visitors refresh error:", error);
    }
}



async function deleteWebsiteVisit(id) {
    if (!confirm("Delete this website visit record?")) return;

    const { error } = await db
        .from("website_visits")
        .delete()
        .eq("id", id);

    if (error) {
        alert(error.message);
        return;
    }

    await loadWebsiteAnalytics();
    await loadDashboardStatistics();
}


/* =====================================================
   FORM EVENT LISTENERS
===================================================== */

function setupForms() {
    const forms = [
        ["teamForm", saveTeamMember],
        ["projectForm", saveProject],
        ["galleryForm", saveGalleryItem],
        ["newsForm", saveNews],
        ["achievementForm", saveAchievement],
        ["eventForm", saveEvent],
        ["resourceForm", saveResource],
        ["announcementForm", saveAnnouncement]
    ];

    forms.forEach(([id, handler]) => {
        const form = document.getElementById(id);

        if (form) {
            form.addEventListener("submit", handler);
        }
   });

    const cancelTeam = document.getElementById("cancelTeamEdit");
    if (cancelTeam) cancelTeam.addEventListener("click", resetTeamForm);

    const cancelProject = document.getElementById("cancelProjectEdit");
    if (cancelProject) cancelProject.addEventListener("click", resetProjectForm);
}


/* =====================================================
   START APPLICATION
===================================================== */

document.addEventListener("DOMContentLoaded", async () => {

    if (!db) {
        console.error("Supabase client is unavailable. Check supabase-config.js.");
        return;
    }

    const loginForm = document.getElementById("adminLoginForm");

    if (loginForm) {
        loginForm.addEventListener("submit", handleAdminLogin);
    }

    const dashboardPage =
        document.getElementById("totalTeam") ||
        document.querySelector(".admin-sidebar");

    if (dashboardPage) {
        await verifyAdminAccess();
        // Automatically refresh recent website visitors every 30 seconds
setInterval(async () => {
    const analyticsSection = document.getElementById("analytics");

    if (
        analyticsSection &&
        analyticsSection.classList.contains("active")
    ) {
        await loadRecentWebsiteVisitors();
    }
}, 30000);
    }

});

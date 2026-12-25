/* =====================================================
   THREE MEN ARMY — ADMIN DASHBOARD
===================================================== */

(() => {
    "use strict";

    const db = window.supabaseClient;
    const $ = id => document.getElementById(id);

    if (!db) {
        console.error("Supabase client not initialized.");
        return;
    }

    const escapeHTML = value =>
        String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        })[char]);

    function showMessage(text, color = "#16a34a") {
        const box = $("adminMessage") || $("loginMessage");

        if (box) {
            box.textContent = text;
            box.style.color = color;
        }

        console.log(text);
    }

    function showError(error, container) {
        console.error(error);

        if (container) {
            container.innerHTML =
                `<p class="error-message">${escapeHTML(error.message)}</p>`;
        } else {
            showMessage(error.message || "An error occurred.", "#dc2626");
        }
    }

    async function verifyAdmin() {
        const { data, error } = await db.auth.getSession();

        if (error) throw error;

        if (!data.session) {
            location.href = "login.html";
            return false;
        }

        const { data: admin, error: adminError } =
            await db.rpc("is_admin");

        if (adminError) throw adminError;

        if (!admin) {
            await db.auth.signOut();
            location.href = "login.html";
            return false;
        }

        return true;
    }

    async function logout() {
        await db.auth.signOut();
        location.href = "login.html";
    }

    async function getRows(table, column = "created_at") {
        let query = db.from(table).select("*");

        if (column) {
            query = query.order(column, { ascending: false });
        }

        const { data, error } = await query;

        if (error) throw error;

        return data || [];
    }

    async function countRows(table) {
        const { count, error } = await db
            .from(table)
            .select("*", { count: "exact", head: true });

        if (error) throw error;

        return count || 0;
    }

    async function updateStats() {
        const stats = {
            totalTeam: "team_members",
            totalProjects: "member_projects",
            totalGallery: "member_gallery",
            totalNews: "news",
            totalPartners: "partner_applications",
            totalVisits: "website_visits"
        };

        for (const [id, table] of Object.entries(stats)) {
            if (!$ (id)) continue;

            try {
                $(id).textContent = await countRows(table);
            } catch (error) {
                $(id).textContent = "—";
                console.error(error);
            }
        }
    }

    async function loadTeam() {
        const box = $("teamContent");
        if (!box) return;

        const rows = await getRows("team_members");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.name)}</h3>
                <p>${escapeHTML(row.role)}</p>
                <p>${escapeHTML(row.bio)}</p>
                <p>Skills: ${escapeHTML(row.skills || "")}</p>
                <p>Achievements: ${escapeHTML(row.achievements || "")}</p>

                <button data-edit-team="${row.id}">Edit</button>
                <button data-delete-team="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadProjects() {
        const box = $("projectsContent");
        if (!box) return;

        const rows = await getRows("member_projects");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.title)}</h3>
                <p>${escapeHTML(row.description)}</p>
                <p>${escapeHTML(row.technologies || "")}</p>
                <a href="${escapeHTML(row.project_url || "#")}" target="_blank">
                    View Project
                </a>
                <button data-delete-project="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadGallery() {
        const box = $("galleryContent");
        if (!box) return;

        const rows = await getRows("member_gallery");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <img src="${escapeHTML(row.image_url || "")}" alt="Gallery image">
                <h3>${escapeHTML(row.caption || row.title || "Photo")}</h3>
                <button data-delete-gallery="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadNews() {
        const box = $("newsContentList");
        if (!box) return;

        const rows = await getRows("news");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.title)}</h3>
                <p>${escapeHTML(row.content)}</p>
                <button data-delete-news="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadAchievements() {
        const box = $("achievementsContent");
        if (!box) return;

        const rows = await getRows("achievements");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.title)}</h3>
                <p>${escapeHTML(row.description)}</p>
                <p>${escapeHTML(row.date || "")}</p>
                <button data-delete-achievement="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadEvents() {
        const box = $("eventsContent");
        if (!box) return;

        const rows = await getRows("events", "event_date");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.title)}</h3>
                <p>${escapeHTML(row.description)}</p>
                <p>Date: ${escapeHTML(row.event_date)}</p>
                <p>Location: ${escapeHTML(row.location)}</p>
                <p>Category: ${escapeHTML(row.category)}</p>
                <p>Status: ${escapeHTML(row.status)}</p>
                <button data-delete-event="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadEventRegistrations() {
        const box = $("eventRegistrationsContent");
        if (!box) return;

        const { data: registrations, error } = await db
            .from("event_registrations")
            .select(`
                id,
                event_id,
                user_id,
                registered_at,
                status,
                attendance_status,
                attendee_name,
                attendee_email
            `)
            .order("registered_at", { ascending: false });

        if (error) throw error;

        const eventIds = [...new Set(
            registrations.map(row => row.event_id).filter(Boolean)
        )];

        let events = [];

        if (eventIds.length) {
            const result = await db
                .from("events")
                .select("id,title,event_date,location")
                .in("id", eventIds);

            if (result.error) throw result.error;

            events = result.data || [];
        }

        const eventLookup = {};
        events.forEach(event => eventLookup[event.id] = event);

        box.innerHTML = registrations.length
            ? registrations.map(row => {
                const event = eventLookup[row.event_id] || {};

                return `
                    <article class="record-card">
                        <h3>${escapeHTML(row.attendee_name || "Name unavailable")}</h3>

                        <p>Email: ${escapeHTML(row.attendee_email || "Not provided")}</p>
                        <p>Event: ${escapeHTML(event.title || "Unknown event")}</p>
                        <p>Date: ${escapeHTML(event.event_date || "")}</p>
                        <p>Location: ${escapeHTML(event.location || "")}</p>
                        <p>Registration: ${escapeHTML(row.status || "registered")}</p>
                        <p>Attendance: ${escapeHTML(row.attendance_status || "pending")}</p>
                        <p>Registered: ${escapeHTML(
                            row.registered_at
                                ? new Date(row.registered_at).toLocaleString()
                                : ""
                        )}</p>

                        <button data-attendance="attended" data-registration="${row.id}">
                            Mark Attended
                        </button>

                        <button data-attendance="absent" data-registration="${row.id}">
                            Mark Absent
                        </button>

                        <button data-attendance="pending" data-registration="${row.id}">
                            Reset Attendance
                        </button>
                    </article>
                `;
            }).join("")
            : "<p>No event registrations found.</p>";
    }

    async function loadPartners() {
        const box = $("partnersContent");
        if (!box) return;

        const rows = await getRows("partner_applications");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.full_name || row.name || "Applicant")}</h3>
                <p>${escapeHTML(row.email || "")}</p>
                <p>Status: ${escapeHTML(row.status || "pending")}</p>
                <button data-partner-status="approved" data-partner-id="${row.id}">
                    Approve
                </button>
                <button data-partner-status="rejected" data-partner-id="${row.id}">
                    Reject
                </button>
            </article>
        `).join("");
    }

    async function loadResources() {
        const box = $("resourcesContent");
        if (!box) return;

        const rows = await getRows("shared_resources");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.title)}</h3>
                <p>${escapeHTML(row.description)}</p>
                <a href="${escapeHTML(row.url || "#")}" target="_blank">Open Resource</a>
                <button data-delete-resource="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadAnnouncements() {
        const box = $("announcementsContent");
        if (!box) return;

        const rows = await getRows("announcements");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.title)}</h3>
                <p>${escapeHTML(row.content)}</p>
                <button data-delete-announcement="${row.id}">Delete</button>
            </article>
        `).join("");
    }

    async function loadFeedback() {
        const box = $("feedbackContent");
        if (!box) return;

        const rows = await getRows("feedback");

        box.innerHTML = rows.map(row => `
            <article class="record-card">
                <h3>${escapeHTML(row.name || row.subject || "Feedback")}</h3>
                <p>${escapeHTML(row.email || "")}</p>
                <p>${escapeHTML(row.message || row.content || "")}</p>
            </article>
        `).join("");
    }

    async function refreshAll() {
        const tasks = [
            loadTeam(),
            loadProjects(),
            loadGallery(),
            loadNews(),
            loadAchievements(),
            loadEvents(),
            loadEventRegistrations(),
            loadPartners(),
            loadResources(),
            loadAnnouncements(),
            loadFeedback(),
            updateStats()
        ];

        const results = await Promise.allSettled(tasks);

        results.forEach(result => {
            if (result.status === "rejected") {
                console.error(result.reason);
            }
        });
    }

    async function saveForm(formId, table, fields, idField) {
        const form = $(formId);
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {};

                fields.forEach(([column, elementId]) => {
                    const element = $(elementId);
                    if (element) record[column] = element.value.trim();
                });

                const id = $(idField)?.value;

                const result = id
                    ? await db.from(table).update(record).eq("id", id)
                    : await db.from(table).insert(record);

                if (result.error) throw result.error;

                form.reset();
                showMessage("Record saved successfully.");

                await refreshAll();

            } catch (error) {
                showError(error);
            }
        });
    }

    async function setupForms() {
        await saveForm("teamForm", "team_members", [
            ["name", "teamName"],
            ["role", "teamRole"],
            ["bio", "teamBio"],
            ["skills", "teamSkills"],
            ["achievements", "teamAchievements"]
        ], "teamMemberId");

        await saveForm("projectForm", "member_projects", [
            ["title", "projectTitle"],
            ["description", "projectDescription"],
            ["technologies", "projectTechnologies"],
            ["project_url", "projectLink"]
        ], "projectId");

        await saveForm("achievementForm", "achievements", [
            ["title", "achievementTitle"],
            ["description", "achievementDescription"],
            ["date", "achievementDate"]
        ], "achievementId");

        await saveForm("resourceForm", "shared_resources", [
            ["title", "resourceTitle"],
            ["description", "resourceDescription"],
            ["url", "resourceUrl"]
        ], "resourceId");

        await saveForm("announcementForm", "announcements", [
            ["title", "announcementTitle"],
            ["content", "announcementContent"]
        ], "announcementId");

        $("eventForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {
                    title: $("eventTitle").value.trim(),
                    description: $("eventDescription").value.trim(),
                    location: $("eventLocation").value.trim(),
                    event_date: $("eventDate").value,
                    category: $("eventCategory").value,
                    status: "published"
                };

                const id = $("eventId").value;

                const result = id
                    ? await db.from("events").update(record).eq("id", id)
                    : await db.from("events").insert(record);

                if (result.error) throw result.error;

                event.target.reset();
                showMessage("Event saved successfully.");
                await refreshAll();

            } catch (error) {
                showError(error);
            }
        });
    }

    document.addEventListener("click", async event => {
        const button = event.target.closest("button");
        if (!button) return;

        try {
            if (button.dataset.deleteTeam) {
                await db.from("team_members").delete().eq("id", button.dataset.deleteTeam);
            } else if (button.dataset.deleteProject) {
                await db.from("member_projects").delete().eq("id", button.dataset.deleteProject);
            } else if (button.dataset.deleteGallery) {
                await db.from("member_gallery").delete().eq("id", button.dataset.deleteGallery);
            } else if (button.dataset.deleteNews) {
                await db.from("news").delete().eq("id", button.dataset.deleteNews);
            } else if (button.dataset.deleteEvent) {
                await db.from("events").delete().eq("id", button.dataset.deleteEvent);
            } else if (button.dataset.deleteAchievement) {
                await db.from("achievements").delete().eq("id", button.dataset.deleteAchievement);
            } else if (button.dataset.deleteResource) {
                await db.from("shared_resources").delete().eq("id", button.dataset.deleteResource);
            } else if (button.dataset.deleteAnnouncement) {
                await db.from("announcements").delete().eq("id", button.dataset.deleteAnnouncement);
            } else if (button.dataset.partnerId) {
                await db.from("partner_applications")
                    .update({ status: button.dataset.partnerStatus })
                    .eq("id", button.dataset.partnerId);
            } else if (button.dataset.registration) {
                await db.from("event_registrations")
                    .update({ attendance_status: button.dataset.attendance })
                    .eq("id", button.dataset.registration);
            }

            await refreshAll();

        } catch (error) {
            showError(error);
        }
    });

    document.addEventListener("DOMContentLoaded", async () => {
        try {
            const allowed = await verifyAdmin();
            if (!allowed) return;

            $("logoutButton")?.addEventListener("click", logout);

            await setupForms();
            await refreshAll();

            showMessage("Supabase connected successfully.");

        } catch (error) {
            showError(error);
        }
    });

    window.refreshAdminDashboard = refreshAll;

})();
// ======================================
// FIX ADMIN DASHBOARD SIDEBAR NAVIGATION
// ======================================

document.addEventListener("DOMContentLoaded", function () {

    const sidebarLinks = document.querySelectorAll(
        ".sidebar a[href^='#'], nav a[href^='#']"
    );

    const dashboardSections = document.querySelectorAll(
        "section[id], div[id]"
    );

    function showDashboardSection(sectionId) {

        dashboardSections.forEach(function (section) {

            if (
                section.classList.contains("content-section") ||
                section.classList.contains("dashboard-section")
            ) {
                section.style.display =
                    section.id === sectionId ? "block" : "none";
            }

        });

        sidebarLinks.forEach(function (link) {

            link.classList.toggle(
                "active",
                link.getAttribute("href") === "#" + sectionId
            );

        });

    }

    sidebarLinks.forEach(function (link) {

        link.addEventListener("click", function (event) {

            const sectionId = link.getAttribute("href").substring(1);

            const target = document.getElementById(sectionId);

            if (target) {
                event.preventDefault();
                showDashboardSection(sectionId);
                history.replaceState(null, "", "#" + sectionId);
            }

        });

    });

});

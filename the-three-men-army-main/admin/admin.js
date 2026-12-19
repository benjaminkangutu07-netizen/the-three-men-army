
/* =========================================================
   THREE MEN ARMY — ADMIN DASHBOARD
   Rebuilt recovery version
   ========================================================= */

(() => {
    "use strict";

    const db = window.supabaseClient;
    const $ = (id) => document.getElementById(id);

    let teamCache = [];
    let projectCache = [];
    let galleryCache = [];
    let eventCache = [];
    let registrationCache = [];

    const escapeHTML = (value) => String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[ch]);

    const message = (text, color = "#d4af37") => {
        const target = $("adminMessage") || $("loginMessage");

        if (target) {
            target.textContent = text;
            target.style.color = color;
        }

        console.log("[THREE MEN ARMY ADMIN]", text);
    };

    const showError = (error, target) => {
        console.error("[THREE MEN ARMY ADMIN]", error);

        const msg = error?.message ||
            error?.details ||
            "An unexpected error occurred.";

        if (target) {
            target.innerHTML = `<p class="error-message">${escapeHTML(msg)}</p>`;
        } else {
            message(msg, "#dc2626");
        }
    };

    const setText = (ids, value) => {
        ids.forEach(id => {
            const node = $(id);
            if (node) node.textContent = String(value ?? 0);
        });
    };

    async function countRows(table) {
        const { count, error } = await db
            .from(table)
            .select("*", { count: "exact", head: true });

        if (error) throw error;

        return count ?? 0;
    }

    async function fetchRows(table, orderColumn = "created_at") {
        let query = db.from(table).select("*");

        if (orderColumn) {
            query = query.order(orderColumn, { ascending: false });
        }

        const { data, error } = await query;

        if (error) throw error;

        return data || [];
    }

    async function verifyAdmin() {
        const { data: sessionData, error: sessionError } =
            await db.auth.getSession();

        if (sessionError) throw sessionError;

        if (!sessionData.session) {
            window.location.replace("login.html");
            return false;
        }

        const { data: isAdmin, error: adminError } =
            await db.rpc("is_admin");

        if (adminError) throw adminError;

        if (!isAdmin) {
            await db.auth.signOut();
            window.location.replace("login.html");
            return false;
        }

        console.info("Administrator verified successfully.");

        return true;
    }

    async function handleLogin(event) {
        event.preventDefault();

        const emailInput = $("adminEmail") || $("email");
        const passwordInput = $("adminPassword") || $("password");
        const button = $("loginButton");

        if (!emailInput || !passwordInput) {
            message("Login form fields were not found.", "#dc2626");
            return;
        }

        if (button) {
            button.disabled = true;
            button.textContent = "SIGNING IN...";
        }

        try {
            const { data, error } = await db.auth.signInWithPassword({
                email: emailInput.value.trim(),
                password: passwordInput.value
            });

            if (error) throw error;

            if (!data.session) {
                throw new Error("A login session was not created.");
            }

            const { data: isAdmin, error: adminError } =
                await db.rpc("is_admin");

            if (adminError) throw adminError;

            if (!isAdmin) {
                await db.auth.signOut();

                throw new Error(
                    "Access denied. This account is not an administrator."
                );
            }

            message("Login successful. Opening dashboard...", "#16a34a");

            window.location.href = "dashboard.html";

        } catch (error) {
            showError(error);

        } finally {
            if (button) {
                button.disabled = false;
                button.textContent = "SIGN IN";
            }
        }
    }

    async function adminLogout() {
        try {
            const { error } = await db.auth.signOut();

            if (error) throw error;

            window.location.replace("login.html");

        } catch (error) {
            showError(error);
            alert(error.message || "Unable to sign out.");
        }
    }

    /* =========================
       DASHBOARD STATISTICS
    ========================= */

    async function loadDashboardStatistics() {
        const metrics = [
            {
                table: "team_members",
                ids: ["teamCount", "totalTeam", "totalTeamMembers"]
            },
            {
                table: "member_projects",
                ids: ["projectCount", "totalProjects", "ictProjectsCount"]
            },
            {
                table: "member_gallery",
                ids: ["galleryCount", "totalGallery", "totalGalleryPhotos"]
            },
            {
                table: "news",
                ids: ["newsCount", "totalNews", "publishedNewsCount"]
            },
            {
                table: "partner_applications",
                ids: ["partnerCount", "totalPartners", "partnerApplicationsCount"]
            },
            {
                table: "website_visits",
                ids: ["visitCount", "totalVisits", "totalWebsiteVisits"]
            }
        ];

        await Promise.all(metrics.map(async metric => {
            const existing = metric.ids.some(id => $(id));

            if (!existing) return;

            try {
                const count = await countRows(metric.table);
                setText(metric.ids, count);

            } catch (error) {
                console.error(
                    `Could not count ${metric.table}:`,
                    error
                );

                metric.ids.forEach(id => {
                    if ($(id)) $(id).textContent = "—";
                });
            }
        }));
    }

    /* =========================
       NAVIGATION
    ========================= */

    function setupNavigation() {
        const sidebar = $("sidebar");
        const menuButton = $("menuButton");

        menuButton?.addEventListener("click", () => {
            sidebar?.classList.toggle("open");
        });

        document.querySelectorAll(
            ".sidebar-nav a, .nav-link, .admin-sidebar nav a"
        ).forEach(link => {

            link.addEventListener("click", event => {
                const href = link.getAttribute("href") || "";

                if (!href.startsWith("#")) return;

                const section = $(href.slice(1));

                if (!section) return;

                event.preventDefault();

                document.querySelectorAll(
                    ".dashboard-section, .admin-section"
                ).forEach(item => {
                    item.classList.remove("active");
                });

                section.classList.add("active");

                document.querySelectorAll(
                    ".nav-link, .sidebar-nav a"
                ).forEach(item => {
                    item.classList.toggle("active", item === link);
                });

                sidebar?.classList.remove("open");

                section.scrollIntoView({
                    behavior: "smooth",
                    block: "start"
                });
            });
        });

        $("logoutButton")?.addEventListener("click", adminLogout);
    }

    /* =========================
       IMAGE UPLOAD
    ========================= */

    async function uploadFile(bucket, file, folder) {
        if (!file) return null;

        const allowed = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowed.includes(file.type)) {
            throw new Error("Choose a JPG, PNG or WebP image.");
        }

        if (file.size > 2 * 1024 * 1024) {
            throw new Error("Image must not exceed 2 MB.");
        }

        const ext = file.name.split(".").pop().toLowerCase();

        const path = `${folder}/${crypto.randomUUID()}.${ext}`;

        const { error } = await db.storage
            .from(bucket)
            .upload(path, file, {
                cacheControl: "3600",
                upsert: false,
                contentType: file.type
            });

        if (error) throw error;

        const { data } = db.storage
            .from(bucket)
            .getPublicUrl(path);

        return data.publicUrl;
    }

    /* =========================
       REFRESH DASHBOARD
    ========================= */

    async function refreshAll() {
        await Promise.allSettled([
            loadTeam(),
            loadProjects(),
            loadGallery(),
            loadNews(),
            loadEvents(),
            loadEventRegistrations(),
            loadPartnerApplications(),
            loadPartnerAnnouncements(),
            loadFeedback(),
            loadAchievements(),
            loadDashboardStatistics()
        ]);
    }

    /* =========================
       TEAM MEMBERS
    ========================= */

    async function loadTeam() {
        const container = $("teamList") || $("teamContent");

        if (!container) return;

        try {
            teamCache = await fetchRows("team_members");

            container.innerHTML = teamCache.length
                ? teamCache.map(member => `
                    <article class="record-card">

                        ${member.image_url
                            ? `<img class="team-photo"
                                src="${escapeHTML(member.image_url)}"
                                alt="${escapeHTML(member.name)}">`
                            : ""}

                        <h3>${escapeHTML(member.name)}</h3>

                        <p>${escapeHTML(member.role || "")}</p>

                        <p>${escapeHTML(member.bio || "")}</p>

                        <p>
                            <strong>Skills:</strong>
                            ${escapeHTML(
                                Array.isArray(member.skills)
                                    ? member.skills.join(", ")
                                    : ""
                            )}
                        </p>

                        <p>
                            <strong>Achievements:</strong>
                            ${escapeHTML(
                                Array.isArray(member.achievements)
                                    ? member.achievements.join(", ")
                                    : ""
                            )}
                        </p>

                        <div class="record-actions">
                            <button type="button"
                                data-edit-team="${escapeHTML(member.id)}">
                                EDIT
                            </button>

                            <button type="button"
                                class="delete-button"
                                data-delete-team="${escapeHTML(member.id)}">
                                DELETE
                            </button>
                        </div>

                    </article>
                `).join("")
                : `<p class="empty-message">No team members found.</p>`;

            const memberSelects = [
                $("projectMember"),
                $("galleryMember")
            ].filter(Boolean);

            memberSelects.forEach(select => {
                const selected = select.value;

                select.innerHTML =
                    `<option value="">Choose a member</option>` +
                    teamCache.map(member => `
                        <option value="${escapeHTML(member.id)}">
                            ${escapeHTML(member.name)}
                        </option>
                    `).join("");

                select.value = selected;
            });

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       ICT PROJECTS
    ========================= */

    async function loadProjects() {
        const container = $("projectList");

        if (!container) return;

        try {
            projectCache = await fetchRows("member_projects");

            container.innerHTML = projectCache.length
                ? projectCache.map(project => `
                    <article class="record-card">

                        ${project.image_url
                            ? `<img class="team-photo"
                                src="${escapeHTML(project.image_url)}"
                                alt="${escapeHTML(project.title)}">`
                            : ""}

                        <h3>${escapeHTML(project.title)}</h3>

                        <p>${escapeHTML(project.description || "")}</p>

                        <p>
                            <strong>Technologies:</strong>
                            ${escapeHTML(
                                Array.isArray(project.technologies)
                                    ? project.technologies.join(", ")
                                    : ""
                            )}
                        </p>

                        ${project.project_url
                            ? `<p><a href="${escapeHTML(project.project_url)}"
                                target="_blank" rel="noopener">
                                View project
                            </a></p>`
                            : ""}

                        <div class="record-actions">
                            <button type="button"
                                data-edit-project="${escapeHTML(project.id)}">
                                EDIT
                            </button>

                            <button type="button"
                                class="delete-button"
                                data-delete-project="${escapeHTML(project.id)}">
                                DELETE
                            </button>
                        </div>

                    </article>
                `).join("")
                : `<p class="empty-message">No projects found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       GALLERY
    ========================= */

    async function loadGallery() {
        const container = $("galleryList");

        if (!container) return;

        try {
            galleryCache = await fetchRows("member_gallery");

            container.innerHTML = galleryCache.length
                ? galleryCache.map(photo => `
                    <article class="record-card">

                        ${photo.image_url
                            ? `<img class="team-photo"
                                src="${escapeHTML(photo.image_url)}"
                                alt="${escapeHTML(photo.caption || "Gallery photo")}">`
                            : ""}

                        <h3>${escapeHTML(photo.caption || "Gallery photo")}</h3>

                        <p>${escapeHTML(photo.category || "Memories")}</p>

                        <button type="button"
                            class="delete-button"
                            data-delete-gallery="${escapeHTML(photo.id)}">
                            DELETE
                        </button>

                    </article>
                `).join("")
                : `<p class="empty-message">No gallery photos found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       NEWS
    ========================= */

    async function loadNews() {
        const container = $("newsList");

        if (!container) return;

        try {
            const rows = await fetchRows("news");

            container.innerHTML = rows.length
                ? rows.map(item => `
                    <article class="record-card">

                        <h3>${escapeHTML(item.title || "Untitled news")}</h3>

                        <p>
                            ${escapeHTML(item.content || item.description || "")}
                        </p>

                        <p>
                            Status: ${escapeHTML(item.status || "Not specified")}
                        </p>

                        <button type="button"
                            class="delete-button"
                            data-delete-news="${escapeHTML(item.id)}">
                            DELETE
                        </button>

                    </article>
                `).join("")
                : `<p class="empty-message">No news posts found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       EVENTS
    ========================= */

    async function loadEvents() {
        const container = $("eventsList");

        if (!container) return;

        try {
            eventCache = await fetchRows("events", "event_date");

            container.innerHTML = eventCache.length
                ? eventCache.map(item => `
                    <article class="record-card">

                        <h3>${escapeHTML(item.title)}</h3>

                        <p>${escapeHTML(item.description || "")}</p>

                        <p>
                            <strong>Date:</strong>
                            ${escapeHTML(item.event_date || "Not set")}
                        </p>

                        <p>
                            <strong>Location:</strong>
                            ${escapeHTML(item.location || "Not specified")}
                        </p>

                        <p>
                            <strong>Status:</strong>
                            ${escapeHTML(item.status || "")}
                        </p>

                        <button type="button"
                            class="delete-button"
                            data-delete-event="${escapeHTML(item.id)}">
                            DELETE
                        </button>

                    </article>
                `).join("")
                : `<p class="empty-message">No events found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       EVENT REGISTRATIONS
    ========================= */

    async function loadEventRegistrations() {
        const container =
            $("eventRegistrationsList") ||
            $("eventRegistrationsContent");

        if (!container) return;

        try {
            const { data, error } = await db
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

            registrationCache = data || [];

            const eventIds = [
                ...new Set(
                    registrationCache
                        .map(row => row.event_id)
                        .filter(Boolean)
                )
            ];

            const eventLookup = {};

            if (eventIds.length) {
                const { data: events, error: eventsError } = await db
                    .from("events")
                    .select("id,title,event_date,location")
                    .in("id", eventIds);

                if (eventsError) throw eventsError;

                (events || []).forEach(item => {
                    eventLookup[item.id] = item;
                });
            }

            const attended = registrationCache.filter(
                row => row.attendance_status === "attended"
            ).length;

            const absent = registrationCache.filter(
                row => row.attendance_status === "absent"
            ).length;

            const pending = registrationCache.filter(
                row => !row.attendance_status ||
                    row.attendance_status === "pending"
            ).length;

            setText(["eventTotalRegistered"], registrationCache.length);
            setText(["eventTotalAttended"], attended);
            setText(["eventTotalAbsent"], absent);
            setText(["eventTotalPending"], pending);

            container.innerHTML = registrationCache.length
                ? registrationCache.map(row => {
                    const event = eventLookup[row.event_id] || {};

                    return `
                        <article class="record-card event-registration-card">

                            <h3>${escapeHTML(row.attendee_name || "Name unavailable")}</h3>

                            <p>
                                <strong>Email:</strong>
                                ${escapeHTML(row.attendee_email || "Not provided")}
                            </p>

                            <p>
                                <strong>Event:</strong>
                                ${escapeHTML(event.title || "Event unavailable")}
                            </p>

                            <p>
                                <strong>Event date:</strong>
                                ${escapeHTML(event.event_date || "Not available")}
                            </p>

                            <p>
                                <strong>Location:</strong>
                                ${escapeHTML(event.location || "Not specified")}
                            </p>

                            <p>
                                <strong>Registration:</strong>
                                ${escapeHTML(row.status || "registered")}
                            </p>

                            <p>
                                <strong>Attendance:</strong>
                                ${escapeHTML(row.attendance_status || "pending")}
                            </p>

                            <p>
                                <strong>Registered:</strong>
                                ${escapeHTML(
                                    row.registered_at
                                        ? new Date(row.registered_at).toLocaleString()
                                        : "Not available"
                                )}
                            </p>

                        </article>
                    `;
                }).join("")
                : `<p class="empty-message">No event registrations found yet.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       PARTNER APPLICATIONS
    ========================= */

    async function loadPartnerApplications() {
        const container = $("partnerApplicationsList");

        if (!container) return;

        try {
            const rows = await fetchRows("partner_applications");

            const count = status => rows.filter(
                row => String(row.status || "pending").toLowerCase() === status
            ).length;

            setText(["pendingApplicationsCount"], count("pending"));
            setText(["approvedApplicationsCount"], count("approved"));
            setText(["rejectedApplicationsCount"], count("rejected"));

            container.innerHTML = rows.length
                ? rows.map(row => `
                    <article class="record-card">

                        <h3>${escapeHTML(row.full_name || row.name || "Applicant")}</h3>

                        <p>${escapeHTML(row.email || "No email")}</p>

                        <p>Status: ${escapeHTML(row.status || "pending")}</p>

                        <div class="record-actions">

                            <button type="button"
                                data-application-status="approved"
                                data-application-id="${escapeHTML(row.id)}">
                                APPROVE
                            </button>

                            <button type="button"
                                data-application-status="rejected"
                                data-application-id="${escapeHTML(row.id)}">
                                REJECT
                            </button>

                        </div>

                    </article>
                `).join("")
                : `<p class="empty-message">No partner applications found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       PARTNER ANNOUNCEMENTS
    ========================= */

    async function loadPartnerAnnouncements() {
        const container = $("partnerAnnouncementList");

        if (!container) return;

        try {
            const rows = await fetchRows("partner_announcements");

            container.innerHTML = rows.length
                ? rows.map(row => `
                    <article class="record-card">

                        <h3>${escapeHTML(row.title || "Announcement")}</h3>

                        <p>${escapeHTML(row.content || row.message || "")}</p>

                        <p>Status: ${escapeHTML(row.status || "")}</p>

                        <button type="button"
                            class="delete-button"
                            data-delete-announcement="${escapeHTML(row.id)}">
                            DELETE
                        </button>

                    </article>
                `).join("")
                : `<p class="empty-message">No partner announcements found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       FEEDBACK
    ========================= */

    async function loadFeedback() {
        const container = $("feedbackList");

        if (!container) return;

        try {
            const rows = await fetchRows("feedback");

            container.innerHTML = rows.length
                ? rows.map(row => `
                    <article class="record-card">

                        <h3>${escapeHTML(row.subject || row.name || "Feedback")}</h3>

                        <p>
                            ${escapeHTML(
                                row.message || row.content || row.feedback || ""
                            )}
                        </p>

                        <p>${escapeHTML(row.email || "")}</p>

                    </article>
                `).join("")
                : `<p class="empty-message">No feedback submissions found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       ACHIEVEMENTS
    ========================= */

    async function loadAchievements() {
        const container = $("achievementList");

        if (!container) return;

        try {
            const rows = await fetchRows("achievements");

            container.innerHTML = rows.length
                ? rows.map(row => `
                    <article class="record-card">

                        <h3>${escapeHTML(row.title || "Achievement")}</h3>

                        <p>${escapeHTML(row.description || "")}</p>

                        <p>
                            ${escapeHTML(row.category || "")}
                            ·
                            ${escapeHTML(row.status || "")}
                        </p>

                        <button type="button"
                            class="delete-button"
                            data-delete-achievement="${escapeHTML(row.id)}">
                            DELETE
                        </button>

                    </article>
                `).join("")
                : `<p class="empty-message">No achievements found.</p>`;

        } catch (error) {
            showError(error, container);
        }
    }

    /* =========================
       DELETE RECORD
    ========================= */

    async function deleteRow(table, id) {
        if (!confirm("Are you sure you want to delete this record?")) {
            return;
        }

        const { error } = await db
            .from(table)
            .delete()
            .eq("id", id);

        if (error) throw error;

        await refreshAll();
    }

    /* =========================
       EDIT TEAM MEMBER
    ========================= */

    function editTeam(member) {
        if (!member) return;

        if ($("teamId")) $("teamId").value = member.id;
        if ($("teamName")) $("teamName").value = member.name || "";
        if ($("teamRole")) $("teamRole").value = member.role || "";
        if ($("teamBio")) $("teamBio").value = member.bio || "";

        if ($("teamSkills")) {
            $("teamSkills").value = Array.isArray(member.skills)
                ? member.skills.join(", ")
                : "";
        }

        if ($("teamAchievements")) {
            $("teamAchievements").value = Array.isArray(member.achievements)
                ? member.achievements.join(", ")
                : "";
        }

        if ($("teamImage")) {
            $("teamImage").value = member.image_url || "";
        }

        $("teamForm")?.scrollIntoView({ behavior: "smooth" });
    }

    /* =========================
       EDIT PROJECT
    ========================= */

    function editProject(project) {
        if (!project) return;

        if ($("projectId")) $("projectId").value = project.id;
        if ($("projectMember")) $("projectMember").value = project.member_id || "";
        if ($("projectTitle")) $("projectTitle").value = project.title || "";
        if ($("projectDescription")) $("projectDescription").value = project.description || "";

        if ($("projectTechnologies")) {
            $("projectTechnologies").value =
                Array.isArray(project.technologies)
                    ? project.technologies.join(", ")
                    : "";
        }

        if ($("projectImage")) {
            $("projectImage").value = project.image_url || "";
        }

        if ($("projectUrl")) {
            $("projectUrl").value = project.project_url || "";
        }

        $("projectForm")?.scrollIntoView({ behavior: "smooth" });
    }

    /* =========================
       FORM HANDLERS
    ========================= */

    function setupForms() {

        // TEAM FORM
        $("teamForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                let imageUrl = $("teamImage")?.value.trim() || "";

                const file = $("teamImageFile")?.files?.[0];

                if (file) {
                    imageUrl = await uploadFile(
                        "team-photos",
                        file,
                        "team"
                    );
                }

                const record = {
                    name: $("teamName").value.trim(),
                    role: $("teamRole")?.value.trim() || "",
                    bio: $("teamBio")?.value.trim() || "",
                    skills: ($("teamSkills")?.value || "")
                        .split(",").map(x => x.trim()).filter(Boolean),
                    achievements: ($("teamAchievements")?.value || "")
                        .split(",").map(x => x.trim()).filter(Boolean),
                    image_url: imageUrl || null
                };

                const id = $("teamId")?.value;

                const result = id
                    ? await db.from("team_members").update(record).eq("id", id)
                    : await db.from("team_members").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                if ($("teamId")) $("teamId").value = "";

                message("Team member saved successfully.", "#16a34a");

                await refreshAll();

            } catch (error) {
                showError(error);
            }
        });

        // PROJECT FORM
        $("projectForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                let imageUrl = $("projectImage")?.value.trim() || "";

                const file = $("projectImageFile")?.files?.[0];

                if (file) {
                    imageUrl = await uploadFile(
                        "member-media",
                        file,
                        "projects"
                    );
                }

                const record = {
                    member_id: $("projectMember")?.value || null,
                    title: $("projectTitle").value.trim(),
                    description: $("projectDescription")?.value.trim() || "",
                    technologies: ($("projectTechnologies")?.value || "")
                        .split(",").map(x => x.trim()).filter(Boolean),
                    image_url: imageUrl || null,
                    project_url: $("projectUrl")?.value.trim() || null
                };

                if (!record.member_id) {
                    throw new Error("Please select a member.");
                }

                const id = $("projectId")?.value;

                const result = id
                    ? await db.from("member_projects").update(record).eq("id", id)
                    : await db.from("member_projects").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                if ($("projectId")) $("projectId").value = "";

                await refreshAll();

                message("Project saved successfully.", "#16a34a");

            } catch (error) {
                showError(error);
            }
        });

        // GALLERY FORM
        $("galleryForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const file = $("galleryImageFile")?.files?.[0];
                const id = $("galleryId")?.value;

                const record = {
                    member_id: $("galleryMember")?.value || null,
                    caption: $("galleryCaption")?.value.trim() || "",
                    category: $("galleryCategory")?.value || "Memories"
                };

                if (!record.member_id) {
                    throw new Error("Please select a member.");
                }

                if (file) {
                    record.image_url = await uploadFile(
                        "member-media",
                        file,
                        "gallery"
                    );
                } else if (!id) {
                    throw new Error("Please select a photo.");
                }

                const result = id
                    ? await db.from("member_gallery").update(record).eq("id", id)
                    : await db.from("member_gallery").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                if ($("galleryId")) $("galleryId").value = "";

                await refreshAll();

                message("Gallery photo saved successfully.", "#16a34a");

            } catch (error) {
                showError(error);
            }
        });

        // NEWS FORM
        $("newsForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {
                    title: $("newsTitle").value.trim(),
                    content: $("newsContent").value.trim(),
                    status: $("newsStatus")?.value || "draft"
                };

                const id = $("newsId")?.value;

                const result = id
                    ? await db.from("news").update(record).eq("id", id)
                    : await db.from("news").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                if ($("newsId")) $("newsId").value = "";

                await refreshAll();

                message("News saved successfully.", "#16a34a");

            } catch (error) {
                showError(error);
            }
        });

        // EVENT FORM
        $("eventForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {
                    title: $("eventTitle").value.trim(),
                    description: $("eventDescription").value.trim(),
                    location: $("eventLocation")?.value.trim() || "",
                    event_date: $("eventDate").value,
                    start_time: $("eventStartTime")?.value || null,
                    end_time: $("eventEndTime")?.value || null,
                    category: $("eventCategory")?.value || "General",
                    status: $("eventStatus")?.value || "draft"
                };

                const result = await db.from("events").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                await refreshAll();

                message("Event created successfully.", "#16a34a");

            } catch (error) {
                showError(error);
            }
        });

        // PARTNER ANNOUNCEMENT FORM
        $("partnerAnnouncementForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {
                    title: $("partnerAnnouncementTitle").value.trim(),
                    content: $("partnerAnnouncementContent").value.trim(),
                    status: $("partnerAnnouncementStatus")?.value || "draft"
                };

                const id = $("partnerAnnouncementId")?.value;

                const result = id
                    ? await db.from("partner_announcements").update(record).eq("id", id)
                    : await db.from("partner_announcements").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                await refreshAll();

                message("Partner announcement saved.", "#16a34a");

            } catch (error) {
                showError(error);
            }
        });

        $("cancelTeamEdit")?.addEventListener("click", () => {
            $("teamForm")?.reset();
        });

        $("cancelProjectEdit")?.addEventListener("click", () => {
            $("projectForm")?.reset();
        });

        $("cancelGalleryEdit")?.addEventListener("click", () => {
            $("galleryForm")?.reset();
        });
    }

    /* =========================
       RECORD ACTIONS
    ========================= */

    function setupRecordActions() {
        document.addEventListener("click", async event => {
            const button = event.target.closest("button");

            if (!button) return;

            try {
                if (button.dataset.editTeam) {
                    editTeam(
                        teamCache.find(x =>
                            String(x.id) === button.dataset.editTeam
                        )
                    );
                }

                else if (button.dataset.deleteTeam) {
                    await deleteRow("team_members", button.dataset.deleteTeam);
                }

                else if (button.dataset.editProject) {
                    editProject(
                        projectCache.find(x =>
                            String(x.id) === button.dataset.editProject
                        )
                    );
                }

                else if (button.dataset.deleteProject) {
                    await deleteRow("member_projects", button.dataset.deleteProject);
                }

                else if (button.dataset.deleteGallery) {
                    await deleteRow("member_gallery", button.dataset.deleteGallery);
                }

                else if (button.dataset.deleteNews) {
                    await deleteRow("news", button.dataset.deleteNews);
                }

                else if (button.dataset.deleteEvent) {
                    await deleteRow("events", button.dataset.deleteEvent);
                }

                else if (button.dataset.deleteAnnouncement) {
                    await deleteRow(
                        "partner_announcements",
                        button.dataset.deleteAnnouncement
                    );
                }

                else if (button.dataset.deleteAchievement) {
                    await deleteRow("achievements", button.dataset.deleteAchievement);
                }

                else if (button.dataset.applicationId) {
                    const { error } = await db
                        .from("partner_applications")
                        .update({
                            status: button.dataset.applicationStatus
                        })
                        .eq("id", button.dataset.applicationId);

                    if (error) throw error;

                    await refreshAll();

                    message("Application status updated.", "#16a34a");
                }

            } catch (error) {
                showError(error);
            }
        });
    }

    /* =========================
       CSV EXPORT
    ========================= */

    function setupExports() {
        $("exportEventRegistrations")?.addEventListener("click", () => {
            const rows = registrationCache.map(row => ({
                attendee_name: row.attendee_name || "",
                attendee_email: row.attendee_email || "",
                event_id: row.event_id || "",
                status: row.status || "",
                attendance_status: row.attendance_status || "",
                registered_at: row.registered_at || ""
            }));

            downloadCSV("event-registrations.csv", rows);
        });
    }

    function downloadCSV(filename, rows) {
        if (!rows.length) {
            alert("There are no records to export.");
            return;
        }

        const headers = Object.keys(rows[0]);

        const csv = [
            headers.join(","),
            ...rows.map(row =>
                headers.map(key =>
                    `"${String(row[key] ?? "").replace(/"/g, '""')}"`
                ).join(",")
            )
        ].join("\r\n");

        const blob = new Blob([csv], {
            type: "text/csv;charset=utf-8;"
        });

        const url = URL.createObjectURL(blob);

        const link = document.createElement("a");

        link.href = url;
        link.download = filename;

        link.click();

        URL.revokeObjectURL(url);
    }

    /* =========================
       INITIALIZE DASHBOARD
    ========================= */

    document.addEventListener("DOMContentLoaded", async () => {

        if (!db?.auth) {
            console.error(
                "Supabase client not found. Check supabase-config.js and script order."
            );

            message(
                "Supabase client is not available. Check supabase-config.js.",
                "#dc2626"
            );

            return;
        }

        const loginForm =
            $("adminLoginForm") ||
            $("loginForm");

        loginForm?.addEventListener("submit", handleLogin);

        if ($("logoutButton") ||
            document.querySelector(".dashboard-section")) {

            try {
                const allowed = await verifyAdmin();

                if (!allowed) return;

                setupNavigation();
                setupForms();
                setupRecordActions();
                setupExports();

                await refreshAll();

                console.info(
                    "THREE MEN ARMY admin dashboard initialized."
                );

            } catch (error) {
                showError(error);

                message(
                    "Administrator verification failed: " +
                    (error.message || "Unknown error"),
                    "#dc2626"
                );
            }
        }
    });

    // Global refresh functions.
    window.refreshAdminDashboard = refreshAll;
    window.loadDashboardStatistics = loadDashboardStatistics;

})();

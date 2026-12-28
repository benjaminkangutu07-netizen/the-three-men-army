
/* =========================================================
   THREE MEN ARMY — COMPLETE ADMIN DASHBOARD
   Navigation | Supabase | Management | Event Registrations
   Website Analytics | Daily, Monthly & Annual Charts
========================================================= */

(() => {
    "use strict";

    // -------------------------------------------------------
    // SUPABASE CLIENT
    // -------------------------------------------------------

    const db = typeof supabaseClient !== "undefined"
        ? supabaseClient
        : window.supabaseClient;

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

    function showMessage(message, color = "#16a34a") {
        const box = $("adminMessage") || $("loginMessage");

        if (box) {
            box.textContent = message;
            box.style.color = color;
        }

        console.log(message);
    }

    function showError(error, container = null) {
        console.error("Admin Dashboard Error:", error);

        const message = error?.message || String(error);

        if (container) {
            container.innerHTML =
                `<p class="error-message">${escapeHTML(message)}</p>`;
        } else {
            showMessage(message, "#dc2626");
        }
    }

    // -------------------------------------------------------
    // AUTHENTICATION
    // -------------------------------------------------------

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

    // -------------------------------------------------------
    // SIDEBAR NAVIGATION
    // -------------------------------------------------------

    function setupNavigation() {
        const links = document.querySelectorAll(
            ".admin-navigation .nav-link"
        );

        const sections = document.querySelectorAll(
            ".admin-main .admin-section"
        );

        function openSection(id) {
            let section = document.getElementById(id);

            if (!section || !section.classList.contains("admin-section")) {
                id = "overview";
            }

            sections.forEach(item => {
                item.classList.toggle("active", item.id === id);
            });

            links.forEach(link => {
                link.classList.toggle(
                    "active",
                    link.getAttribute("href") === "#" + id
                );
            });
        }

        links.forEach(link => {
            link.addEventListener("click", event => {
                event.preventDefault();

                const id = link.getAttribute("href").substring(1);

                openSection(id);

                history.replaceState(null, "", "#" + id);
            });
        });

        openSection(location.hash.substring(1) || "overview");
    }

    // -------------------------------------------------------
    // DATABASE HELPERS
    // -------------------------------------------------------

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

    function renderRecords(container, rows, renderer, emptyText) {
        if (!container) return;

        container.innerHTML = rows.length
            ? rows.map(renderer).join("")
            : `<p>${escapeHTML(emptyText)}</p>`;
    }

    // -------------------------------------------------------
    // DASHBOARD OVERVIEW STATISTICS
    // -------------------------------------------------------

    async function updateStats() {
        const tables = {
            totalTeam: "team_members",
            totalProjects: "member_projects",
            totalGallery: "member_gallery",
            totalNews: "news",
            totalPartners: "partner_applications",
            totalVisits: "website_visits"
        };

        for (const [id, table] of Object.entries(tables)) {
            const element = $(id);

            if (!element) continue;

            try {
                element.textContent = await countRows(table);
            } catch (error) {
                element.textContent = "—";
                console.error("Statistics error:", table, error);
            }
        }
    }

    // -------------------------------------------------------
    // TEAM MEMBERS
    // -------------------------------------------------------

    async function loadTeam() {
        const box = $("teamContent");
        if (!box) return;

        try {
            const rows = await getRows("team_members");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.name)}</h3>
                    <p>${escapeHTML(row.role)}</p>
                    <p>${escapeHTML(row.bio)}</p>
                    <p>Skills: ${escapeHTML(row.skills)}</p>
                    <p>Achievements: ${escapeHTML(row.achievements)}</p>

                    <button data-edit-team="${row.id}">Edit</button>
                    <button data-delete-team="${row.id}">Delete</button>
                </article>
            `, "No team members found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // ICT PROJECTS
    // -------------------------------------------------------

    async function loadProjects() {
        const box = $("projectsContent");
        if (!box) return;

        try {
            const rows = await getRows("member_projects");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.title)}</h3>
                    <p>${escapeHTML(row.description)}</p>
                    <p>Technologies: ${escapeHTML(row.technologies)}</p>

                    ${row.project_url ? `
                        <a href="${escapeHTML(row.project_url)}"
                           target="_blank" rel="noopener noreferrer">
                           View Project
                        </a>
                    ` : ""}

                    <button data-edit-project="${row.id}">Edit</button>
                    <button data-delete-project="${row.id}">Delete</button>
                </article>
            `, "No projects found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // GALLERY
    // -------------------------------------------------------

    async function loadGallery() {
        const box = $("galleryContent");
        if (!box) return;

        try {
            const rows = await getRows("member_gallery");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    ${row.image_url ? `
                        <img src="${escapeHTML(row.image_url)}"
                             alt="${escapeHTML(row.caption || row.title || "Gallery photo")}"
                             style="max-width:100%;height:auto;">
                    ` : ""}

                    <h3>${escapeHTML(row.caption || row.title || "Photo")}</h3>
                    <p>${escapeHTML(row.description || "")}</p>

                    <button data-delete-gallery="${row.id}">Delete</button>
                </article>
            `, "No gallery photos found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // NEWS
    // -------------------------------------------------------

    async function loadNews() {
        const box = $("newsContentList");
        if (!box) return;

        try {
            const rows = await getRows("news");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.title)}</h3>
                    <p>${escapeHTML(row.content)}</p>
                    <p>Status: ${row.published ? "Published" : "Draft"}</p>

                    <button data-edit-news="${row.id}">Edit</button>
                    <button data-delete-news="${row.id}">Delete</button>
                </article>
            `, "No news articles found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // ACHIEVEMENTS
    // -------------------------------------------------------

    async function loadAchievements() {
        const box = $("achievementsContent");
        if (!box) return;

        try {
            const rows = await getRows("achievements");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.title)}</h3>
                    <p>${escapeHTML(row.description)}</p>
                    <p>Date: ${escapeHTML(row.date || "")}</p>

                    <button data-edit-achievement="${row.id}">Edit</button>
                    <button data-delete-achievement="${row.id}">Delete</button>
                </article>
            `, "No achievements found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // EVENTS
    // -------------------------------------------------------

    async function loadEvents() {
        const box = $("eventsContent");
        if (!box) return;

        try {
            const rows = await getRows("events", "event_date");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.title)}</h3>
                    <p>${escapeHTML(row.description)}</p>
                    <p>Date: ${escapeHTML(row.event_date)}</p>
                    <p>Location: ${escapeHTML(row.location)}</p>
                    <p>Category: ${escapeHTML(row.category)}</p>
                    <p>Status: ${escapeHTML(row.status)}</p>

                    <button data-edit-event="${row.id}">Edit</button>
                    <button data-delete-event="${row.id}">Delete</button>
                </article>
            `, "No events found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // EVENT REGISTRATIONS
    // -------------------------------------------------------

    async function loadEventRegistrations() {
        const box = $("eventRegistrationsContent");
        if (!box) return;

        try {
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

            const rows = registrations || [];

            const eventIds = [
                ...new Set(rows.map(row => row.event_id).filter(Boolean))
            ];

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

            events.forEach(event => {
                eventLookup[event.id] = event;
            });

            renderRecords(box, rows, row => {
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

                        <button data-attendance="attended"
                                data-registration="${row.id}">
                            Mark Attended
                        </button>

                        <button data-attendance="absent"
                                data-registration="${row.id}">
                            Mark Absent
                        </button>

                        <button data-attendance="pending"
                                data-registration="${row.id}">
                            Reset Attendance
                        </button>
                    </article>
                `;
            }, "No event registrations found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // PARTNER APPLICATIONS
    // -------------------------------------------------------

    async function loadPartners() {
        const box = $("partnersContent");
        if (!box) return;

        try {
            const rows = await getRows("partner_applications");

            const pending = rows.filter(row => row.status === "pending").length;
            const approved = rows.filter(row => row.status === "approved").length;
            const rejected = rows.filter(row => row.status === "rejected").length;

            if ($("pendingApplications")) {
                $("pendingApplications").textContent = pending;
            }

            if ($("approvedApplications")) {
                $("approvedApplications").textContent = approved;
            }

            if ($("rejectedApplications")) {
                $("rejectedApplications").textContent = rejected;
            }

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.full_name || row.name || "Applicant")}</h3>
                    <p>Email: ${escapeHTML(row.email || "")}</p>
                    <p>Status: ${escapeHTML(row.status || "pending")}</p>

                    <button data-partner-status="approved"
                            data-partner-id="${row.id}">
                        Approve
                    </button>

                    <button data-partner-status="rejected"
                            data-partner-id="${row.id}">
                        Reject
                    </button>
                </article>
            `, "No partner applications found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // SHARED RESOURCES
    // -------------------------------------------------------

    async function loadResources() {
        const box = $("resourcesContent");
        if (!box) return;

        try {
            const rows = await getRows("shared_resources");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.title)}</h3>
                    <p>${escapeHTML(row.description)}</p>

                    <a href="${escapeHTML(row.url || "#")}"
                       target="_blank" rel="noopener noreferrer">
                       Open Resource
                    </a>

                    <button data-edit-resource="${row.id}">Edit</button>
                    <button data-delete-resource="${row.id}">Delete</button>
                </article>
            `, "No shared resources found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // ANNOUNCEMENTS
    // -------------------------------------------------------

    async function loadAnnouncements() {
        const box = $("announcementsContent");
        if (!box) return;

        try {
            const rows = await getRows("announcements");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.title)}</h3>
                    <p>${escapeHTML(row.content)}</p>

                    <button data-edit-announcement="${row.id}">Edit</button>
                    <button data-delete-announcement="${row.id}">Delete</button>
                </article>
            `, "No announcements found.");

        } catch (error) {
            showError(error, box);
        }
    }

    // -------------------------------------------------------
    // WEBSITE FEEDBACK
    // -------------------------------------------------------

    async function loadFeedback() {
        const box = $("feedbackContent");
        if (!box) return;

        try {
            const rows = await getRows("feedback");

            renderRecords(box, rows, row => `
                <article class="record-card">
                    <h3>${escapeHTML(row.name || row.subject || "Feedback")}</h3>
                    <p>Email: ${escapeHTML(row.email || "")}</p>
                    <p>${escapeHTML(row.message || row.content || "")}</p>
                </article>
            `, "No website feedback found.");

        } catch (error) {
            showError(error, box);
        }
    }

  
  
/* DIGITAL ANALYTICS CAROUSEL */

let digitalAnalyticsChart = null;
let analyticsVisitsData = [];

let analyticsCurrentSlide = 0;

const analyticsSlides = [
    {
        title: "VISITOR TRAFFIC",
        number: "01 / 03",
        caption: "Daily visitor traffic over the last seven days.",
        period: "7 DAYS",
        type: "line"
    },
    {
        title: "MONTHLY PERFORMANCE",
        number: "02 / 03",
        caption: "Website traffic performance across the last six months.",
        period: "6 MONTHS",
        type: "bar"
    },
    {
        title: "ANNUAL OVERVIEW",
        number: "03 / 03",
        caption: "Yearly visitor traffic comparison.",
        period: "YEARLY",
        type: "bar"
    }
];

async function loadWebsiteAnalytics() {
    const db = typeof supabaseClient !== "undefined"
        ? supabaseClient
        : window.supabaseClient;

    if (!db) {
        console.error("Supabase client unavailable for analytics.");
        return;
    }

    const { data, error } = await db
        .from("website_visits")
        .select("*")
        .order("visited_at", { ascending: true });

    if (error) {
        console.error("Analytics loading failed:", error.message);
        return;
    }

    analyticsVisitsData = data || [];

    const today = new Date().toISOString().slice(0, 10);

    const todayVisits = analyticsVisitsData.filter(item =>
        String(item.visited_at || "").slice(0, 10) === today
    ).length;

    document.getElementById("analyticsTotalVisits").textContent =
        analyticsVisitsData.length.toLocaleString();

    document.getElementById("analyticsTodayVisits").textContent =
        todayVisits.toLocaleString();

    showAnalyticsSlide(analyticsCurrentSlide);

    // Keep existing recent visitors area populated.
    const recentContainer =
        document.getElementById("recentWebsiteVisitors");

    if (recentContainer) {
        const recent = [...analyticsVisitsData]
            .sort((a, b) =>
                new Date(b.visited_at) - new Date(a.visited_at)
            )
            .slice(0, 10);

        recentContainer.innerHTML = recent.map(visitor => `
            <div class="visitor-card">
                <strong>${escapeAnalyticsText(visitor.location_city || "Unknown City")}</strong>
                <span>${escapeAnalyticsText(visitor.location_country || "Unknown Country")}</span>
                <span>${escapeAnalyticsText(visitor.device_type || "Unknown Device")}</span>
                <small>${new Date(visitor.visited_at).toLocaleString()}</small>
            </div>
        `).join("");
    }
}

function escapeAnalyticsText(value) {
    return String(value ?? "").replace(/[&<>"']/g, character => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[character]);
}

function showAnalyticsSlide(slideIndex) {
    analyticsCurrentSlide =
        (slideIndex + analyticsSlides.length) % analyticsSlides.length;

    const slide = analyticsSlides[analyticsCurrentSlide];

    const stage = document.getElementById("analyticsChartStage");

    stage.classList.add("switching");

    setTimeout(() => {
        document.getElementById("analyticsSlideNumber").textContent =
            slide.number;

        document.getElementById("analyticsSlideTitle").textContent =
            slide.title;

        document.getElementById("analyticsCaption").textContent =
            slide.caption;

        document.getElementById("analyticsPeriod").textContent =
            slide.period;

        document.querySelectorAll(".analytics-dot").forEach((dot, index) => {
            dot.classList.toggle("active", index === analyticsCurrentSlide);
        });

        const ctx = document
            .getElementById("digitalAnalyticsChart")
            .getContext("2d");

        if (digitalAnalyticsChart) {
            digitalAnalyticsChart.destroy();
        }

        let labels = [];
        let values = [];

        if (analyticsCurrentSlide === 0) {
            for (let i = 6; i >= 0; i--) {
                const date = new Date();
                date.setDate(date.getDate() - i);

                const key = date.toISOString().slice(0, 10);

                labels.push(date.toLocaleDateString("en", {
                    weekday: "short"
                }));

                values.push(analyticsVisitsData.filter(item =>
                    String(item.visited_at || "").slice(0, 10) === key
                ).length);
            }
        }

        if (analyticsCurrentSlide === 1) {
            for (let i = 5; i >= 0; i--) {
                const date = new Date();
                date.setMonth(date.getMonth() - i);

                const year = date.getFullYear();
                const month = date.getMonth();

                labels.push(date.toLocaleDateString("en", {
                    month: "short",
                    year: "2-digit"
                }));

                values.push(analyticsVisitsData.filter(item => {
                    const visitDate = new Date(item.visited_at);

                    return visitDate.getFullYear() === year &&
                        visitDate.getMonth() === month;
                }).length);
            }
        }

        if (analyticsCurrentSlide === 2) {
            const years = [...new Set(
                analyticsVisitsData.map(item =>
                    new Date(item.visited_at).getFullYear()
                )
            )].sort();

            years.forEach(year => {
                labels.push(String(year));

                values.push(analyticsVisitsData.filter(item =>
                    new Date(item.visited_at).getFullYear() === year
                ).length);
            });

            if (labels.length === 0) {
                labels.push(String(new Date().getFullYear()));
                values.push(0);
            }
        }

        const gradient = ctx.createLinearGradient(0, 0, 0, 350);
        gradient.addColorStop(0, "rgba(0,229,255,0.55)");
        gradient.addColorStop(1, "rgba(0,229,255,0.02)");

        digitalAnalyticsChart = new Chart(ctx, {
            type: slide.type,

            data: {
                labels,

                datasets: [{
                    label: "Website Visits",
                    data: values,

                    borderColor: "#00e5ff",
                    backgroundColor: slide.type === "line"
                        ? gradient
                        : ["#00e5ff", "#168dff", "#8b5cf6", "#f5c542", "#00ffb3", "#ff4d9d"],

                    borderWidth: 3,
                    borderRadius: 8,
                    tension: 0.4,

                    fill: slide.type === "line",

                    pointBackgroundColor: "#ffffff",
                    pointBorderColor: "#00e5ff",
                    pointRadius: 5,
                    pointHoverRadius: 9
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                animation: {
                    duration: 1200,
                    easing: "easeOutQuart"
                },

                plugins: {
                    legend: {
                        labels: {
                            color: "#c7e8ff",
                            font: {
                                size: 12
                            }
                        }
                    },

                    tooltip: {
                        backgroundColor: "#06101f",
                        borderColor: "#00e5ff",
                        borderWidth: 1,
                        titleColor: "#00e5ff",
                        bodyColor: "#ffffff",
                        padding: 14
                    }
                },

                scales: {
                    x: {
                        ticks: {
                            color: "#8ca9c2"
                        },
                        grid: {
                            color: "rgba(100,160,200,0.08)"
                        }
                    },

                    y: {
                        beginAtZero: true,

                        ticks: {
                            color: "#8ca9c2",
                            precision: 0
                        },

                        grid: {
                            color: "rgba(100,160,200,0.12)"
                        }
                    }
                }
            }
        });

        stage.classList.remove("switching");

    }, 200);
}

document.getElementById("analyticsPrev")?.addEventListener("click", () => {
    showAnalyticsSlide(analyticsCurrentSlide - 1);
});

document.getElementById("analyticsNext")?.addEventListener("click", () => {
    showAnalyticsSlide(analyticsCurrentSlide + 1);
});

document.querySelectorAll(".analytics-dot").forEach(dot => {
    dot.addEventListener("click", () => {
        showAnalyticsSlide(Number(dot.dataset.slide));
    });
});

    // -------------------------------------------------------
    // FORM SAVE HELPER
    // -------------------------------------------------------

    function setupSaveForm(formId, table, fields, idField) {
        const form = $(formId);
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {};

                fields.forEach(([column, elementId]) => {
                    const element = $(elementId);

                    if (element) {
                        record[column] = element.value.trim();
                    }
                });

                const id = $(idField)?.value;

                const result = id
                    ? await db.from(table).update(record).eq("id", id)
                    : await db.from(table).insert(record);

                if (result.error) throw result.error;

                form.reset();

                if ($(idField)) {
                    $(idField).value = "";
                }

                showMessage("Record saved successfully.");

                await refreshAll();

            } catch (error) {
                showError(error);
            }
        });
    }

    // -------------------------------------------------------
    // EDIT HELPERS
    // -------------------------------------------------------

    async function editRecord(table, id, mapping) {
        try {
            const { data, error } = await db
                .from(table)
                .select("*")
                .eq("id", id)
                .single();

            if (error) throw error;

            mapping.forEach(([column, elementId]) => {
                if ($(elementId)) {
                    $(elementId).value = data[column] ?? "";
                }
            });

            showMessage("Record loaded for editing.");

        } catch (error) {
            showError(error);
        }
    }

    // -------------------------------------------------------
    // FORM SETUP
    // -------------------------------------------------------

    function setupForms() {
        setupSaveForm("teamForm", "team_members", [
            ["name", "teamName"],
            ["role", "teamRole"],
            ["bio", "teamBio"],
            ["skills", "teamSkills"],
            ["achievements", "teamAchievements"],
            ["image_url", "teamImage"]
        ], "teamMemberId");

        setupSaveForm("projectForm", "member_projects", [
            ["title", "projectTitle"],
            ["description", "projectDescription"],
            ["technologies", "projectTechnologies"],
            ["project_url", "projectLink"]
        ], "projectId");

        setupSaveForm("newsForm", "news", [
            ["title", "newsTitle"],
            ["content", "newsContent"],
            ["image_url", "newsImage"]
        ], "newsId");

        setupSaveForm("achievementForm", "achievements", [
            ["title", "achievementTitle"],
            ["description", "achievementDescription"],
            ["date", "achievementDate"]
        ], "achievementId");

        setupSaveForm("resourceForm", "shared_resources", [
            ["title", "resourceTitle"],
            ["description", "resourceDescription"],
            ["url", "resourceUrl"]
        ], "resourceId");

        setupSaveForm("announcementForm", "announcements", [
            ["title", "announcementTitle"],
            ["content", "announcementContent"]
        ], "announcementId");

        // News publish checkbox
        $("newsForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {
                    title: $("newsTitle").value.trim(),
                    content: $("newsContent").value.trim(),
                    image_url: $("newsImage").value.trim(),
                    published: $("newsPublished").checked
                };

                const id = $("newsId").value;

                const result = id
                    ? await db.from("news").update(record).eq("id", id)
                    : await db.from("news").insert(record);

                if (result.error) throw result.error;

                event.target.reset();

                showMessage("News saved successfully.");

                await refreshAll();

            } catch (error) {
                showError(error);
            }
        });

        // Events
        $("eventForm")?.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {
                    title: $("eventTitle").value.trim(),
                    description: $("eventDescription").value.trim(),
                    location: $("eventLocation").value.trim(),
                    event_date: $("eventDate").value,
                    category: $("eventCategory").value.trim(),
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

        // Cancel edit buttons
        $("cancelTeamEdit")?.addEventListener("click", () => {
            $("teamForm").reset();
            $("teamMemberId").value = "";
        });

        $("cancelProjectEdit")?.addEventListener("click", () => {
            $("projectForm").reset();
            $("projectId").value = "";
        });
    }

    // -------------------------------------------------------
    // EDIT AND DELETE BUTTON HANDLING
    // -------------------------------------------------------

    document.addEventListener("click", async event => {
        const button = event.target.closest("button");

        if (!button) return;

        try {
            // Edit team
            if (button.dataset.editTeam) {
                await editRecord("team_members", button.dataset.editTeam, [
                    ["name", "teamName"],
                    ["role", "teamRole"],
                    ["bio", "teamBio"],
                    ["skills", "teamSkills"],
                    ["achievements", "teamAchievements"],
                    ["image_url", "teamImage"]
                ]);

                $("teamMemberId").value = button.dataset.editTeam;
                return;
            }

            // Edit project
            if (button.dataset.editProject) {
                await editRecord("member_projects", button.dataset.editProject, [
                    ["title", "projectTitle"],
                    ["description", "projectDescription"],
                    ["technologies", "projectTechnologies"],
                    ["project_url", "projectLink"]
                ]);

                $("projectId").value = button.dataset.editProject;
                return;
            }

            // Edit news
            if (button.dataset.editNews) {
                await editRecord("news", button.dataset.editNews, [
                    ["title", "newsTitle"],
                    ["content", "newsContent"],
                    ["image_url", "newsImage"]
                ]);

                $("newsId").value = button.dataset.editNews;
                return;
            }

            // Edit achievement
            if (button.dataset.editAchievement) {
                await editRecord("achievements", button.dataset.editAchievement, [
                    ["title", "achievementTitle"],
                    ["description", "achievementDescription"],
                    ["date", "achievementDate"]
                ]);

                $("achievementId").value = button.dataset.editAchievement;
                return;
            }

            // Edit event
            if (button.dataset.editEvent) {
                await editRecord("events", button.dataset.editEvent, [
                    ["title", "eventTitle"],
                    ["description", "eventDescription"],
                    ["location", "eventLocation"],
                    ["event_date", "eventDate"],
                    ["category", "eventCategory"]
                ]);

                $("eventId").value = button.dataset.editEvent;
                return;
            }

            // Edit resource
            if (button.dataset.editResource) {
                await editRecord("shared_resources", button.dataset.editResource, [
                    ["title", "resourceTitle"],
                    ["description", "resourceDescription"],
                    ["url", "resourceUrl"]
                ]);

                $("resourceId").value = button.dataset.editResource;
                return;
            }

            // Edit announcement
            if (button.dataset.editAnnouncement) {
                await editRecord("announcements", button.dataset.editAnnouncement, [
                    ["title", "announcementTitle"],
                    ["content", "announcementContent"]
                ]);

                $("announcementId").value = button.dataset.editAnnouncement;
                return;
            }

            // Delete records
            const deleteOperations = [
                ["deleteTeam", "team_members"],
                ["deleteProject", "member_projects"],
                ["deleteGallery", "member_gallery"],
                ["deleteNews", "news"],
                ["deleteEvent", "events"],
                ["deleteAchievement", "achievements"],
                ["deleteResource", "shared_resources"],
                ["deleteAnnouncement", "announcements"]
            ];

            for (const [dataset, table] of deleteOperations) {
                if (button.dataset[dataset]) {
                    if (!confirm("Are you sure you want to delete this record?")) {
                        return;
                    }

                    const result = await db
                        .from(table)
                        .delete()
                        .eq("id", button.dataset[dataset]);

                    if (result.error) throw result.error;

                    showMessage("Record deleted successfully.");

                    await refreshAll();

                    return;
                }
            }

            // Approve / reject partner
            if (button.dataset.partnerId) {
                const result = await db
                    .from("partner_applications")
                    .update({
                        status: button.dataset.partnerStatus
                    })
                    .eq("id", button.dataset.partnerId);

                if (result.error) throw result.error;

                showMessage("Partner application updated.");

                await refreshAll();

                return;
            }

            // Event attendance
            if (button.dataset.registration) {
                const result = await db
                    .from("event_registrations")
                    .update({
                        attendance_status: button.dataset.attendance
                    })
                    .eq("id", button.dataset.registration);

                if (result.error) throw result.error;

                showMessage("Attendance updated.");

                await refreshAll();
            }

        } catch (error) {
            showError(error);
        }
    });

    // -------------------------------------------------------
    // REFRESH DASHBOARD
    // -------------------------------------------------------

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
                console.error("Dashboard loading error:", result.reason);
            }
        });

        await loadWebsiteAnalytics();
    }

    // -------------------------------------------------------
    // INITIALIZE ADMIN DASHBOARD
    // -------------------------------------------------------

    document.addEventListener("DOMContentLoaded", async () => {
        try {
            setupNavigation();

            const allowed = await verifyAdmin();

            if (!allowed) return;

            $("logoutButton")?.addEventListener("click", logout);

            setupForms();

            await refreshAll();

            showMessage("Supabase connected successfully.");

        } catch (error) {
            showError(error);
        }
    });

    // Allow refresh from browser console or other scripts
    window.refreshAdminDashboard = refreshAll;

})();

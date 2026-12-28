
/* =========================================================
   THREE MEN ARMY — COMPLETE ADMIN DASHBOARD
   Navigation | Supabase | Management | Event Registrations
   Partner Applications | Website Analytics | Latest 10 Views
========================================================= */

(() => {
    "use strict";

    // -------------------------------------------------------
    // SUPABASE CLIENT
    // -------------------------------------------------------

    const db = window.supabaseClient ||
        (typeof supabaseClient !== "undefined" ? supabaseClient : null);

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
        const { error } = await db.auth.signOut();

        if (error) {
            showError(error);
            return;
        }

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
            const section = document.getElementById(id);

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
            .select("*", {
                count: "exact",
                head: true
            });

        if (error) throw error;

        return count || 0;
    }

    async function updateRecord(table, id, values) {
        try {
            const { data, error } = await db
                .from(table)
                .update(values)
                .eq("id", id)
                .select();

            if (error) throw error;

            if (!data || data.length === 0) {
                showMessage(
                    "No record updated. Check record ID and permissions.",
                    "#dc2626"
                );

                return false;
            }

            showMessage("Record updated successfully.");

            return true;

        } catch (error) {
            showError(error);
            return false;
        }
    }

    async function deleteRecord(table, id) {
        try {
            const { error } = await db
                .from(table)
                .delete()
                .eq("id", id);

            if (error) throw error;

            showMessage("Record deleted successfully.");

            return true;

        } catch (error) {
            showError(error);
            return false;
        }
    }

    function renderRecords(container, rows, renderer, emptyText) {
        if (!container) return;

        container.innerHTML = rows.length
            ? rows.map(renderer).join("")
            : `<p>${escapeHTML(emptyText)}</p>`;
    }

    // -------------------------------------------------------
    // OVERVIEW STATISTICS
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

                console.error(
                    "Statistics error:",
                    table,
                    error
                );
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

                    <button data-edit-team="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-team="${escapeHTML(row.id)}">
                        Delete
                    </button>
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
                           target="_blank"
                           rel="noopener noreferrer">
                            View Project
                        </a>
                    ` : ""}

                    <button data-edit-project="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-project="${escapeHTML(row.id)}">
                        Delete
                    </button>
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

                    <button data-delete-gallery="${escapeHTML(row.id)}">
                        Delete
                    </button>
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

                    <button data-edit-news="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-news="${escapeHTML(row.id)}">
                        Delete
                    </button>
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

                    <button data-edit-achievement="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-achievement="${escapeHTML(row.id)}">
                        Delete
                    </button>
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

                    <button data-edit-event="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-event="${escapeHTML(row.id)}">
                        Delete
                    </button>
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
                    id,event_id,user_id,registered_at,status,
                    attendance_status,attendee_name,attendee_email
                `)
                .order("registered_at", {
                    ascending: false
                });

            if (error) throw error;

            const rows = registrations || [];

            const eventIds = [
                ...new Set(
                    rows.map(row => row.event_id).filter(Boolean)
                )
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
                                data-registration="${escapeHTML(row.id)}">
                            Mark Attended
                        </button>

                        <button data-attendance="absent"
                                data-registration="${escapeHTML(row.id)}">
                            Mark Absent
                        </button>

                        <button data-attendance="pending"
                                data-registration="${escapeHTML(row.id)}">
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

            const pending = rows.filter(row =>
                String(row.status || "pending").toLowerCase() === "pending"
            ).length;

            const approved = rows.filter(row =>
                String(row.status || "pending").toLowerCase() === "approved"
            ).length;

            const rejected = rows.filter(row =>
                String(row.status || "pending").toLowerCase() === "rejected"
            ).length;

            if ($("pendingApplications")) {
                $("pendingApplications").textContent = pending;
            }

            if ($("approvedApplications")) {
                $("approvedApplications").textContent = approved;
            }

            if ($("rejectedApplications")) {
                $("rejectedApplications").textContent = rejected;
            }

            renderRecords(box, rows, row => {
                const status = String(row.status || "pending").toLowerCase();

                let actionButtons = "";

                if (status === "pending") {
                    actionButtons = `
                        <button class="approve-btn"
                            data-partner-status="approved"
                            data-partner-id="${escapeHTML(row.id)}">
                            Approve
                        </button>

                        <button class="reject-btn"
                            data-partner-status="rejected"
                            data-partner-id="${escapeHTML(row.id)}">
                            Reject
                        </button>
                    `;
                } else if (status === "approved") {
                    actionButtons = `
                        <span class="application-status approved">
                            APPROVED
                        </span>
                    `;
                } else if (status === "rejected") {
                    actionButtons = `
                        <span class="application-status rejected">
                            REJECTED
                        </span>
                    `;
                }

                return `
                    <article class="record-card">
                        <h3>${escapeHTML(row.full_name || row.name || "Applicant")}</h3>
                        <p>Email: ${escapeHTML(row.email || "")}</p>
                        <p>Status: ${escapeHTML(status.toUpperCase())}</p>

                        <div class="partner-actions">
                            ${actionButtons}
                        </div>
                    </article>
                `;
            }, "No partner applications found.");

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
                       target="_blank"
                       rel="noopener noreferrer">
                        Open Resource
                    </a>

                    <button data-edit-resource="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-resource="${escapeHTML(row.id)}">
                        Delete
                    </button>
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

                    <button data-edit-announcement="${escapeHTML(row.id)}">
                        Edit
                    </button>

                    <button data-delete-announcement="${escapeHTML(row.id)}">
                        Delete
                    </button>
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

    // -------------------------------------------------------
    // WEBSITE ANALYTICS
    // -------------------------------------------------------

    let digitalAnalyticsChart = null;
    let analyticsVisitsData = [];
    let analyticsCurrentSlide = 0;
    let analyticsRealtimeChannel = null;
    let analyticsSlideTimer = null;

    const analyticsSlides = [
        {
            title: "DAILY VISITOR TRAFFIC",
            number: "01 / 03",
            caption: "Daily website views over the latest seven days.",
            period: "7 DAYS",
            type: "line"
        },
        {
            title: "MONTHLY PERFORMANCE",
            number: "02 / 03",
            caption: "Website views across the latest six calendar months.",
            period: "6 MONTHS",
            type: "bar"
        },
        {
            title: "ANNUAL OVERVIEW",
            number: "03 / 03",
            caption: "Website views grouped by year.",
            period: "ALL YEARS",
            type: "bar"
        }
    ];

    function dateKeyLocal(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function getVisitDate(value) {
        const date = new Date(value);

        return Number.isNaN(date.getTime()) ? null : date;
    }

    function getAnalyticsChartData(slideIndex) {
        const labels = [];
        const values = [];

        if (slideIndex === 0) {
            for (let offset = 6; offset >= 0; offset--) {
                const date = new Date();

                date.setDate(date.getDate() - offset);

                const key = dateKeyLocal(date);

                labels.push(date.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric"
                }));

                values.push(analyticsVisitsData.filter(row => {
                    const visitDate = getVisitDate(row.visited_at);

                    return visitDate &&
                        dateKeyLocal(visitDate) === key;
                }).length);
            }

        } else if (slideIndex === 1) {
            for (let offset = 5; offset >= 0; offset--) {
                const date = new Date();

                date.setDate(1);
                date.setMonth(date.getMonth() - offset);

                const year = date.getFullYear();
                const month = date.getMonth();

                labels.push(date.toLocaleDateString(undefined, {
                    month: "short",
                    year: "2-digit"
                }));

                values.push(analyticsVisitsData.filter(row => {
                    const visitDate = getVisitDate(row.visited_at);

                    return visitDate &&
                        visitDate.getFullYear() === year &&
                        visitDate.getMonth() === month;
                }).length);
            }

        } else {
            const years = [
                ...new Set(
                    analyticsVisitsData
                        .map(row => getVisitDate(row.visited_at))
                        .filter(Boolean)
                        .map(date => date.getFullYear())
                )
            ].sort((a, b) => a - b);

            if (!years.length) {
                years.push(new Date().getFullYear());
            }

            years.forEach(year => {
                labels.push(String(year));

                values.push(analyticsVisitsData.filter(row => {
                    const visitDate = getVisitDate(row.visited_at);

                    return visitDate &&
                        visitDate.getFullYear() === year;
                }).length);
            }
        }

        return { labels, values };
    }

    function showAnalyticsSlide(slideIndex) {
        const stage = $("analyticsChartStage");
        const canvas = $("digitalAnalyticsChart");

        if (!stage || !canvas || typeof Chart === "undefined") {
            console.warn("Analytics carousel HTML or Chart.js is missing.");
            return;
        }

        analyticsCurrentSlide =
            (slideIndex + analyticsSlides.length) % analyticsSlides.length;

        const slide = analyticsSlides[analyticsCurrentSlide];

        stage.classList.add("switching");

        if (analyticsSlideTimer) {
            clearTimeout(analyticsSlideTimer);
        }

        analyticsSlideTimer = setTimeout(() => {
            if ($("analyticsSlideNumber")) {
                $("analyticsSlideNumber").textContent = slide.number;
            }

            if ($("analyticsSlideTitle")) {
                $("analyticsSlideTitle").textContent = slide.title;
            }

            if ($("analyticsCaption")) {
                $("analyticsCaption").textContent = slide.caption;
            }

            if ($("analyticsPeriod")) {
                $("analyticsPeriod").textContent = slide.period;
            }

            document.querySelectorAll(".analytics-dot").forEach((dot, index) => {
                dot.classList.toggle(
                    "active",
                    index === analyticsCurrentSlide
                );

                dot.setAttribute(
                    "aria-pressed",
                    String(index === analyticsCurrentSlide)
                );
            });

            if (digitalAnalyticsChart) {
                digitalAnalyticsChart.destroy();
                digitalAnalyticsChart = null;
            }

            const { labels, values } =
                getAnalyticsChartData(analyticsCurrentSlide);

            const ctx = canvas.getContext("2d");

            const gradient = ctx.createLinearGradient(
                0,
                0,
                0,
                stage.clientHeight || 350
            );

            gradient.addColorStop(0, "rgba(0, 119, 204, 0.28)");
            gradient.addColorStop(1, "rgba(0, 119, 204, 0.02)");

            const palette = [
                "#0877d1",
                "#16a3e0",
                "#5b7cfa",
                "#13a89e",
                "#e5a11a",
                "#845ef7"
            ];

            const barColors = labels.map((_, index) =>
                palette[index % palette.length]
            );

            digitalAnalyticsChart = new Chart(ctx, {
                type: slide.type,

                data: {
                    labels,

                    datasets: [{
                        label: "Website Views",
                        data: values,
                        borderColor: "#0877d1",
                        backgroundColor:
                            slide.type === "line" ? gradient : barColors,
                        borderWidth: 3,
                        borderRadius: slide.type === "bar" ? 7 : 0,
                        tension: 0.35,
                        fill: slide.type === "line",
                        pointBackgroundColor: "#ffffff",
                        pointBorderColor: "#0877d1",
                        pointBorderWidth: 3,
                        pointRadius: 5,
                        pointHoverRadius: 8
                    }]
                },

                options: {
                    responsive: true,
                    maintainAspectRatio: false,

                    animation: {
                        duration: 850,
                        easing: "easeOutQuart"
                    },

                    interaction: {
                        intersect: false,
                        mode: "index"
                    },

                    plugins: {
                        legend: {
                            display: true,

                            labels: {
                                color: "#243b53",
                                usePointStyle: true,
                                font: {
                                    size: 12,
                                    weight: "600"
                                }
                            }
                        },

                        tooltip: {
                            backgroundColor: "#ffffff",
                            titleColor: "#06366b",
                            bodyColor: "#243b53",
                            borderColor: "#cbdbea",
                            borderWidth: 1,
                            padding: 12,
                            displayColors: true
                        }
                    },

                    scales: {
                        x: {
                            ticks: {
                                color: "#526579"
                            },

                            grid: {
                                color: "rgba(100, 130, 160, 0.10)"
                            },

                            border: {
                                color: "#dbe5ef"
                            }
                        },

                        y: {
                            beginAtZero: true,

                            ticks: {
                                color: "#526579",
                                precision: 0
                            },

                            grid: {
                                color: "rgba(100, 130, 160, 0.14)"
                            },

                            border: {
                                color: "#dbe5ef"
                            }
                        }
                    }
                }
            });

            stage.classList.remove("switching");

        }, 180);
    }

    // -------------------------------------------------------
    // LATEST 10 VISITORS
    // -------------------------------------------------------

    function renderLatestVisitors() {
        const container = $("recentWebsiteVisitors");

        if (!container) return;

        const latest = [...analyticsVisitsData]
            .filter(row => row.visited_at)
            .sort((a, b) =>
                new Date(b.visited_at) - new Date(a.visited_at)
            )
            .slice(0, 10);

        if (!latest.length) {
            container.innerHTML = `
                <tr>
                    <td colspan="5">
                        No website views have been recorded yet.
                    </td>
                </tr>
            `;

            return;
        }

        container.innerHTML = latest.map((visitor, index) => {
            const date = getVisitDate(visitor.visited_at);

            const formattedDate = date
                ? date.toLocaleString(undefined, {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                    hour: "numeric",
                    minute: "2-digit",
                    second: "2-digit"
                })
                : "Unknown date";

            return `
                <tr>
                    <td>${index + 1}</td>
                    <td>${escapeHTML(visitor.location_city || "Unknown City")}</td>
                    <td>${escapeHTML(visitor.location_country || "Unknown Country")}</td>
                    <td>${escapeHTML(visitor.device_type || "Unknown Device")}</td>
                    <td>${escapeHTML(formattedDate)}</td>
                </tr>
            `;
        }).join("");
    }

    async function loadWebsiteAnalytics() {
        const { data, error } = await db
            .from("website_visits")
            .select("*")
            .order("visited_at", {
                ascending: false
            });

        if (error) {
            console.error("Website analytics failed:", error.message);

            const visitorTable = $("recentWebsiteVisitors");

            if (visitorTable) {
                visitorTable.innerHTML = `
                    <tr>
                        <td colspan="5">
                            Unable to load visitor data.
                            Check Supabase access and table policies.
                        </td>
                    </tr>
                `;
            }

            return;
        }

        analyticsVisitsData = data || [];

        const todayKey = dateKeyLocal(new Date());

        const todayCount = analyticsVisitsData.filter(row => {
            const visitDate = getVisitDate(row.visited_at);

            return visitDate &&
                dateKeyLocal(visitDate) === todayKey;
        }).length;

        if ($("analyticsTotalVisits")) {
            $("analyticsTotalVisits").textContent =
                analyticsVisitsData.length.toLocaleString();
        }

        if ($("analyticsTodayVisits")) {
            $("analyticsTodayVisits").textContent =
                todayCount.toLocaleString();
        }

        renderLatestVisitors();
        showAnalyticsSlide(analyticsCurrentSlide);
    }

    // -------------------------------------------------------
    // ANALYTICS CAROUSEL CONTROLS
    // -------------------------------------------------------

    function setupAnalyticsCarousel() {
        $("analyticsPrev")?.addEventListener("click", () => {
            showAnalyticsSlide(analyticsCurrentSlide - 1);
        });

        $("analyticsNext")?.addEventListener("click", () => {
            showAnalyticsSlide(analyticsCurrentSlide + 1);
        });

        document.querySelectorAll(".analytics-dot").forEach(dot => {
            dot.addEventListener("click", () => {
                const index = Number(dot.dataset.slide);

                if (Number.isInteger(index)) {
                    showAnalyticsSlide(index);
                }
            });
        });

        const stage = $("analyticsChartStage");

        if (stage) {
            let touchStartX = 0;

            stage.addEventListener("touchstart", event => {
                touchStartX = event.changedTouches[0].screenX;
            }, {
                passive: true
            });

            stage.addEventListener("touchend", event => {
                const touchEndX = event.changedTouches[0].screenX;
                const difference = touchEndX - touchStartX;

                if (Math.abs(difference) > 55) {
                    showAnalyticsSlide(
                        analyticsCurrentSlide +
                        (difference < 0 ? 1 : -1)
                    );
                }
            }, {
                passive: true
            });
        }
    }

    // -------------------------------------------------------
    // REALTIME WEBSITE VISITS
    // -------------------------------------------------------

    function startWebsiteVisitsRealtime() {
        if (analyticsRealtimeChannel) return;

        analyticsRealtimeChannel = db
            .channel("admin-live-website-visits")

            .on("postgres_changes", {
                event: "INSERT",
                schema: "public",
                table: "website_visits"
            }, payload => {

                if (payload?.new) {
                    analyticsVisitsData.unshift(payload.new);

                    analyticsVisitsData = analyticsVisitsData
                        .sort((a, b) =>
                            new Date(b.visited_at) - new Date(a.visited_at)
                        );

                    renderLatestVisitors();
                    showAnalyticsSlide(analyticsCurrentSlide);

                    if ($("analyticsTotalVisits")) {
                        $("analyticsTotalVisits").textContent =
                            analyticsVisitsData.length.toLocaleString();
                    }

                    const visitDate =
                        getVisitDate(payload.new.visited_at);

                    if (
                        visitDate &&
                        dateKeyLocal(visitDate) === dateKeyLocal(new Date())
                    ) {
                        if ($("analyticsTodayVisits")) {
                            const current = Number(
                                $("analyticsTodayVisits")
                                    .textContent
                                    .replace(/,/g, "")
                            ) || 0;

                            $("analyticsTodayVisits").textContent =
                                (current + 1).toLocaleString();
                        }
                    }

                } else {
                    loadWebsiteAnalytics();
                }

            })

            .subscribe(status => {
                if (status === "SUBSCRIBED") {
                    console.log("Live website visit updates connected.");
                } else if (
                    status === "CHANNEL_ERROR" ||
                    status === "TIMED_OUT"
                ) {
                    console.warn(
                        "Realtime visitor updates unavailable:",
                        status
                    );
                }
            });
    }

    // -------------------------------------------------------
    // GENERIC FORM SAVE HELPER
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
    // EDIT RECORD HELPER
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

        setupSaveForm("achievementForm", "achievements", [
            ["title", "achievementTitle"],
            ["description", "achievementDescription"],
            ["date", "achievementDate"]
        ], "achievementId");

        setupSaveForm("eventForm", "events", [
            ["title", "eventTitle"],
            ["description", "eventDescription"],
            ["location", "eventLocation"],
            ["event_date", "eventDate"],
            ["start_time", "eventStartTime"],
            ["end_time", "eventEndTime"],
            ["category", "eventCategory"]
        ], "eventId");

        setupSaveForm("resourceForm", "shared_resources", [
            ["title", "resourceTitle"],
            ["description", "resourceDescription"],
            ["url", "resourceURL"],
            ["category", "resourceCategory"]
        ], "resourceId");

        setupSaveForm("announcementForm", "announcements", [
            ["title", "announcementTitle"],
            ["content", "announcementContent"]
        ], "announcementId");

        // NEWS FORM
        const newsForm = $("newsForm");

        if (newsForm) {
            newsForm.addEventListener("submit", async event => {
                event.preventDefault();

                try {
                    const record = {
                        title: $("newsTitle")?.value.trim() || "",

                        content:
                            $("newsContentInput")?.value.trim() ||
                            $("newsContent")?.value.trim() ||
                            "",

                        image_url: $("newsImage")?.value.trim() || "",

                        published: $("newsPublished")?.checked || false
                    };

                    const id = $("newsId")?.value;

                    const result = id
                        ? await db.from("news").update(record).eq("id", id)
                        : await db.from("news").insert(record);

                    if (result.error) throw result.error;

                    newsForm.reset();

                    if ($("newsId")) {
                        $("newsId").value = "";
                    }

                    showMessage("News article saved successfully.");

                    await refreshAll();

                } catch (error) {
                    showError(error);
                }
            });
        }
    }

    // -------------------------------------------------------
    // ACTION HANDLERS
    // -------------------------------------------------------

    function setupActions() {
        document.addEventListener("click", async event => {

            const target = event.target.closest("button");

            if (!target) return;

            // TEAM DELETE
            if (target.dataset.deleteTeam) {
                if (!confirm("Delete this team member?")) return;

                if (await deleteRecord(
                    "team_members",
                    target.dataset.deleteTeam
                )) {
                    await loadTeam();
                    await updateStats();
                }

                return;
            }

            // TEAM EDIT
            if (target.dataset.editTeam) {
                await editRecord("team_members", target.dataset.editTeam, [
                    ["name", "teamName"],
                    ["role", "teamRole"],
                    ["bio", "teamBio"],
                    ["skills", "teamSkills"],
                    ["achievements", "teamAchievements"],
                    ["image_url", "teamImage"]
                ]);

                if ($("teamMemberId")) {
                    $("teamMemberId").value = target.dataset.editTeam;
                }

                return;
            }

            // PROJECT DELETE
            if (target.dataset.deleteProject) {
                if (!confirm("Delete this project?")) return;

                if (await deleteRecord(
                    "member_projects",
                    target.dataset.deleteProject
                )) {
                    await loadProjects();
                    await updateStats();
                }

                return;
            }

            // PROJECT EDIT
            if (target.dataset.editProject) {
                await editRecord("member_projects", target.dataset.editProject, [
                    ["title", "projectTitle"],
                    ["description", "projectDescription"],
                    ["technologies", "projectTechnologies"],
                    ["project_url", "projectLink"]
                ]);

                if ($("projectId")) {
                    $("projectId").value = target.dataset.editProject;
                }

                return;
            }

            // GALLERY DELETE
            if (target.dataset.deleteGallery) {
                if (!confirm("Delete this gallery item?")) return;

                if (await deleteRecord(
                    "member_gallery",
                    target.dataset.deleteGallery
                )) {
                    await loadGallery();
                    await updateStats();
                }

                return;
            }

            // NEWS DELETE
            if (target.dataset.deleteNews) {
                if (!confirm("Delete this news article?")) return;

                if (await deleteRecord(
                    "news",
                    target.dataset.deleteNews
                )) {
                    await loadNews();
                    await updateStats();
                }

                return;
            }

            // NEWS EDIT
            if (target.dataset.editNews) {
                await editRecord("news", target.dataset.editNews, [
                    ["title", "newsTitle"],
                    ["content", "newsContentInput"],
                    ["image_url", "newsImage"],
                    ["published", "newsPublished"]
                ]);

                if ($("newsId")) {
                    $("newsId").value = target.dataset.editNews;
                }

                return;
            }

            // ACHIEVEMENT DELETE
            if (target.dataset.deleteAchievement) {
                if (!confirm("Delete this achievement?")) return;

                if (await deleteRecord(
                    "achievements",
                    target.dataset.deleteAchievement
                )) {
                    await loadAchievements();
                    await updateStats();
                }

                return;
            }

            // ACHIEVEMENT EDIT
            if (target.dataset.editAchievement) {
                await editRecord(
                    "achievements",
                    target.dataset.editAchievement,
                    [
                        ["title", "achievementTitle"],
                        ["description", "achievementDescription"],
                        ["date", "achievementDate"]
                    ]
                );

                if ($("achievementId")) {
                    $("achievementId").value =
                        target.dataset.editAchievement;
                }

                return;
            }

            // EVENT DELETE
            if (target.dataset.deleteEvent) {
                if (!confirm("Delete this event?")) return;

                if (await deleteRecord(
                    "events",
                    target.dataset.deleteEvent
                )) {
                    await loadEvents();
                    await loadEventRegistrations();
                    await updateStats();
                }

                return;
            }

            // EVENT EDIT
            if (target.dataset.editEvent) {
                await editRecord("events", target.dataset.editEvent, [
                    ["title", "eventTitle"],
                    ["description", "eventDescription"],
                    ["location", "eventLocation"],
                    ["event_date", "eventDate"],
                    ["start_time", "eventStartTime"],
                    ["end_time", "eventEndTime"],
                    ["category", "eventCategory"],
                    ["status", "eventStatus"]
                ]);

                if ($("eventId")) {
                    $("eventId").value = target.dataset.editEvent;
                }

                return;
            }

            // EVENT ATTENDANCE
            if (
                target.dataset.attendance &&
                target.dataset.registration
            ) {
                const status = target.dataset.attendance;
                const registrationId = target.dataset.registration;

                if (!["attended", "absent", "pending"].includes(status)) {
                    alert("Invalid attendance status.");
                    return;
                }

                if (await updateRecord(
                    "event_registrations",
                    registrationId,
                    {
                        attendance_status: status
                    }
                )) {
                    await loadEventRegistrations();
                }

                return;
            }

            // RESOURCE DELETE
            if (target.dataset.deleteResource) {
                if (!confirm("Delete this shared resource?")) return;

                if (await deleteRecord(
                    "shared_resources",
                    target.dataset.deleteResource
                )) {
                    await loadResources();
                }

                return;
            }

            // RESOURCE EDIT
            if (target.dataset.editResource) {
                await editRecord(
                    "shared_resources",
                    target.dataset.editResource,
                    [
                        ["title", "resourceTitle"],
                        ["description", "resourceDescription"],
                        ["url", "resourceURL"],
                        ["category", "resourceCategory"]
                    ]
                );

                if ($("resourceId")) {
                    $("resourceId").value = target.dataset.editResource;
                }

                return;
            }

            // ANNOUNCEMENT DELETE
            if (target.dataset.deleteAnnouncement) {
                if (!confirm("Delete this announcement?")) return;

                if (await deleteRecord(
                    "announcements",
                    target.dataset.deleteAnnouncement
                )) {
                    await loadAnnouncements();
                }

                return;
            }

            // ANNOUNCEMENT EDIT
            if (target.dataset.editAnnouncement) {
                await editRecord(
                    "announcements",
                    target.dataset.editAnnouncement,
                    [
                        ["title", "announcementTitle"],
                        ["content", "announcementContent"]
                    ]
                );

                if ($("announcementId")) {
                    $("announcementId").value =
                        target.dataset.editAnnouncement;
                }

                return;
            }

            // PARTNER APPROVE / REJECT
            if (
                target.dataset.partnerStatus &&
                target.dataset.partnerId
            ) {
                const status = target.dataset.partnerStatus;
                const id = target.dataset.partnerId;

                if (!["approved", "rejected"].includes(status)) {
                    alert("Invalid application status.");
                    return;
                }

                target.disabled = true;
                target.textContent = "Saving...";

                try {
                    const { data, error } = await db
                        .from("partner_applications")
                        .update({ status })
                        .eq("id", id)
                        .select();

                    if (error) throw error;

                    if (!data || data.length === 0) {
                        alert(
                            "No application was updated. Check the ID and Supabase admin permissions."
                        );

                        return;
                    }

                    showMessage(
                        "Application successfully " + status + "."
                    );

                    await loadPartners();
                    await updateStats();

                } catch (error) {
                    console.error(
                        "Partner status update failed:",
                        error
                    );

                    alert("Supabase error: " + error.message);

                } finally {
                    target.disabled = false;
                }

                return;
            }
        });
    }

    // -------------------------------------------------------
    // REFRESH ALL DASHBOARD SECTIONS
    // -------------------------------------------------------

    async function refreshAll() {
        await Promise.allSettled([
            updateStats(),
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
            loadWebsiteAnalytics()
        ]);
    }

    // -------------------------------------------------------
    // INITIALIZE ADMIN DASHBOARD
    // -------------------------------------------------------

    async function initializeDashboard() {
        try {
            const verified = await verifyAdmin();

            if (!verified) return;

            setupNavigation();
            setupAnalyticsCarousel();
            setupForms();
            setupActions();

            const logoutButton =
                $("logoutButton") ||
                document.querySelector("[data-admin-logout]");

            if (logoutButton) {
                logoutButton.addEventListener("click", logout);
            }

            await refreshAll();

            startWebsiteVisitsRealtime();

            console.log(
                "THREE MEN ARMY Admin Dashboard initialized."
            );

        } catch (error) {
            showError(error);

            console.error(
                "Dashboard initialization failed:",
                error
            );
        }
    }

    document.addEventListener(
        "DOMContentLoaded",
        initializeDashboard
    );

})();

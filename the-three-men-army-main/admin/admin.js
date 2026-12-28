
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

  
    // -------------------------------------------------------
    // THREE MEN ARMY — FUTURISTIC DIGITAL WEBSITE ANALYTICS
    // -------------------------------------------------------

    let dailyChart = null;
    let monthlyChart = null;
    let annualChart = null;

    const DIGITAL = {
        blue: "#168BFF",
        cyan: "#00E5FF",
        gold: "#FFD700",
        green: "#00FFA3",
        red: "#FF5577",
        background: "#071426",
        grid: "rgba(0,229,255,0.09)",
        text: "#B8D7F2"
    };

    function digitalGradient(ctx, color1, color2) {
        const gradient = ctx.createLinearGradient(0, 0, 0, 300);
        gradient.addColorStop(0, color1);
        gradient.addColorStop(1, color2);
        return gradient;
    }

    function digitalChartOptions(title) {
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            animation: {
                duration: 1600,
                easing: "easeOutQuart"
            },
            plugins: {
                legend: {
                    labels: {
                        color: DIGITAL.text,
                        usePointStyle: true,
                        padding: 20,
                        font: {
                            family: "monospace",
                            size: 12
                        }
                    }
                },
                title: {
                    display: false,
                    text: title
                },
                tooltip: {
                    backgroundColor: "#06101F",
                    titleColor: DIGITAL.cyan,
                    bodyColor: "#FFFFFF",
                    borderColor: DIGITAL.cyan,
                    borderWidth: 1,
                    padding: 14,
                    displayColors: true,
                    titleFont: {
                        family: "monospace",
                        size: 13
                    },
                    bodyFont: {
                        family: "monospace",
                        size: 12
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        color: DIGITAL.grid,
                        drawBorder: false
                    },
                    ticks: {
                        color: DIGITAL.text,
                        font: {
                            family: "monospace",
                            size: 11
                        }
                    },
                    border: {
                        display: false
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: DIGITAL.grid,
                        drawBorder: false
                    },
                    ticks: {
                        color: DIGITAL.text,
                        precision: 0,
                        font: {
                            family: "monospace",
                            size: 11
                        }
                    },
                    border: {
                        display: false
                    }
                }
            }
        };
    }

    function digitalLineDataset(label, values, color, ctx) {
        return {
            label,
            data: values,
            borderColor: color,
            backgroundColor: digitalGradient(
                ctx,
                color + "55",
                color + "00"
            ),
            fill: true,
            tension: 0.42,
            borderWidth: 3,
            pointRadius: 4,
            pointHoverRadius: 8,
            pointBackgroundColor: color,
            pointBorderColor: "#071426",
            pointBorderWidth: 2,
            pointHoverBackgroundColor: DIGITAL.gold,
            pointHoverBorderColor: "#FFFFFF",
            pointHoverBorderWidth: 2
        };
    }

    async function loadWebsiteAnalytics() {
        const visitorBox = $("recentWebsiteVisitors");

        try {
            if (typeof Chart === "undefined") {
                throw new Error(
                    "Chart.js is not loaded. Check the Chart.js script in dashboard.html."
                );
            }

            const { data, error } = await db
                .from("website_visits")
                .select("*")
                .order("visited_at", { ascending: false });

            if (error) throw error;

            const rows = data || [];
            const now = new Date();

            // ---------------------------------------------------
            // ANALYTICS DATA PROCESSING
            // ---------------------------------------------------

            const dailyMap = {};
            const monthlyMap = {};
            const annualMap = {};
            const deviceMap = {};
            const browserMap = {};
            const countryMap = {};
            const pageMap = {};

            rows.forEach(row => {
                if (row.visited_at) {
                    const date = new Date(row.visited_at);

                    const dayKey = [
                        date.getFullYear(),
                        String(date.getMonth() + 1).padStart(2, "0"),
                        String(date.getDate()).padStart(2, "0")
                    ].join("-");

                    const monthKey =
                        date.getFullYear() + "-" +
                        String(date.getMonth() + 1).padStart(2, "0");

                    const yearKey = String(date.getFullYear());

                    dailyMap[dayKey] = (dailyMap[dayKey] || 0) + 1;
                    monthlyMap[monthKey] = (monthlyMap[monthKey] || 0) + 1;
                    annualMap[yearKey] = (annualMap[yearKey] || 0) + 1;
                }

                const device = row.device_type || "Unknown";
                const browser = row.browser || "Unknown";
                const country = row.location_country || "Unknown";
                const page = row.page_path || "Homepage";

                deviceMap[device] = (deviceMap[device] || 0) + 1;
                browserMap[browser] = (browserMap[browser] || 0) + 1;
                countryMap[country] = (countryMap[country] || 0) + 1;
                pageMap[page] = (pageMap[page] || 0) + 1;
            });

            // ---------------------------------------------------
            // DAILY TRAFFIC — LAST 7 DAYS
            // ---------------------------------------------------

            const dailyLabels = [];
            const dailyValues = [];

            for (let i = 6; i >= 0; i--) {
                const date = new Date(now);
                date.setDate(now.getDate() - i);

                const key = [
                    date.getFullYear(),
                    String(date.getMonth() + 1).padStart(2, "0"),
                    String(date.getDate()).padStart(2, "0")
                ].join("-");

                dailyLabels.push(
                    date.toLocaleDateString("en-KE", {
                        weekday: "short",
                        day: "2-digit"
                    })
                );

                dailyValues.push(dailyMap[key] || 0);
            }

            // ---------------------------------------------------
            // MONTHLY TRAFFIC — LAST 6 MONTHS
            // ---------------------------------------------------

            const monthlyLabels = [];
            const monthlyValues = [];

            for (let i = 5; i >= 0; i--) {
                const date = new Date(
                    now.getFullYear(),
                    now.getMonth() - i,
                    1
                );

                const key =
                    date.getFullYear() + "-" +
                    String(date.getMonth() + 1).padStart(2, "0");

                monthlyLabels.push(
                    date.toLocaleDateString("en-KE", {
                        month: "short",
                        year: "2-digit"
                    })
                );

                monthlyValues.push(monthlyMap[key] || 0);
            }

            // ---------------------------------------------------
            // ANNUAL TRAFFIC
            // ---------------------------------------------------

            const years = Object.keys(annualMap)
                .map(Number)
                .sort((a, b) => a - b);

            if (!years.includes(now.getFullYear())) {
                years.push(now.getFullYear());
            }

            const annualLabels = years.map(String);

            const annualValues = years.map(year =>
                annualMap[String(year)] || 0
            );

            // ---------------------------------------------------
            // DAILY DIGITAL LINE CHART
            // ---------------------------------------------------

            const dailyCanvas = $("dailyWebsiteVisitsChart");

            if (dailyCanvas) {
                if (dailyChart) dailyChart.destroy();

                const ctx = dailyCanvas.getContext("2d");

                dailyChart = new Chart(dailyCanvas, {
                    type: "line",
                    data: {
                        labels: dailyLabels,
                        datasets: [
                            digitalLineDataset(
                                "VISITOR ACTIVITY",
                                dailyValues,
                                DIGITAL.cyan,
                                ctx
                            )
                        ]
                    },
                    options: digitalChartOptions("DAILY TRAFFIC")
                });
            }

            // ---------------------------------------------------
            // MONTHLY DIGITAL BAR CHART
            // ---------------------------------------------------

            const monthlyCanvas = $("monthlyWebsiteVisitsChart");

            if (monthlyCanvas) {
                if (monthlyChart) monthlyChart.destroy();

                const ctx = monthlyCanvas.getContext("2d");

                monthlyChart = new Chart(monthlyCanvas, {
                    type: "bar",
                    data: {
                        labels: monthlyLabels,
                        datasets: [{
                            label: "MONTHLY VISITORS",
                            data: monthlyValues,
                            backgroundColor: monthlyValues.map((_, index) =>
                                index === monthlyValues.length - 1
                                    ? DIGITAL.gold
                                    : digitalGradient(
                                        ctx,
                                        DIGITAL.blue,
                                        DIGITAL.cyan + "66"
                                    )
                            ),
                            borderColor: DIGITAL.cyan,
                            borderWidth: 1,
                            borderRadius: 8,
                            hoverBackgroundColor: DIGITAL.gold,
                            barPercentage: 0.65,
                            categoryPercentage: 0.75
                        }]
                    },
                    options: digitalChartOptions("MONTHLY TRAFFIC")
                });
            }

            // ---------------------------------------------------
            // ANNUAL DIGITAL PERFORMANCE CHART
            // ---------------------------------------------------

            const annualCanvas = $("annualWebsiteVisitsChart");

            if (annualCanvas) {
                if (annualChart) annualChart.destroy();

                const ctx = annualCanvas.getContext("2d");

                annualChart = new Chart(annualCanvas, {
                    type: "line",
                    data: {
                        labels: annualLabels,
                        datasets: [
                            digitalLineDataset(
                                "ANNUAL WEBSITE PERFORMANCE",
                                annualValues,
                                DIGITAL.gold,
                                ctx
                            ),
                            {
                                label: "ANNUAL TRAFFIC TREND",
                                data: annualValues,
                                borderColor: DIGITAL.blue,
                                backgroundColor: DIGITAL.blue,
                                borderWidth: 2,
                                borderDash: [6, 5],
                                fill: false,
                                tension: 0.3,
                                pointRadius: 3
                            }
                        ]
                    },
                    options: digitalChartOptions("ANNUAL TRAFFIC")
                });
            }

            // ---------------------------------------------------
            // DIGITAL ANALYTICS SUMMARY + VISITOR MONITOR
            // ---------------------------------------------------

            if (visitorBox) {
                const todayKey = [
                    now.getFullYear(),
                    String(now.getMonth() + 1).padStart(2, "0"),
                    String(now.getDate()).padStart(2, "0")
                ].join("-");

                const todayVisits = dailyMap[todayKey] || 0;

                const thisMonthKey =
                    now.getFullYear() + "-" +
                    String(now.getMonth() + 1).padStart(2, "0");

                const thisMonthVisits = monthlyMap[thisMonthKey] || 0;

                const thisYearVisits =
                    annualMap[String(now.getFullYear())] || 0;

                const previousDay = new Date(now);
                previousDay.setDate(now.getDate() - 1);

                const previousDayKey = [
                    previousDay.getFullYear(),
                    String(previousDay.getMonth() + 1).padStart(2, "0"),
                    String(previousDay.getDate()).padStart(2, "0")
                ].join("-");

                const yesterdayVisits = dailyMap[previousDayKey] || 0;

                const dailyChange = yesterdayVisits
                    ? ((todayVisits - yesterdayVisits) / yesterdayVisits) * 100
                    : 0;

                const dailyTrend = yesterdayVisits
                    ? `${dailyChange >= 0 ? "+" : ""}${dailyChange.toFixed(1)}%`
                    : "NO BASELINE";

                const trendColor = dailyChange >= 0
                    ? DIGITAL.green
                    : DIGITAL.red;

                const topDevices = Object.entries(deviceMap)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);

                const topBrowsers = Object.entries(browserMap)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);

                const topCountries = Object.entries(countryMap)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);

                const topPages = Object.entries(pageMap)
                    .sort((a, b) => b[1] - a[1])
                    .slice(0, 5);

                const renderBreakdown = entries => {
                    if (!entries.length) {
                        return `<p class="digital-muted">No recorded data</p>`;
                    }

                    return entries.map(([name, count]) => {
                        const percentage = rows.length
                            ? (count / rows.length) * 100
                            : 0;

                        return `
                            <div style="
                                margin:12px 0;
                                font-family:monospace;
                            ">
                                <div style="
                                    display:flex;
                                    justify-content:space-between;
                                    gap:10px;
                                    color:#B8D7F2;
                                    font-size:12px;
                                    margin-bottom:5px;
                                ">
                                    <span>${escapeHTML(name)}</span>
                                    <span>${count} | ${percentage.toFixed(1)}%</span>
                                </div>

                                <div style="
                                    height:7px;
                                    background:#14283F;
                                    border-radius:20px;
                                    overflow:hidden;
                                ">
                                    <div style="
                                        width:${percentage}%;
                                        height:100%;
                                        background:linear-gradient(90deg,#168BFF,#00E5FF);
                                        border-radius:20px;
                                        box-shadow:0 0 12px #00E5FF66;
                                    "></div>
                                </div>
                            </div>
                        `;
                    }).join("");
                };

                visitorBox.innerHTML = `
                    <div style="
                        background:linear-gradient(135deg,#06101F,#0B2340);
                        border:1px solid #00E5FF44;
                        border-radius:16px;
                        padding:22px;
                        color:#FFFFFF;
                        font-family:monospace;
                        box-shadow:0 0 25px #00E5FF12;
                    ">
                        <div style="
                            display:flex;
                            align-items:center;
                            justify-content:space-between;
                            gap:12px;
                            flex-wrap:wrap;
                            margin-bottom:22px;
                        ">
                            <div>
                                <h2 style="
                                    color:#00E5FF;
                                    margin:0 0 8px;
                                    letter-spacing:2px;
                                ">
                                    DIGITAL TRAFFIC COMMAND
                                </h2>

                                <p style="
                                    color:#86A9C9;
                                    margin:0;
                                    font-size:12px;
                                ">
                                    THREE MEN ARMY | WEBSITE INTELLIGENCE
                                </p>
                            </div>

                            <div style="
                                border:1px solid #00FFA355;
                                color:#00FFA3;
                                padding:8px 12px;
                                border-radius:20px;
                                font-size:11px;
                            ">
                                ● DATABASE CONNECTED
                            </div>
                        </div>

                        <div style="
                            display:grid;
                            grid-template-columns:repeat(auto-fit,minmax(150px,1fr));
                            gap:14px;
                        ">
                            ${[
                                ["TOTAL VISITS", rows.length, DIGITAL.cyan],
                                ["TODAY", todayVisits, DIGITAL.green],
                                ["THIS MONTH", thisMonthVisits, DIGITAL.blue],
                                ["THIS YEAR", thisYearVisits, DIGITAL.gold]
                            ].map(([label, value, color]) => `
                                <div style="
                                    background:#0A1B30;
                                    border:1px solid ${color}55;
                                    border-radius:12px;
                                    padding:18px;
                                    box-shadow:inset 0 0 18px ${color}0D;
                                ">
                                    <div style="
                                        color:#86A9C9;
                                        font-size:11px;
                                        letter-spacing:1px;
                                        margin-bottom:10px;
                                    ">
                                        ${label}
                                    </div>

                                    <div style="
                                        color:${color};
                                        font-size:28px;
                                        font-weight:bold;
                                        text-shadow:0 0 12px ${color}55;
                                    ">
                                        ${Number(value).toLocaleString()}
                                    </div>
                                </div>
                            `).join("")}
                        </div>

                        <div style="
                            margin-top:16px;
                            padding:14px;
                            background:#0A1B30;
                            border:1px solid #168BFF33;
                            border-radius:10px;
                            display:flex;
                            justify-content:space-between;
                            flex-wrap:wrap;
                            gap:10px;
                        ">
                            <span style="color:#86A9C9;">
                                DAILY CHANGE VS YESTERDAY
                            </span>

                            <strong style="color:${trendColor};">
                                ${dailyTrend}
                            </strong>
                        </div>

                        <div style="
                            display:grid;
                            grid-template-columns:repeat(auto-fit,minmax(230px,1fr));
                            gap:20px;
                            margin-top:25px;
                        ">
                            <div>
                                <h3 style="color:#00E5FF;">
                                    DEVICE INTELLIGENCE
                                </h3>
                                ${renderBreakdown(topDevices)}
                            </div>

                            <div>
                                <h3 style="color:#FFD700;">
                                    BROWSER INTELLIGENCE
                                </h3>
                                ${renderBreakdown(topBrowsers)}
                            </div>

                            <div>
                                <h3 style="color:#00FFA3;">
                                    GEOGRAPHIC TRAFFIC
                                </h3>
                                ${renderBreakdown(topCountries)}
                            </div>

                            <div>
                                <h3 style="color:#168BFF;">
                                    MOST VISITED PAGES
                                </h3>
                                ${renderBreakdown(topPages)}
                            </div>
                        </div>

                        <div style="
                            margin-top:30px;
                            border-top:1px solid #00E5FF22;
                            padding-top:20px;
                        ">
                            <h3 style="
                                color:#00E5FF;
                                letter-spacing:1px;
                            ">
                                RECENT VISITOR ACTIVITY
                            </h3>

                            <p style="color:#86A9C9;font-size:12px;">
                                Latest recorded website visits from Supabase
                            </p>
                        </div>
                    </div>
                `;

                rows.slice(0, 10).forEach((row, index) => {
                    const card = document.createElement("article");

                    card.className = "record-card";

                    card.style.cssText = `
                        background:#071426;
                        border:1px solid #168BFF44;
                        border-left:3px solid #00E5FF;
                        border-radius:10px;
                        padding:16px;
                        margin:12px 0;
                        color:#B8D7F2;
                        box-shadow:0 0 14px #00E5FF0D;
                    `;

                    const details = [
                        ["VISITOR", `SESSION ${String(index + 1).padStart(3, "0")}`],
                        ["VISITED", row.visited_at
                            ? new Date(row.visited_at).toLocaleString()
                            : "Unknown"],
                        ["PAGE", row.page_path || "Website"],
                        ["LOCATION", [
                            row.location_city,
                            row.location_region,
                            row.location_country
                        ].filter(Boolean).join(", ") || "Unknown"],
                        ["DEVICE", row.device_type || "Unknown"],
                        ["BROWSER", row.browser || "Unknown"]
                    ];

                    card.innerHTML = `
                        <div style="
                            color:#00E5FF;
                            font-family:monospace;
                            margin-bottom:12px;
                            letter-spacing:1px;
                        ">
                            ● VISITOR TRACE
                        </div>

                        ${details.map(([label, value]) => `
                            <p style="font-family:monospace;font-size:12px;">
                                <strong style="color:#168BFF;">
                                    ${escapeHTML(label)}:
                                </strong>
                                ${escapeHTML(value)}
                            </p>
                        `).join("")}
                    `;

                    visitorBox.appendChild(card);
                });
            }

            console.log("Digital website analytics loaded successfully.");

        } catch (error) {
            console.error("Website Analytics Error:", error);

            if (visitorBox) {
                visitorBox.innerHTML = `
                    <p class="error-message">
                        ${escapeHTML(error.message)}
                    </p>
                `;
            }
        }
    }
</escape>
## One important design detail

This code changes the graphs and adds digital analytics panels without changing your database tables. The device, browser, country, and page breakdowns use the columns already referenced in your current script.

**To complete the futuristic appearance, your graph containers should have a dark background and enough height** (around 300–350px each). If your existing CSS makes them too short or white, the new chart styling won't look as impressive as intended.

I can also provide a matching futuristic `admin.css` analytics theme that gives the whole analytics section a glowing digital command-centre appearance.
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

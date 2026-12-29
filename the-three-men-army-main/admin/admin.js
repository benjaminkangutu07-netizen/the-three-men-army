/* =========================================================
   THREE MEN ARMY — COMPLETE ADMIN DASHBOARD
   Authentication | Navigation | Content Management
   Events | Registrations | Partners | Analytics | Feedback
========================================================= */

(() => {
    "use strict";

    const db = window.supabaseClient ||
        (typeof supabaseClient !== "undefined" ? supabaseClient : null);
    const $ = id => document.getElementById(id);

    if (!db) {
        console.error("Supabase client not initialized. Check supabase-config.js.");
        return;
    }

    const esc = value => String(value ?? "").replace(/[&<>"']/g, ch => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[ch]);

    function message(text, color = "#16a34a") {
        const box = $("adminMessage") || $("loginMessage");
        if (box) {
            box.textContent = text;
            box.style.color = color;
        }
        console.log(text);
    }

    function errorMessage(error, container) {
        console.error("Admin Dashboard:", error);
        const text = error?.message || String(error);
        if (container) container.innerHTML = `<p class="error-message">${esc(text)}</p>`;
        else message(text, "#dc2626");
    }

    async function verifyAdmin() {
        const { data, error } = await db.auth.getSession();
        if (error) throw error;

        if (!data.session) {
            location.href = "login.html";
            return false;
        }

        const result = await db.rpc("is_admin");
        if (result.error) throw result.error;

        if (!result.data) {
            await db.auth.signOut();
            location.href = "login.html";
            return false;
        }

        return true;
    }

    async function logout() {
        const { error } = await db.auth.signOut();
        if (error) return errorMessage(error);
        location.href = "login.html";
    }

    function setupNavigation() {
        const links = document.querySelectorAll(".admin-navigation .nav-link");
        const sections = document.querySelectorAll(".admin-main .admin-section");

        function openSection(id) {
            if (!document.getElementById(id)?.classList.contains("admin-section")) {
                id = "overview";
            }

            sections.forEach(section =>
                section.classList.toggle("active", section.id === id)
            );

            links.forEach(link =>
                link.classList.toggle("active", link.getAttribute("href") === "#" + id)
            );
        }

        links.forEach(link => link.addEventListener("click", event => {
            const href = link.getAttribute("href") || "";
            if (!href.startsWith("#")) return;

            event.preventDefault();
            const id = href.slice(1);
            openSection(id);
            history.replaceState(null, "", "#" + id);
        }));

        openSection(location.hash.slice(1) || "overview");
    }

    async function rows(table, order = "created_at") {
        let request = db.from(table).select("*");

        if (order) {
            request = request.order(order, { ascending: false });
        }

        const { data, error } = await request;
        if (error) throw error;
        return data || [];
    }

    async function count(table) {
        const { count: total, error } = await db
            .from(table)
            .select("*", { count: "exact", head: true });

        if (error) throw error;
        return total || 0;
    }

    async function updateRecord(table, id, values) {
        try {
            const { data, error } = await db
                .from(table)
                .update(values)
                .eq("id", id)
                .select();

            if (error) throw error;

            if (!data?.length) {
                message("No record updated. Check its ID and Supabase permissions.", "#dc2626");
                return false;
            }

            message("Record updated successfully.");
            return true;
        } catch (error) {
            errorMessage(error);
            return false;
        }
    }

    async function deleteRecord(table, id) {
        try {
            const { error } = await db.from(table).delete().eq("id", id);
            if (error) throw error;

            message("Record deleted successfully.");
            return true;
        } catch (error) {
            errorMessage(error);
            return false;
        }
    }

    function render(box, list, renderer, empty = "No records found.") {
        if (box) {
            box.innerHTML = list.length
                ? list.map(renderer).join("")
                : `<p>${esc(empty)}</p>`;
        }
    }

    async function updateStats() {
        const mapping = {
            totalTeam: "team_members",
            totalProjects: "member_projects",
            totalGallery: "member_gallery",
            totalNews: "news",
            totalPartners: "partner_applications",
            totalVisits: "website_visits"
        };

        await Promise.all(Object.entries(mapping).map(async ([id, table]) => {
            if (!$(id)) return;

            try {
                $(id).textContent = await count(table);
            } catch (error) {
                $(id).textContent = "—";
                console.warn("Count failed:", table, error);
            }
        }));
    }

    async function loadTeam() {
        const box = $("teamContent");
        if (!box) return;

        try {
            const list = await rows("team_members");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.name)}</h3>
                <p>${esc(r.role)}</p>
                <p>${esc(r.bio)}</p>
                <p>Skills: ${esc(r.skills)}</p>
                <p>Achievements: ${esc(r.achievements)}</p>
                <button data-edit-team="${esc(r.id)}">Edit</button>
                <button data-delete-team="${esc(r.id)}">Delete</button>
            </article>`, "No team members found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadProjects() {
        const box = $("projectsContent");
        if (!box) return;

        try {
            const list = await rows("member_projects");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.description)}</p>
                <p>Technologies: ${esc(r.technologies)}</p>
                ${r.project_url ? `<a href="${esc(r.project_url)}" target="_blank" rel="noopener noreferrer">View Project</a>` : ""}
                <button data-edit-project="${esc(r.id)}">Edit</button>
                <button data-delete-project="${esc(r.id)}">Delete</button>
            </article>`, "No projects found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadGallery() {
        const box = $("galleryContent");
        if (!box) return;

        try {
            const list = await rows("member_gallery");

            render(box, list, r => `<article class="record-card">
                ${r.image_url ? `<img src="${esc(r.image_url)}" alt="${esc(r.caption || r.title || "Gallery photo")}" style="max-width:100%;height:auto">` : ""}
                <h3>${esc(r.caption || r.title || "Photo")}</h3>
                <p>${esc(r.description)}</p>
                <button data-delete-gallery="${esc(r.id)}">Delete</button>
            </article>`, "No gallery photos found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadNews() {
        const box = $("newsContentList");
        if (!box) return;

        try {
            const list = await rows("news");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.content)}</p>
                <p>Status: ${r.published ? "Published" : "Draft"}</p>
                <button data-edit-news="${esc(r.id)}">Edit</button>
                <button data-delete-news="${esc(r.id)}">Delete</button>
            </article>`, "No news articles found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadAchievements() {
        const box = $("achievementsContent");
        if (!box) return;

        try {
            const list = await rows("achievements");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.description)}</p>
                <p>Date: ${esc(r.date)}</p>
                <button data-edit-achievement="${esc(r.id)}">Edit</button>
                <button data-delete-achievement="${esc(r.id)}">Delete</button>
            </article>`, "No achievements found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }
async function loadEvents() {
    const box = $("eventsContent");
    if (!box) return;

    try {
        const list = await rows("events", "event_date");

        render(box, list, r => {
            const status = String(r.status || "draft").toLowerCase();
            const isPublished = status === "published";

            return `<article class="record-card">
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.description)}</p>
                <p>Date: ${esc(r.event_date)}</p>

<p>
    Time: ${esc(r.start_time || "Not specified")}
    ${r.end_time ? " - " + esc(r.end_time) : ""}
</p>

<p>Location: ${esc(r.location)}</p>
<p>Category: ${esc(r.category)}</p>
                <p>
                    Status:
                    <span class="event-status ${isPublished ? "published" : "draft"}">
                        ${isPublished ? "PUBLISHED" : "DRAFT"}
                    </span>
                </p>

                <button
                    data-toggle-event="${esc(r.id)}"
                    data-new-status="${isPublished ? "draft" : "published"}"
                    class="${isPublished ? "unpublish-button" : "publish-button"}">
                    ${isPublished ? "Unpublish" : "Publish"}
                </button>

                <button data-edit-event="${esc(r.id)}">Edit</button>
                <button data-delete-event="${esc(r.id)}">Delete</button>
            </article>`;
        }, "No events found.");

    } catch (e) {
        errorMessage(e, box);
    }
}

    async function loadEventRegistrations() {
        const box = $("eventRegistrationsContent");
        if (!box) return;

        try {
            const { data, error } = await db
                .from("event_registrations")
                .select("id,event_id,user_id,registered_at,status,attendance_status,attendee_name,attendee_email")
                .order("registered_at", { ascending: false });

            if (error) throw error;

            const registrations = data || [];
            const ids = [...new Set(registrations.map(r => r.event_id).filter(Boolean))];

            let eventRows = [];

            if (ids.length) {
                const result = await db
                    .from("events")
                    .select("id,title,event_date,location")
                    .in("id", ids);

                if (result.error) throw result.error;
                eventRows = result.data || [];
            }

            const eventMap = Object.fromEntries(eventRows.map(e => [e.id, e]));

            render(box, registrations, r => {
                const ev = eventMap[r.event_id] || {};

                return `<article class="record-card">
                    <h3>${esc(r.attendee_name || "Name unavailable")}</h3>
                    <p>Email: ${esc(r.attendee_email || "Not provided")}</p>
                    <p>Event: ${esc(ev.title || "Unknown event")}</p>
                    <p>Date: ${esc(ev.event_date)}</p>
                    <p>Location: ${esc(ev.location)}</p>
                    <p>Registration: ${esc(r.status || "registered")}</p>
                    <p>Attendance: ${esc(r.attendance_status || "pending")}</p>
                    <p>Registered: ${esc(r.registered_at ? new Date(r.registered_at).toLocaleString() : "")}</p>
                    <button data-attendance="attended" data-registration="${esc(r.id)}">Mark Attended</button>
                    <button data-attendance="absent" data-registration="${esc(r.id)}">Mark Absent</button>
                    <button data-attendance="pending" data-registration="${esc(r.id)}">Reset Attendance</button>
                </article>`;
            }, "No event registrations found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadPartners() {
        const box = $("partnersContent");
        if (!box) return;

        try {
            const list = await rows("partner_applications");
            const states = { pending: 0, approved: 0, rejected: 0 };

            list.forEach(r => {
                const s = String(r.status || "pending").toLowerCase();
                if (states[s] !== undefined) states[s]++;
            });

            if ($("pendingApplications")) $("pendingApplications").textContent = states.pending;
            if ($("approvedApplications")) $("approvedApplications").textContent = states.approved;
            if ($("rejectedApplications")) $("rejectedApplications").textContent = states.rejected;

            render(box, list, r => {
                const status = String(r.status || "pending").toLowerCase();

                const actions = status === "pending" ? `
                    <button class="approve-btn" data-partner-status="approved" data-partner-id="${esc(r.id)}">Approve</button>
                    <button class="reject-btn" data-partner-status="rejected" data-partner-id="${esc(r.id)}">Reject</button>` :
                    `<span class="application-status ${esc(status)}">${esc(status.toUpperCase())}</span>`;

                return `<article class="record-card">
                    <h3>${esc(r.full_name || r.name || "Applicant")}</h3>
                    <p>Email: ${esc(r.email)}</p>
                    <p>Status: ${esc(status.toUpperCase())}</p>
                    <div class="partner-actions">${actions}</div>
                </article>`;
            }, "No partner applications found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadResources() {
        const box = $("resourcesContent");
        if (!box) return;

        try {
            const list = await rows("shared_resources");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.description)}</p>
                <a href="${esc(r.url || "#")}" target="_blank" rel="noopener noreferrer">Open Resource</a>
                <button data-edit-resource="${esc(r.id)}">Edit</button>
                <button data-delete-resource="${esc(r.id)}">Delete</button>
            </article>`, "No shared resources found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadAnnouncements() {
        const box = $("announcementsContent");
        if (!box) return;

        try {
            const list = await rows("announcements");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.title)}</h3>
                <p>${esc(r.content)}</p>
                <button data-edit-announcement="${esc(r.id)}">Edit</button>
                <button data-delete-announcement="${esc(r.id)}">Delete</button>
            </article>`, "No announcements found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    async function loadFeedback() {
        const box = $("feedbackContent");
        if (!box) return;

        try {
            const list = await rows("feedback");

            render(box, list, r => `<article class="record-card">
                <h3>${esc(r.name || r.subject || "Feedback")}</h3>
                <p>Email: ${esc(r.email)}</p>
                <p>${esc(r.message || r.content)}</p>
            </article>`, "No website feedback found.");
        } catch (e) {
            errorMessage(e, box);
        }
    }

    // =========================================================
    // ANALYTICS
    // =========================================================

    let chart = null;
    let visits = [];
    let slideIndex = 0;
    let realtimeChannel = null;
    let slideTimer = null;

    const slides = [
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

    function visitDate(value) {
        const d = new Date(value);
        return Number.isNaN(d.getTime()) ? null : d;
    }

    function dayKey(d) {
        return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    }

    function chartData(index) {
        const labels = [];
        const values = [];

        if (index === 0) {
            for (let n = 6; n >= 0; n--) {
                const d = new Date();
                d.setDate(d.getDate() - n);

                labels.push(d.toLocaleDateString(undefined, {
                    weekday: "short",
                    month: "short",
                    day: "numeric"
                }));

                values.push(visits.filter(r => {
                    const v = visitDate(r.visited_at);
                    return v && dayKey(v) === dayKey(d);
                }).length);
            }
        } else if (index === 1) {
            for (let n = 5; n >= 0; n--) {
                const d = new Date();
                d.setDate(1);
                d.setMonth(d.getMonth() - n);

                labels.push(d.toLocaleDateString(undefined, {
                    month: "short",
                    year: "2-digit"
                }));

                values.push(visits.filter(r => {
                    const v = visitDate(r.visited_at);
                    return v && v.getFullYear() === d.getFullYear() &&
                        v.getMonth() === d.getMonth();
                }).length);
            }
        } else {
            const years = [
                ...new Set(
                    visits.map(r => visitDate(r.visited_at))
                        .filter(Boolean)
                        .map(d => d.getFullYear())
                )
            ].sort((a, b) => a - b);

            if (!years.length) years.push(new Date().getFullYear());

            years.forEach(y => {
                labels.push(String(y));
                values.push(visits.filter(r =>
                    visitDate(r.visited_at)?.getFullYear() === y
                ).length);
            });
        }

        return { labels, values };
    }

    function showSlide(index) {
        const stage = $("analyticsChartStage");
        const canvas = $("digitalAnalyticsChart");

        if (!stage || !canvas || typeof Chart === "undefined") {
            console.warn("Analytics chart area or Chart.js missing.");
            return;
        }

        slideIndex = (index + slides.length) % slides.length;
        const slide = slides[slideIndex];

        stage.classList.add("switching");
        clearTimeout(slideTimer);

        slideTimer = setTimeout(() => {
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

            document.querySelectorAll(".analytics-dot").forEach((dot, i) => {
                dot.classList.toggle("active", i === slideIndex);
                dot.setAttribute("aria-pressed", String(i === slideIndex));
            });

            if (chart) chart.destroy();

            const { labels, values } = chartData(slideIndex);
            const ctx = canvas.getContext("2d");
            const gradient = ctx.createLinearGradient(
                0, 0, 0, stage.clientHeight || 350
            );

            gradient.addColorStop(0, "rgba(0,119,204,.28)");
            gradient.addColorStop(1, "rgba(0,119,204,.02)");

            const colors = [
                "#0877d1", "#16a3e0", "#5b7cfa",
                "#13a89e", "#e5a11a", "#845ef7"
            ];

            chart = new Chart(ctx, {
                type: slide.type,
                data: {
                    labels,
                    datasets: [{
                        label: "Website Views",
                        data: values,
                        borderColor: "#0877d1",
                        backgroundColor: slide.type === "line"
                            ? gradient
                            : labels.map((_, i) => colors[i % colors.length]),
                        borderWidth: 3,
                        borderRadius: slide.type === "bar" ? 7 : 0,
                        tension: .35,
                        fill: slide.type === "line",
                        pointBackgroundColor: "#fff",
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
                        duration: 700,
                        easing: "easeOutQuart"
                    },
                    interaction: {
                        intersect: false,
                        mode: "index"
                    },
                    plugins: {
                        legend: {
                            labels: {
                                color: "#243b53",
                                usePointStyle: true
                            }
                        },
                        tooltip: {
                            backgroundColor: "#fff",
                            titleColor: "#06366b",
                            bodyColor: "#243b53",
                            borderColor: "#cbdbea",
                            borderWidth: 1,
                            padding: 12
                        }
                    },
                    scales: {
                        x: {
                            ticks: { color: "#526579" },
                            grid: { color: "rgba(100,130,160,.10)" }
                        },
                        y: {
                            beginAtZero: true,
                            ticks: {
                                color: "#526579",
                                precision: 0
                            },
                            grid: { color: "rgba(100,130,160,.14)" }
                        }
                    }
                }
            });

            stage.classList.remove("switching");
        }, 150);
    }

    function renderVisitors() {
        const tbody = $("recentWebsiteVisitors");
        if (!tbody) return;

        const latest = [...visits]
            .filter(r => r.visited_at)
            .sort((a, b) => new Date(b.visited_at) - new Date(a.visited_at))
            .slice(0, 10);

        if (!latest.length) {
            tbody.innerHTML = `<tr><td colspan="5">No website views have been recorded yet.</td></tr>`;
            return;
        }

        tbody.innerHTML = latest.map((r, i) => {
            const d = visitDate(r.visited_at);

            return `<tr>
                <td>${i + 1}</td>
                <td>${esc(r.location_city || "Unknown City")}</td>
                <td>${esc(r.location_country || "Unknown Country")}</td>
                <td>${esc(r.device_type || "Unknown Device")}</td>
                <td>${esc(d ? d.toLocaleString() : "Unknown date")}</td>
            </tr>`;
        }).join("");
    }

    async function loadAnalytics() {
        const { data, error } = await db
            .from("website_visits")
            .select("*")
            .order("visited_at", { ascending: false });

        if (error) {
            console.error("Analytics query failed:", error);

            if ($("recentWebsiteVisitors")) {
                $("recentWebsiteVisitors").innerHTML =
                    `<tr><td colspan="5">Unable to load visitor data. Check Supabase policies.</td></tr>`;
            }

            return;
        }

        visits = data || [];

        const today = dayKey(new Date());

        const todayTotal = visits.filter(r => {
            const d = visitDate(r.visited_at);
            return d && dayKey(d) === today;
        }).length;

        if ($("analyticsTotalVisits")) {
            $("analyticsTotalVisits").textContent = visits.length.toLocaleString();
        }

        if ($("analyticsTodayVisits")) {
            $("analyticsTodayVisits").textContent = todayTotal.toLocaleString();
        }

        renderVisitors();
        showSlide(slideIndex);
    }

    function setupAnalyticsControls() {
        $("analyticsPrev")?.addEventListener("click", () =>
            showSlide(slideIndex - 1)
        );

        $("analyticsNext")?.addEventListener("click", () =>
            showSlide(slideIndex + 1)
        );

        document.querySelectorAll(".analytics-dot").forEach(dot => {
            dot.addEventListener("click", () => {
                const n = Number(dot.dataset.slide);
                if (Number.isInteger(n)) showSlide(n);
            });
        });

        const stage = $("analyticsChartStage");

        if (stage) {
            let startX = 0;

            stage.addEventListener("touchstart", e => {
                startX = e.changedTouches[0].screenX;
            }, { passive: true });

            stage.addEventListener("touchend", e => {
                const diff = e.changedTouches[0].screenX - startX;

                if (Math.abs(diff) > 55) {
                    showSlide(slideIndex + (diff < 0 ? 1 : -1));
                }
            }, { passive: true });
        }
    }

    function startRealtime() {
        if (realtimeChannel) return;

        realtimeChannel = db.channel("admin-live-website-visits")
            .on("postgres_changes", {
                event: "INSERT",
                schema: "public",
                table: "website_visits"
            }, payload => {
                if (!payload?.new) return;

                visits.unshift(payload.new);
                visits.sort((a, b) =>
                    new Date(b.visited_at) - new Date(a.visited_at)
                );

                renderVisitors();
                showSlide(slideIndex);

                if ($("analyticsTotalVisits")) {
                    $("analyticsTotalVisits").textContent = visits.length.toLocaleString();
                }

                const d = visitDate(payload.new.visited_at);

                if (d && dayKey(d) === dayKey(new Date()) && $("analyticsTodayVisits")) {
                    const n = Number(
                        $("analyticsTodayVisits").textContent.replace(/,/g, "")
                    ) || 0;

                    $("analyticsTodayVisits").textContent = (n + 1).toLocaleString();
                }
            })
            .subscribe(status => {
                if (status === "SUBSCRIBED") {
                    console.log("Live website visit updates connected.");
                }

                if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
                    console.warn("Realtime visitor updates unavailable:", status);
                }
            });
    }

    // =========================================================
    // FORMS
    // =========================================================

    function setupSaveForm(formId, table, fields, idField) {
        const form = $(formId);
        if (!form) return;

        form.addEventListener("submit", async event => {
            event.preventDefault();

            try {
                const record = {};

                fields.forEach(([column, elementId]) => {
                    const el = $(elementId);

                    if (el) {
                        record[column] = el.type === "checkbox"
                            ? el.checked
                            : el.value.trim();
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

                message("Record saved successfully.");
                await refreshAll();
            } catch (e) {
                errorMessage(e);
            }
        });
    }

    async function editRecord(table, id, mapping) {
        try {
            const { data, error } = await db
                .from(table)
                .select("*")
                .eq("id", id)
                .single();

            if (error) throw error;

            mapping.forEach(([column, elementId]) => {
                const el = $(elementId);

                if (el) {
                    if (el.type === "checkbox") {
                        el.checked = Boolean(data[column]);
                    } else {
                        el.value = data[column] ?? "";
                    }
                }
            });

            message("Record loaded for editing.");
        } catch (e) {
            errorMessage(e);
        }
    }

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

        const form = $("newsForm");

        if (form) {
            form.addEventListener("submit", async event => {
                event.preventDefault();

                try {
                    const record = {
                        title: $("newsTitle")?.value.trim() || "",
                        content: $("newsContentInput")?.value.trim() ||
                            $("newsContent")?.value.trim() || "",
                        image_url: $("newsImage")?.value.trim() || "",
                        published: $("newsPublished")?.checked || false
                    };

                    const id = $("newsId")?.value;

                    const result = id
                        ? await db.from("news").update(record).eq("id", id)
                        : await db.from("news").insert(record);

                    if (result.error) throw result.error;

                    form.reset();

                    if ($("newsId")) {
                        $("newsId").value = "";
                    }

                    message("News article saved successfully.");
                    await refreshAll();
                } catch (e) {
                    errorMessage(e);
                }
            });
        }
    }

    // =========================================================
    // EDIT / DELETE / PARTNER / ATTENDANCE ACTIONS
    // =========================================================

    function setupActions() {
        document.addEventListener("click", async event => {
            const target = event.target.closest("button");
            if (!target) return;
           // PUBLISH / UNPUBLISH EVENT
if (target.dataset.toggleEvent) {
    const eventId = target.dataset.toggleEvent;
    const newStatus = target.dataset.newStatus;

    const actionName = newStatus === "published"
        ? "Publish this event?"
        : "Unpublish this event?";

    if (!confirm(actionName)) return;

    try {
        const { error } = await db
            .from("events")
            .update({ status: newStatus })
            .eq("id", eventId);

        if (error) throw error;

        alert(
            newStatus === "published"
                ? "Event published successfully!"
                : "Event returned to draft successfully!"
        );

        await loadEvents();
        await updateStats();

    } catch (e) {
        errorMessage(e);
    }

    return;
}

            const deleteActions = [
                ["deleteTeam", "team_members", loadTeam],
                ["deleteProject", "member_projects", loadProjects],
                ["deleteGallery", "member_gallery", loadGallery],
                ["deleteNews", "news", loadNews],
                ["deleteAchievement", "achievements", loadAchievements],
                ["deleteEvent", "events", loadEvents],
                ["deleteResource", "shared_resources", loadResources],
                ["deleteAnnouncement", "announcements", loadAnnouncements]
            ];

            for (const [key, table, reload] of deleteActions) {
                if (target.dataset[key]) {
                    if (!confirm("Delete this record? This action cannot be undone.")) {
                        return;
                    }

                    if (await deleteRecord(table, target.dataset[key])) {
                        await reload();
                        await updateStats();

                        if (table === "events") {
                            await loadEventRegistrations();
                        }
                    }

                    return;
                }
            }

            const editActions = [
                ["editTeam", "team_members", [
                    ["name", "teamName"],
                    ["role", "teamRole"],
                    ["bio", "teamBio"],
                    ["skills", "teamSkills"],
                    ["achievements", "teamAchievements"],
                    ["image_url", "teamImage"]
                ], "teamMemberId"],

                ["editProject", "member_projects", [
                    ["title", "projectTitle"],
                    ["description", "projectDescription"],
                    ["technologies", "projectTechnologies"],
                    ["project_url", "projectLink"]
                ], "projectId"],

                ["editNews", "news", [
                    ["title", "newsTitle"],
                    ["content", "newsContentInput"],
                    ["image_url", "newsImage"],
                    ["published", "newsPublished"]
                ], "newsId"],

                ["editAchievement", "achievements", [
                    ["title", "achievementTitle"],
                    ["description", "achievementDescription"],
                    ["date", "achievementDate"]
                ], "achievementId"],

                ["editEvent", "events", [
                    ["title", "eventTitle"],
                    ["description", "eventDescription"],
                    ["location", "eventLocation"],
                    ["event_date", "eventDate"],
                    ["start_time", "eventStartTime"],
                    ["end_time", "eventEndTime"],
                    ["category", "eventCategory"],
                    ["status", "eventStatus"]
                ], "eventId"],

                ["editResource", "shared_resources", [
                    ["title", "resourceTitle"],
                    ["description", "resourceDescription"],
                    ["url", "resourceURL"],
                    ["category", "resourceCategory"]
                ], "resourceId"],

                ["editAnnouncement", "announcements", [
                    ["title", "announcementTitle"],
                    ["content", "announcementContent"]
                ], "announcementId"]
            ];

            for (const [key, table, mapping, idField] of editActions) {
                if (target.dataset[key]) {
                    await editRecord(table, target.dataset[key], mapping);

                    if ($(idField)) {
                        $(idField).value = target.dataset[key];
                    }

                    return;
                }
            }

            if (target.dataset.attendance && target.dataset.registration) {
                const status = target.dataset.attendance;

                if (!["attended", "absent", "pending"].includes(status)) {
                    return alert("Invalid attendance status.");
                }

                if (await updateRecord(
                    "event_registrations",
                    target.dataset.registration,
                    { attendance_status: status }
                )) {
                    await loadEventRegistrations();
                }

                return;
            }

            if (target.dataset.partnerStatus && target.dataset.partnerId) {
                const status = target.dataset.partnerStatus;
                const id = target.dataset.partnerId;

                if (!["approved", "rejected"].includes(status)) {
                    return alert("Invalid application status.");
                }

                target.disabled = true;

                const oldText = target.textContent;
                target.textContent = "Saving...";

                try {
                    const { data, error } = await db
                        .from("partner_applications")
                        .update({ status })
                        .eq("id", id)
                        .select();

                    if (error) throw error;

                    if (!data?.length) {
                        throw new Error("No application updated. Check ID and admin RLS permissions.");
                    }

                    message(`Application successfully ${status}.`);
                    await loadPartners();
                    await updateStats();
                } catch (e) {
                    alert("Partner application update failed: " + (e.message || e));
                } finally {
                    target.disabled = false;
                    target.textContent = oldText;
                }
            }
        });
    }

    // =========================================================
    // REFRESH AND STARTUP
    // =========================================================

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
            loadAnalytics()
        ]);
    }

    async function initializeDashboard() {
        try {
            if (!await verifyAdmin()) return;

            setupNavigation();
            setupAnalyticsControls();
            setupForms();
            setupActions();

            const logoutButton = $("logoutButton") ||
                document.querySelector("[data-admin-logout]");

            logoutButton?.addEventListener("click", logout);

            await refreshAll();
            startRealtime();

            console.log("THREE MEN ARMY Admin Dashboard initialized.");
        } catch (e) {
            errorMessage(e);
            console.error("Dashboard initialization failed:", e);
        }
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", initializeDashboard, { once: true });
    } else {
        initializeDashboard();
    }
})();

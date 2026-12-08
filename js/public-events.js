
// =====================================
// PUBLIC EVENTS AND ACTIVITIES
// =====================================

async function loadPublicEvents() {
    const container = document.getElementById("publicEventsList");

    if (!container) return;

    try {
        const { data: events, error } = await supabaseClient
            .from("events")
            .select("*")
            .eq("status", "published")
            .gte("event_date", new Date().toISOString().split("T")[0])
            .order("event_date", { ascending: true });

        if (error) throw error;

        if (!events || events.length === 0) {
            container.innerHTML =
                "<p>No upcoming events at the moment. Please check again soon.</p>";
            return;
        }

        container.innerHTML = events.map(event => `
            <div class="tma-event-card">
                <h3>${escapeHTML(event.title)}</h3>
                <p>${escapeHTML(event.description || "")}</p>

                <p><strong>📍 Location:</strong>
                    ${escapeHTML(event.location || "To be announced")}
                </p>

                <p><strong>📅 Date:</strong>
                    ${escapeHTML(event.event_date)}
                </p>

                <p><strong>🕒 Time:</strong>
                    ${escapeHTML(event.start_time || "To be announced")}
                    ${event.end_time ? " - " + escapeHTML(event.end_time) : ""}
                </p>

                <span class="event-category">
                    ${escapeHTML(event.category || "General")}
                </span>

                <div class="event-registration">
                    <button
                        type="button"
                        class="register-event-btn"
                        data-event-id="${event.id}">
                        REGISTER FOR EVENT
                    </button>
                </div>
            </div>
        `).join("");

        // CONNECT REGISTRATION BUTTONS
        container.querySelectorAll(".register-event-btn").forEach(button => {

            button.addEventListener("click", async function() {
                const eventId = this.dataset.eventId;

                try {
                    let user = null;

                    // CHECK LOGIN SESSION
                    const { data: sessionData, error: sessionError } =
                        await supabaseClient.auth.getSession();

                    if (sessionError) throw sessionError;

                    const session = sessionData?.session;

                    if (session) {
                        const { data, error } =
                            await supabaseClient.auth.getUser();

                        if (error) throw error;

                        user = data?.user || null;
                    }

                    const registrationData = {
                        event_id: eventId,
                        user_id: null,
                        attendee_name: null,
                        attendee_email: null
                    };

                    // APPROVED PARTNER
                    if (user) {
                        const { data: isPartner, error: partnerError } =
                            await supabaseClient.rpc("is_partner");

                        if (partnerError) throw partnerError;

                        if (!isPartner) {
                            alert("Your account is not an approved partner. Please use a public visitor registration instead.");
                            return;
                        }

                        registrationData.user_id = user.id;
                    }

                    // PUBLIC VISITOR
                    else {
                        const attendeeName = prompt("Enter your full name:");

                        if (!attendeeName || !attendeeName.trim()) return;

                        const attendeeEmail = prompt("Enter your email address:");

                        if (!attendeeEmail || !attendeeEmail.trim()) return;

                        const email = attendeeEmail.trim().toLowerCase();

                        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                            alert("Please enter a valid email address.");
                            return;
                        }

                        registrationData.attendee_name = attendeeName.trim();
                        registrationData.attendee_email = email;
                    }

                    // SAVE REGISTRATION
                    const { error } = await supabaseClient
                        .from("event_registrations")
                        .insert([registrationData]);

                    if (error) throw error;

                    alert("Event registration successful!");

                    this.textContent = "REGISTERED";
                    this.disabled = true;

                } catch (error) {
                    console.error("Event registration error:", error);
                    alert("Registration failed: " + error.message);
                }
            });
        });

    } catch (error) {
        console.error("Public events loading error:", error);

        container.innerHTML =
            "<p>Unable to load events at the moment.</p>";
    }
}

document.addEventListener("DOMContentLoaded", loadPublicEvents);


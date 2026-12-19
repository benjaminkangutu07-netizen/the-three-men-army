
async function loadEventRegistrations() {
    const container = document.getElementById("eventRegistrationsContent");

    if (!container) return;

    try {
        const { data, error } = await db
            .from("event_registrations")
            .select("*")
            .order("registered_at", { ascending: false });

        if (error) throw error;

        registrationsCache = data || [];

        if (!registrationsCache.length) {
            renderEmpty(container, "No event registrations found yet.");
            return;
        }

        // Load event details to show the event title instead of only its ID.
        const eventIds = [
            ...new Set(
                registrationsCache
                    .map(item => item.event_id)
                    .filter(Boolean)
            )
        ];

        let eventLookup = {};

        if (eventIds.length > 0) {
            const { data: events, error: eventsError } = await db
                .from("events")
                .select("id, title, event_date, location")
                .in("id", eventIds);

            if (eventsError) throw eventsError;

            (events || []).forEach(event => {
                eventLookup[event.id] = event;
            });
        }

        container.innerHTML = registrationsCache.map(item => {
            const event = eventLookup[item.event_id];

            return `
                <div class="management-card">
                    <h3>${escapeHTML(item.attendee_name || "Name unavailable")}</h3>

                    <p>
                        <strong>Email:</strong>
                        ${escapeHTML(item.attendee_email || "Not provided")}
                    </p>

                    <p>
                        <strong>Event:</strong>
                        ${escapeHTML(event?.title || "Event unavailable")}
                    </p>

                    <p>
                        <strong>Event Date:</strong>
                        ${escapeHTML(formatDate(event?.event_date))}
                    </p>

                    <p>
                        <strong>Location:</strong>
                        ${escapeHTML(event?.location || "Not specified")}
                    </p>

                    <p>
                        <strong>Registration Status:</strong>
                        ${escapeHTML(item.status || "registered")}
                    </p>

                    <p>
                        <strong>Attendance:</strong>
                        ${escapeHTML(item.attendance_status || "pending")}
                    </p>

                    <p>
                        <strong>Registered On:</strong>
                        ${escapeHTML(formatDate(item.registered_at))}
                    </p>
                </div>
            `;
        }).join("");

        console.log("Event registrations loaded successfully.");

    } catch (error) {
        console.error("Event registrations error:", error);

        renderEmpty(
            container,
            "Unable to load event registrations. Check the database permissions or connection."
        );
    }
}

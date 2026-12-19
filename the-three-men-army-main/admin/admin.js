
async function loadEventRegistrations() {
    const container = document.getElementById("eventRegistrationsContent");

    if (!container) {
        console.warn("Event registrations container was not found.");
        return;
    }

    // Safely escape text before inserting it into HTML.
    const safeText = (value) => {
        const text = String(value ?? "");
        return text.replace(/[&<>"']/g, (character) => {
            const entities = {
                "&": "&amp;",
                "<": "&lt;",
                ">": "&gt;",
                '"': "&quot;",
                "'": "&#39;"
            };

            return entities[character];
        });
    };

    // Format dates safely.
    const formatRegistrationDate = (value) => {
        if (!value) return "Not available";

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "Invalid date";
        }

        return date.toLocaleString();
    };

    // Show empty/error messages without relying on other functions.
    const showMessage = (message) => {
        container.innerHTML = `
            <div class="management-card">
                <p>${safeText(message)}</p>
            </div>
        `;
    };

    try {
        container.innerHTML = `
            <div class="management-card">
                <p>Loading event registrations...</p>
            </div>
        `;

        // Fetch registrations.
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

        if (error) {
            throw error;
        }

        registrationsCache = Array.isArray(data) ? data : [];

        if (registrationsCache.length === 0) {
            showMessage("No event registrations found yet.");
            console.log("No event registrations found.");
            return;
        }

        // Collect unique event IDs.
        const eventIds = [
            ...new Set(
                registrationsCache
                    .map(registration => registration.event_id)
                    .filter(Boolean)
            )
        ];

        // Create event lookup table.
        const eventLookup = {};

        if (eventIds.length > 0) {
            const { data: events, error: eventsError } = await db
                .from("events")
                .select("id, title, event_date, location")
                .in("id", eventIds);

            if (eventsError) {
                throw eventsError;
            }

            (events || []).forEach(event => {
                eventLookup[event.id] = event;
            });
        }

        // Display registrations.
        container.innerHTML = registrationsCache.map(registration => {
            const event = eventLookup[registration.event_id] || {};

            const attendeeName =
                registration.attendee_name || "Name unavailable";

            const attendeeEmail =
                registration.attendee_email || "Not provided";

            const eventTitle =
                event.title || "Event unavailable";

            const eventDate =
                event.event_date
                    ? formatRegistrationDate(event.event_date)
                    : "Not available";

            const eventLocation =
                event.location || "Not specified";

            const registrationStatus =
                registration.status || "registered";

            const attendanceStatus =
                registration.attendance_status || "pending";

            const registeredOn =
                formatRegistrationDate(registration.registered_at);

            return `
                <div class="management-card event-registration-card">

                    <h3>${safeText(attendeeName)}</h3>

                    <p>
                        <strong>Email:</strong>
                        ${safeText(attendeeEmail)}
                    </p>

                    <p>
                        <strong>Event:</strong>
                        ${safeText(eventTitle)}
                    </p>

                    <p>
                        <strong>Event Date:</strong>
                        ${safeText(eventDate)}
                    </p>

                    <p>
                        <strong>Location:</strong>
                        ${safeText(eventLocation)}
                    </p>

                    <p>
                        <strong>Registration Status:</strong>
                        ${safeText(registrationStatus)}
                    </p>

                    <p>
                        <strong>Attendance:</strong>
                        ${safeText(attendanceStatus)}
                    </p>

                    <p>
                        <strong>Registered On:</strong>
                        ${safeText(registeredOn)}
                    </p>

                </div>
            `;
        }).join("");

        console.log(
            `Event registrations loaded successfully: ${registrationsCache.length}`
        );

    } catch (error) {
        console.error("Event registrations error:", error);

        const errorMessage =
            error?.message ||
            error?.details ||
            error?.hint ||
            "Unknown database or connection error.";

        showMessage(
            "Unable to load event registrations. Error: " + errorMessage
        );
    }
}

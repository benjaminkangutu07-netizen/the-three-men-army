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

                <p>${escapeHTML(event.description)}</p>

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
    ${escapeHTML(event.category)}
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
// CONNECT EVENT REGISTRATION BUTTONS
container.querySelectorAll(".register-event-btn").forEach(button => {

    button.addEventListener("click", async function() {

        const eventId = this.dataset.eventId;

        try {
            const { data: { user }, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError) throw userError;

            if (!user) {
                alert("Please sign in to your approved partner account first.");
                return;
            }

            const { data: isPartner, error: partnerError } =
                await supabaseClient.rpc("is_partner");

            if (partnerError) throw partnerError;
console.log("Current user:", user.id);
console.log("Partner check result:", isPartner);
            if (!isPartner) {
                alert("Only approved partners can register for events.");
                return;
            }

            const { error } = await supabaseClient
                .from("event_registrations")
                .insert([{
                    event_id: eventId,
                    user_id: user.id
                }]);

            if (error) {
                if (error.code === "23505") {
                    alert("You have already registered for this event.");
                    return;
                }

                throw error;
            }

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
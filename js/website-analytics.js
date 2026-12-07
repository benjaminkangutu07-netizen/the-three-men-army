
/* =====================================
   THREE MEN ARMY
   WEBSITE ANALYTICS TRACKING
===================================== */

async function recordWebsiteVisit() {

    try {

        const storageKey = "tma_visitor_id";

        let visitorId = localStorage.getItem(storageKey);

        // Create an anonymous visitor ID if none exists.
        if (!visitorId) {
            visitorId = crypto.randomUUID();
            localStorage.setItem(storageKey, visitorId);
        }

        // Record the page visit in Supabase.
        const { error } = await supabaseClient
            .from("website_visits")
            .insert({
                visitor_id: visitorId,
                page_path: window.location.pathname
            });

        if (error) {
            throw error;
        }

        console.log("Website visit recorded successfully.");

    } catch (error) {

        console.error("Website Analytics Error:", error);

    }

}

// Start tracking.
recordWebsiteVisit();

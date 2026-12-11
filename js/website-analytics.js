
/* =====================================
   THREE MEN ARMY
   WEBSITE ANALYTICS TRACKING
   LOCATION + DEVICE DETECTION
===================================== */

async function recordWebsiteVisit() {

    try {

        // EXCLUDE ADMIN SESSIONS
        const { data: { session } } =
            await supabaseClient.auth.getSession();

        if (session) {

            const { data: isAdmin, error } =
                await supabaseClient.rpc("is_admin");

            if (!error && isAdmin === true) {

                console.log(
                    "Admin excluded from visitor analytics."
                );

                return;
            }
        }

        // ANONYMOUS VISITOR ID
        const storageKey = "tma_visitor_id";

        let visitorId = localStorage.getItem(storageKey);

        if (!visitorId) {

            visitorId = crypto.randomUUID();

            localStorage.setItem(
                storageKey,
                visitorId
            );
        }

        // DEVICE INFORMATION
        const userAgent = navigator.userAgent || "";

        let deviceType = "Desktop";

        if (/tablet|ipad/i.test(userAgent)) {

            deviceType = "Tablet";

        } else if (/mobile|android|iphone|ipod/i.test(userAgent)) {

            deviceType = "Mobile";
        }

        // OPERATING SYSTEM
        let operatingSystem = "Unknown";

        if (/Windows/i.test(userAgent)) {

            operatingSystem = "Windows";

        } else if (/Android/i.test(userAgent)) {

            operatingSystem = "Android";

        } else if (/iPhone|iPad|iPod/i.test(userAgent)) {

            operatingSystem = "iOS";

        } else if (/Mac OS X|Macintosh/i.test(userAgent)) {

            operatingSystem = "macOS";

        } else if (/Linux/i.test(userAgent)) {

            operatingSystem = "Linux";
        }

        // BROWSER
        let browser = "Unknown";

        if (/Edg\//i.test(userAgent)) {

            browser = "Microsoft Edge";

        } else if (/OPR\/|Opera/i.test(userAgent)) {

            browser = "Opera";

        } else if (/Firefox\//i.test(userAgent)) {

            browser = "Firefox";

        } else if (/Chrome\//i.test(userAgent)) {

            browser = "Chrome";

        } else if (/Safari\//i.test(userAgent)) {

            browser = "Safari";
        }

        // APPROXIMATE IP LOCATION
        let country = null;
        let region = null;
        let city = null;

        const controller = new AbortController();

        const timeout = setTimeout(() => {
            controller.abort();
        }, 8000);

        try {

            const response = await fetch(
                "https://ipwho.is/",
                {
                    signal: controller.signal
                }
            );

            if (!response.ok) {

                throw new Error(
                    "Location service returned HTTP " +
                    response.status
                );
            }

            const locationData = await response.json();

            if (locationData.success === true) {

                country = locationData.country || null;
                region = locationData.region || null;
                city = locationData.city || null;

            } else {

                console.warn(
                    "Location service could not identify the visitor."
                );
            }

        } catch (locationError) {

            console.warn(
                "Visitor location unavailable:",
                locationError.message
            );

        } finally {

            clearTimeout(timeout);
        }

        // CHECK INFORMATION BEFORE SAVING
        console.log(
            "VISITOR INFORMATION BEFORE SAVING:",
            {
                country,
                region,
                city,
                deviceType,
                operatingSystem,
                browser
            }
        );

        // SAVE VISITOR INFORMATION
        const { error } = await supabaseClient
            .from("website_visits")
            .insert({

                visitor_id: visitorId,

                page_path: window.location.pathname,

                location_country: country,
                location_region: region,
                location_city: city,

                device_type: deviceType,
                operating_system: operatingSystem,
                browser: browser

            });

        if (error) throw error;

        // SUCCESS MESSAGE
        console.log(
            "Website visit recorded successfully.",
            {
                country,
                region,
                city,
                deviceType,
                operatingSystem,
                browser
            }
        );

    } catch (error) {

        console.error(
            "Website Analytics Error:",
            error
        );
    }
}

// START WEBSITE ANALYTICS
recordWebsiteVisit();


document.addEventListener("DOMContentLoaded", () => {

    const loginForm = document.getElementById("partnerLoginForm");
    const loginMessage = document.getElementById("loginMessage");

    if (!loginForm || !loginMessage) return;

    let isSigningIn = false;

    loginForm.addEventListener("submit", async (event) => {
        event.preventDefault();

        if (isSigningIn) return;

        const email = loginForm.elements.namedItem("email").value.trim();
        const password = loginForm.elements.namedItem("password").value;
        const loginButton = loginForm.querySelector('button[type="submit"]');

        if (!email || !password) {
            loginMessage.textContent = "Please enter your email and password.";
            return;
        }

        isSigningIn = true;
        if (loginButton) loginButton.disabled = true;

        loginMessage.textContent = "Verifying your account...";

        try {
            const { error: signInError } =
                await supabaseClient.auth.signInWithPassword({
                    email,
                    password
                });

            if (signInError) throw signInError;

            const { data: isPartner, error: partnerError } =
                await supabaseClient.rpc("is_partner");

            if (partnerError) throw partnerError;

            if (isPartner !== true) {
                await supabaseClient.auth.signOut();

                loginMessage.textContent =
                    "Your account has not been approved for partner access.";

                return;
            }

            loginMessage.textContent = "Sign-in successful!";

            window.location.href = "members/portal.html";

        } catch (error) {
            console.error("Partner sign-in error:", error);

            loginMessage.textContent =
                "Sign-in failed. Check your credentials or contact the administrator.";

        } finally {
            isSigningIn = false;
            if (loginButton) loginButton.disabled = false;
        }
    });
});

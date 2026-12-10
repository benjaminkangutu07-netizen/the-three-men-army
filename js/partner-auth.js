
document.addEventListener("DOMContentLoaded", () => {

    // EXISTING LOGIN ELEMENTS
    const loginForm = document.getElementById("partnerLoginForm");
    const loginMessage = document.getElementById("loginMessage");

    // NEW REGISTRATION ELEMENTS
    const registerForm = document.getElementById("partnerRegisterForm");
    const registerMessage = document.getElementById("registerMessage");

    // =====================================
    // PARTNER SIGN IN
    // =====================================

    if (loginForm && loginMessage) {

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
    }
// =====================================
// FORGOT PARTNER PASSWORD
// =====================================

const forgotPasswordLink =
    document.getElementById("forgotPasswordLink");

if (forgotPasswordLink) {

    forgotPasswordLink.addEventListener("click", async (event) => {

        event.preventDefault();

        const email = prompt(
            "Enter your registered partner email address:"
        );

        if (!email || !email.trim()) {
            alert("Please enter your email address.");
            return;
        }

        const { error } =
            await supabaseClient.auth.resetPasswordForEmail(
                email.trim(),
                {
         redirectTo:
    "https://benjaminkangutu07-netizen.github.io/the-three-men-army/update-password.html"
                }
            );

        if (error) {
            console.error("Password reset error:", error);
            alert("Unable to send password reset email: " + error.message);
            return;
        }

        alert(
            "Password reset instructions have been sent. Check your email."
        );

    });

}
    // =====================================
    // CREATE PARTNER ACCOUNT
    // =====================================

    if (registerForm && registerMessage) {

        let isRegistering = false;

        registerForm.addEventListener("submit", async (event) => {
            event.preventDefault();

            if (isRegistering) return;

            const fullName = registerForm.elements.namedItem("full_name").value.trim();
            const email = registerForm.elements.namedItem("email").value.trim();
            const phone = registerForm.elements.namedItem("phone").value.trim();
            const institution = registerForm.elements.namedItem("institution").value.trim();
            const password = registerForm.elements.namedItem("password").value;

            const registerButton = registerForm.querySelector('button[type="submit"]');

            if (!fullName || !email || !phone || !institution || !password) {
                registerMessage.textContent = "Please complete all fields.";
                return;
            }

            if (password.length < 8) {
                registerMessage.textContent = "Your password must contain at least 8 characters.";
                return;
            }

            isRegistering = true;

            if (registerButton) registerButton.disabled = true;

            registerMessage.textContent = "Creating your account...";

            try {

                const { data, error } = await supabaseClient.auth.signUp({
                    email,
                    password,
                    options: {
                        data: {
                            application_type: "partner",
                            full_name: fullName,
                            phone: phone,
                            institution: institution
                        }
                    }
                });

                if (error) throw error;

                registerMessage.textContent =
                    "Registration submitted! Check your email to confirm your account. Your partner application is pending administrator approval.";

                registerForm.reset();

            } catch (error) {

                console.error("Partner registration error:", error);

                registerMessage.textContent =
                    "Registration failed: " + error.message;

            } finally {

                isRegistering = false;

                if (registerButton) registerButton.disabled = false;
            }
        });
    }

});

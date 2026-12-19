
"use strict";

/* ==========================================
   THREE MEN ARMY AI ASSISTANT
   Secure Member Authentication and AI Chat
   Markdown Formatting + Gemini Integration
========================================== */

const chatMessages = document.getElementById("chatMessages");
const userPrompt = document.getElementById("userPrompt");
const sendButton = document.getElementById("sendButton");
const clearButton = document.getElementById("clearButton");
const statusMessage = document.getElementById("statusMessage");

let conversationHistory = [];
let isSending = false;
let memberVerified = false;

/* ==========================================
   SAFE MESSAGE DISPLAY
   Markdown is rendered only for AI responses
========================================== */

function addMessage(text, sender) {
    const message = document.createElement("div");

    message.className =
        sender === "user"
            ? "message user-message"
            : "message ai-message";

    const heading = document.createElement("strong");

    heading.textContent =
        sender === "user"
            ? "YOU"
            : "THREE MEN ARMY AI";

    const content = document.createElement("div");
    content.className = "message-content";

    if (
        sender === "assistant" &&
        typeof marked !== "undefined" &&
        typeof DOMPurify !== "undefined"
    ) {
        try {
            const html = marked.parse(String(text));

            content.innerHTML = DOMPurify.sanitize(html, {
                USE_PROFILES: { html: true }
            });
        } catch (error) {
            console.error("Markdown formatting failed:", error);
            content.textContent = text;
        }
    } else {
        // Plain text fallback if formatting libraries are unavailable.
        content.textContent = text;
    }

    message.appendChild(heading);
    message.appendChild(content);

    chatMessages.appendChild(message);
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

/* ==========================================
   MEMBER ACCESS CHECK
========================================== */

async function checkMemberAccess() {
    memberVerified = false;

    userPrompt.disabled = true;
    sendButton.disabled = true;

    try {
        if (typeof supabaseClient === "undefined") {
            throw new Error("Supabase client is not available.");
        }

        const {
            data: { session },
            error: sessionError
        } = await supabaseClient.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!session) {
            statusMessage.textContent =
                "Please sign in through the THREE MEN ARMY Partner Portal.";

            return;
        }

        const {
            data: isPartner,
            error: partnerError
        } = await supabaseClient.rpc("is_partner");

        if (partnerError) {
            throw partnerError;
        }

        if (!isPartner) {
            statusMessage.textContent =
                "AI Assistant access is restricted to approved partners.";

            return;
        }

        memberVerified = true;

        statusMessage.textContent =
            "Member verified. THREE MEN ARMY AI is ready.";

        userPrompt.disabled = false;
        sendButton.disabled = false;

        userPrompt.focus();

    } catch (error) {
        console.error("Member access check failed:", error);

        statusMessage.textContent =
            "Could not verify member access. Please sign in again or contact the administrator.";
    }
}

/* ==========================================
   SEND QUESTION TO SECURE AI FUNCTION
========================================== */

async function sendQuestion() {
    if (isSending) return;

    if (!memberVerified) {
        statusMessage.textContent =
            "Please sign in through the THREE MEN ARMY Partner Portal first.";

        return;
    }

    const question = userPrompt.value.trim();

    if (!question) {
        statusMessage.textContent =
            "Please enter a question first.";

        userPrompt.focus();
        return;
    }

    if (question.length > 12000) {
        statusMessage.textContent =
            "Your question is too long. Please limit it to 12,000 characters.";

        return;
    }

    isSending = true;

    sendButton.disabled = true;
    userPrompt.disabled = true;

    addMessage(question, "user");
    userPrompt.value = "";

    statusMessage.textContent =
        "THREE MEN ARMY AI is preparing your answer...";

    conversationHistory.push({
        role: "user",
        content: question
    });

    conversationHistory = conversationHistory.slice(-12);

    try {
        const {
            data,
            error
        } = await supabaseClient.functions.invoke(
            "gemini-assistant",
            {
                body: {
                    messages: conversationHistory
                }
            }
        );

        if (error) {
            let details = "";

            if (error.context) {
                try {
                    const response = error.context;

                    if (typeof response.json === "function") {
                        const body = await response.json();

                        details =
                            body.error ||
                            body.message ||
                            "";
                    }
                } catch (ignored) {
                    details = "";
                }
            }

            throw new Error(
                details || error.message || "AI request failed."
            );
        }

        if (!data || !data.reply) {
            throw new Error(
                "The AI service returned an empty response."
            );
        }

        addMessage(data.reply, "assistant");

        conversationHistory.push({
            role: "assistant",
            content: data.reply
        });

        conversationHistory = conversationHistory.slice(-12);

        statusMessage.textContent =
            "Answer received. Ask another question whenever you're ready.";

    } catch (error) {
        console.error("AI assistant error:", error);

        // Remove the failed question from conversation history.
        if (
            conversationHistory.length > 0 &&
            conversationHistory[conversationHistory.length - 1].role === "user"
        ) {
            conversationHistory.pop();
        }

        addMessage(
            "Our THREE MEN ARMY AI Tutor is temporarily unavailable. " +
            "Please check your internet connection and try again. " +
            "If the problem continues, contact the administrator.",
            "assistant"
        );

        statusMessage.textContent =
            "AI connection failed. Please try again.";

    } finally {
        isSending = false;

        userPrompt.disabled = !memberVerified;
        sendButton.disabled = !memberVerified;

        if (memberVerified) {
            userPrompt.focus();
        }
    }
}

/* ==========================================
   CLEAR CHAT
========================================== */

clearButton.addEventListener("click", function () {
    if (isSending) {
        statusMessage.textContent =
            "Please wait until the AI finishes answering before clearing the chat.";

        return;
    }

    conversationHistory = [];
    chatMessages.innerHTML = "";

    addMessage(
        "Chat cleared. What would you like to learn next?",
        "assistant"
    );

    statusMessage.textContent =
        "Your conversation has been cleared from this page.";
});

/* ==========================================
   SEND BUTTON
========================================== */

sendButton.addEventListener("click", sendQuestion);

/* ==========================================
   ENTER TO SEND
   SHIFT + ENTER = NEW LINE
========================================== */

userPrompt.addEventListener("keydown", function (event) {
    if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        sendQuestion();
    }
});

/* ==========================================
   QUICK PROMPTS
========================================== */

document.querySelectorAll("[data-prompt]").forEach(function (button) {
    button.addEventListener("click", function () {
        if (!memberVerified || isSending) return;

        userPrompt.value = button.getAttribute("data-prompt") || "";
        userPrompt.focus();
    });
});

/* ==========================================
   INITIALIZE
========================================== */

checkMemberAccess();

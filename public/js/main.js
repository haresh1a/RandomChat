// Check 18+ Verification & Gender selection
const isVerified = localStorage.getItem("age_verified_18") === "true";
const userGender = localStorage.getItem("user_gender") || "Unspecified";

if (!isVerified || !userGender) {
    window.location.href = "index.html";
}

const socket = io();

// DOM elements
const chatMessagesContainer = document.getElementById("chat-messages");
const msgInput = document.getElementById("msg-input");
const chatForm = document.getElementById("chat-form");
const sendBtn = document.getElementById("send-btn");
const actionBtn = document.getElementById("action-btn");
const actionBtnText = document.getElementById("action-btn-text");
const statusBadge = document.getElementById("status-badge");
const statusText = document.getElementById("status-text");
const onlineCounter = document.getElementById("online-counter-chat");
const typingIndicatorBar = document.getElementById("typing-indicator");

// State tracking
let currentState = "WAITING"; // WAITING | CONNECTED | DISCONNECTED
let reallyConfirmState = false;
let reallyTimer = null;
let typingTimeout = null;
let activePartnerGender = "";
let typingNoticeElement = null;

// Join random pairing pool upon connect
socket.on("connect", () => {
    socket.emit("find-partner", { username: "Stranger", gender: userGender });
});

// Update online counter
socket.on("online-count", (count) => {
    if (onlineCounter) {
        onlineCounter.textContent = `${count} Online`;
    }
});

// State: Waiting for a match
socket.on("waiting", () => {
    setChatState("WAITING");
    addSystemNotice("Looking for someone you can chat with...");
});

// State: Matched with a stranger
socket.on("matched", ({ partnerName, partnerGender }) => {
    activePartnerGender = partnerGender || "Unspecified";
    const genderTag = activePartnerGender === "Male" ? " (Male ♂)" : activePartnerGender === "Female" ? " (Female ♀)" : "";
    
    setChatState("CONNECTED");
    addSystemNotice(`You are now chatting with a random stranger${genderTag}. Say Hi!`);
});

// Partner left
socket.on("partner-left", () => {
    setChatState("DISCONNECTED");
    addSystemNotice("Stranger has disconnected.");
});

// Received chat message
socket.on("chat-message", (msg) => {
    hideTypingIndicator();
    appendMessage(msg.sender, msg.text, msg.time);
});

// Partner typing events
socket.on("partner-typing", () => {
    console.log("[SOCKET] Partner is typing...");
    showTypingIndicator();
});

socket.on("partner-stop-typing", () => {
    console.log("[SOCKET] Partner stopped typing.");
    hideTypingIndicator();
});

// Set state handler
function setChatState(newState) {
    currentState = newState;
    resetReallyConfirm();
    hideTypingIndicator();

    if (newState === "WAITING") {
        statusBadge.className = "status-badge waiting";
        statusText.textContent = "Looking for a stranger...";
        actionBtn.className = "btn btn-action searching";
        actionBtnText.textContent = "Searching...";
        actionBtn.disabled = true;
        msgInput.disabled = true;
        sendBtn.disabled = true;
        msgInput.value = "";
    } else if (newState === "CONNECTED") {
        updateConnectedStatusText();
        actionBtn.className = "btn btn-action connected";
        actionBtnText.textContent = "Stop";
        actionBtn.disabled = false;
        msgInput.disabled = false;
        sendBtn.disabled = false;
        msgInput.focus();
    } else if (newState === "DISCONNECTED") {
        statusBadge.className = "status-badge disconnected";
        statusText.textContent = "Stranger Disconnected";
        actionBtn.className = "btn btn-action next-partner";
        actionBtnText.textContent = "New Partner";
        actionBtn.disabled = false;
        msgInput.disabled = true;
        sendBtn.disabled = true;
    }

    if (typeof anime !== "undefined") {
        anime({
            targets: statusBadge,
            scale: [0.94, 1],
            duration: 200,
            easing: "easeOutCubic"
        });
        anime({
            targets: actionBtn,
            scale: [0.95, 1],
            duration: 200,
            easing: "easeOutCubic"
        });
    }
}

function updateConnectedStatusText() {
    const genderSymbol = activePartnerGender === "Male" ? " ♂" : activePartnerGender === "Female" ? " ♀" : "";
    statusBadge.className = "status-badge connected";
    statusText.textContent = `Connected with Stranger${genderSymbol}`;
}

// Action Button Click Handler (Omegle style)
actionBtn.addEventListener("click", () => {
    handleActionClick();
});

function handleActionClick() {
    if (currentState === "CONNECTED") {
        if (!reallyConfirmState) {
            // First click -> ask "Really?"
            reallyConfirmState = true;
            actionBtn.className = "btn btn-action confirm-stop";
            actionBtnText.textContent = "Really?";
            reallyTimer = setTimeout(() => {
                resetReallyConfirm();
            }, 3000);
        } else {
            // Second click -> Next partner
            resetReallyConfirm();
            skipToNextPartner();
        }
    } else if (currentState === "DISCONNECTED") {
        skipToNextPartner();
    } else if (currentState === "WAITING") {
        // Allow re-search if waiting stuck
        socket.emit("next-partner", { gender: userGender });
    }
}

function resetReallyConfirm() {
    reallyConfirmState = false;
    if (reallyTimer) clearTimeout(reallyTimer);
    if (currentState === "CONNECTED") {
        actionBtn.className = "btn btn-action connected";
        actionBtnText.textContent = "Stop";
    }
}

function skipToNextPartner() {
    clearChatLog();
    socket.emit("next-partner", { gender: userGender });
}

// Keyboard shortcuts (Esc for Stop/Next)
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
        e.preventDefault();
        handleActionClick();
    }
});

// Handle message sending
chatForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = msgInput.value.trim();
    if (!text || currentState !== "CONNECTED") return;

    socket.emit("chat-message", text);
    emitStopTyping();
    msgInput.value = "";
    msgInput.focus();
});

// Emit typing status on every input change
msgInput.addEventListener("input", () => {
    if (currentState !== "CONNECTED") return;

    if (msgInput.value.length > 0) {
        socket.emit("typing");

        if (typingTimeout) clearTimeout(typingTimeout);
        typingTimeout = setTimeout(() => {
            emitStopTyping();
        }, 2500);
    } else {
        emitStopTyping();
    }
});

function emitStopTyping() {
    socket.emit("stop-typing");
    if (typingTimeout) clearTimeout(typingTimeout);
}

// Helper: Append message to chat DOM
function appendMessage(sender, text, time) {
    hideTypingIndicator();

    const msgDiv = document.createElement("div");
    const isYou = sender === "You";

    msgDiv.className = `message-bubble ${isYou ? "you" : "stranger"}`;

    msgDiv.innerHTML = `
        <div class="message-meta">
            <span class="sender-name">${sender}</span>
            <span class="message-time">${time || ""}</span>
        </div>
        <div class="message-text"></div>
    `;

    // Safe text injection
    msgDiv.querySelector(".message-text").textContent = text;
    chatMessagesContainer.appendChild(msgDiv);
    scrollToBottom();

    if (typeof anime !== "undefined") {
        anime({
            targets: msgDiv,
            translateY: [10, 0],
            scale: [0.97, 1],
            opacity: [0, 1],
            easing: "cubicBezier(0.16, 1, 0.3, 1)",
            duration: 220
        });
    }
}

// Helper: Append system notice pill
function addSystemNotice(text) {
    hideTypingIndicator();

    const noticeDiv = document.createElement("div");
    noticeDiv.className = "system-notice";
    noticeDiv.innerHTML = `<span>${text}</span>`;
    chatMessagesContainer.appendChild(noticeDiv);
    scrollToBottom();

    if (typeof anime !== "undefined") {
        anime({
            targets: noticeDiv,
            scale: [0.94, 1],
            opacity: [0, 1],
            easing: "cubicBezier(0.16, 1, 0.3, 1)",
            duration: 220
        });
    }
}

function clearChatLog() {
    hideTypingIndicator();

    chatMessagesContainer.innerHTML = `
        <div class="system-card">
            <div class="system-card-icon"><i class="fa-solid fa-shield-cat"></i></div>
            <div class="system-card-content">
                <h3>Welcome to RandomConnect!</h3>
                <p>You will be paired with a random person from anywhere in the world. Remember to follow our 18+ community guidelines.</p>
                <div class="system-tips">
                    <span><i class="fa-solid fa-keyboard"></i> Press <kbd>ESC</kbd> to skip partner</span>
                    <span><i class="fa-solid fa-paper-plane"></i> Press <kbd>ENTER</kbd> to send</span>
                </div>
            </div>
        </div>
    `;

    if (typeof anime !== "undefined") {
        anime({
            targets: ".system-card",
            scale: [0.95, 1],
            opacity: [0, 1],
            easing: "cubicBezier(0.16, 1, 0.3, 1)",
            duration: 250
        });
    }
}

// Multi-location Typing Indicator (Header Status + Chat Log + Bottom Bar)
function showTypingIndicator() {
    // 1. Update topbar status text
    if (statusText && currentState === "CONNECTED") {
        statusText.textContent = "Stranger is typing...";
    }

    // 2. Unhide static typing bar above input
    if (typingIndicatorBar) {
        typingIndicatorBar.classList.remove("hidden");
    }

    // 3. Render inline typing bubble inside chat messages list
    if (!typingNoticeElement) {
        typingNoticeElement = document.createElement("div");
        typingNoticeElement.id = "active-typing-notice";
        typingNoticeElement.className = "typing-bubble-inline";
        typingNoticeElement.innerHTML = `
            <span class="typing-text">Stranger is typing</span>
            <span class="dot"></span>
            <span class="dot"></span>
            <span class="dot"></span>
        `;
        chatMessagesContainer.appendChild(typingNoticeElement);

        if (typeof anime !== "undefined") {
            anime({
                targets: typingNoticeElement,
                translateY: [6, 0],
                opacity: [0, 1],
                easing: "easeOutCubic",
                duration: 180
            });
        }
    }
    scrollToBottom();
}

function hideTypingIndicator() {
    // Restore status text
    if (currentState === "CONNECTED") {
        updateConnectedStatusText();
    }

    // Hide static bar
    if (typingIndicatorBar) {
        typingIndicatorBar.classList.add("hidden");
    }

    // Remove inline bubble
    if (typingNoticeElement) {
        typingNoticeElement.remove();
        typingNoticeElement = null;
    }
}

function scrollToBottom() {
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

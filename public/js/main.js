// Escape HTML strings to prevent Stored XSS
function escapeHtml(str) {
    if (!str) return "";
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

// Auth state — read non-sensitive user info from localStorage (JWT is in httpOnly cookie)
function getStoredUser() {
    try { return JSON.parse(localStorage.getItem("user_info") || "null"); } catch { return null; }
}

// Verification checks
const isVerified = localStorage.getItem("age_verified_18") === "true";
const userGender = localStorage.getItem("user_gender") || "Unspecified";
const activeMode = localStorage.getItem("chat_mode") || "text";
const preferredGender = localStorage.getItem("preferred_gender") || "Any";
const preferredCountry = localStorage.getItem("preferred_country") || "Any";

if (!isVerified || !userGender) {
    if (window.location.pathname.includes("chat.html")) {
        window.location.href = "index.html";
    }
}

// Guard legacy socket initialization: only connect if legacy DOM container is explicitly present
const socket = (typeof io === "function" && document.getElementById("chat-messages")) ? io() : null;

// DOM Elements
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

// WebRTC & Video Viewport Elements
const videoViewport = document.getElementById("video-viewport");
const remoteVideo = document.getElementById("remote-video");
const localVideo = document.getElementById("local-video");
const localCanvas = document.getElementById("local-canvas");
const videoPlaceholder = document.getElementById("video-placeholder");
const remoteStatusText = document.getElementById("remote-status-text");
const toggleMicBtn = document.getElementById("toggle-mic-btn");
const toggleCamBtn = document.getElementById("toggle-cam-btn");
const toggleBlurBtn = document.getElementById("toggle-blur-btn");
const blurBtnText = document.getElementById("blur-btn-text");
const blurBadge = document.getElementById("blur-badge");

// Friends & Auth Elements
const addFriendBtn = document.getElementById("add-friend-btn");
const openFriendsBtn = document.getElementById("open-friends-btn");
const closeFriendsBtn = document.getElementById("close-friends-btn");
const friendsDrawer = document.getElementById("friends-drawer");
const friendsList = document.getElementById("friends-list");
const openHistoryBtn = document.getElementById("open-history-btn");
const closeHistoryBtn = document.getElementById("close-history-btn");
const historyDrawer = document.getElementById("history-drawer");
const historyList = document.getElementById("history-list");
const friendRequestToast = document.getElementById("friend-request-toast");
const toastUsername = document.getElementById("toast-username");
const acceptFriendBtn = document.getElementById("accept-friend-btn");
const declineFriendBtn = document.getElementById("decline-friend-btn");

// State Tracking
let currentState = "WAITING"; // WAITING | CONNECTED | DISCONNECTED
let reallyConfirmState = false;
let reallyTimer = null;
let typingTimeout = null;
let activePartnerGender = "";
let activePartnerUserId = null;
let pendingFriendRequesterId = null;

// WebRTC State
let peerConnection = null;
let localStream = null;
let privacyEngine = null;
let isMicActive = true;
let isCamActive = true;

const rtcConfig = {
    iceServers: [
        { urls: "stun:stun.l.google.com:19302" },
        { urls: "stun:stun1.l.google.com:19302" }
    ]
};

const voiceViewport = document.getElementById("voice-viewport");
const voiceStatusText = document.getElementById("voice-status-text");
const voicePartnerName = document.getElementById("voice-partner-name");
const toggleVoiceMicBtn = document.getElementById("toggle-voice-mic-btn");

import { FacePrivacyEngine } from "./face-blur.js";

// Handle chat page Logout button
const chatLogoutBtn = document.getElementById("chat-logout-btn");
if (chatLogoutBtn) {
    if (getStoredUser()) {
        chatLogoutBtn.classList.remove("hidden");
        chatLogoutBtn.addEventListener("click", async () => {
            try { await fetch("/api/auth/logout", { method: "POST" }); } catch (e) {}
            localStorage.removeItem("user_info");
            localStorage.removeItem("user_name");
            localStorage.removeItem("user_gender");
            window.location.href = "index.html";
        });
    } else {
        chatLogoutBtn.classList.add("hidden");
    }
}

// Request Camera & Microphone Access explicitly
async function requestMediaPermissions() {
    if (activeMode === "text") {
        if (videoViewport) videoViewport.classList.add("hidden");
        if (voiceViewport) voiceViewport.classList.add("hidden");
        return;
    }

    if (activeMode === "voice") {
        if (videoViewport) videoViewport.classList.add("hidden");
        if (voiceViewport) voiceViewport.classList.remove("hidden");
    } else if (activeMode === "video") {
        if (voiceViewport) voiceViewport.classList.add("hidden");
        if (videoViewport) videoViewport.classList.remove("hidden");
    }

    // Release any previous tracks to prevent camera hardware lockup
    stopAllLocalMediaTracks();

    if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== "function" || (window.location.protocol !== "https:" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1")) {
        const msg = `<p style="color: var(--warning);">⚠️ Camera & Mic require HTTPS connection.</p><a href="https://${window.location.host}${window.location.pathname}" class="btn btn-primary btn-sm margin-top-20">Switch to HTTPS 🔒</a>`;
        if (remoteStatusText) remoteStatusText.innerHTML = msg;
        if (voiceStatusText) voiceStatusText.innerHTML = msg;
        return;
    }

    try {
        // Try HD constraints first
        try {
            localStream = await navigator.mediaDevices.getUserMedia({
                video: activeMode === "video" ? { width: { ideal: 1280, max: 1920 }, height: { ideal: 720, max: 1080 }, frameRate: { ideal: 30 } } : false,
                audio: true
            });
        } catch (hdErr) {
            // Fallback to standard basic constraints if HD requested is rejected by mobile browser
            localStream = await navigator.mediaDevices.getUserMedia({
                video: activeMode === "video" ? true : false,
                audio: true
            });
        }

        if (localVideo) {
            localVideo.srcObject = localStream;
            localVideo.play().catch(() => {});
        }

        // Initialize AI Face Privacy Engine for Video Mode
        if (activeMode === "video" && localVideo && localCanvas) {
            if (!privacyEngine) {
                privacyEngine = new FacePrivacyEngine(localVideo, localCanvas);
                privacyEngine.startProcessing();
                privacyEngine.getCanvasStream(); // Warm up canvas stream track for WebRTC
            } else {
                privacyEngine.startProcessing();
            }
        }
        if (remoteStatusText) remoteStatusText.textContent = "Waiting for partner video...";
        if (voiceStatusText) voiceStatusText.textContent = "Live Audio Ready";
    } catch (err) {
        console.warn("Media access warning:", err.message);
        const retryHtml = `
            <p style="margin-bottom: 8px;">Microphone/Camera access required for ${activeMode.toUpperCase()} mode.</p>
            <button id="enable-media-btn" class="btn btn-primary btn-sm">Allow Mic / Cam 🎥</button>
        `;
        if (remoteStatusText) remoteStatusText.innerHTML = retryHtml;
        if (voiceStatusText) voiceStatusText.innerHTML = retryHtml;

        const enableBtn = document.getElementById("enable-media-btn");
        if (enableBtn) enableBtn.addEventListener("click", () => requestMediaPermissions());
    }
}

// Request media permissions immediately on load
requestMediaPermissions();

// Helper to stop all tracks
function stopAllLocalMediaTracks() {
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
}

if (toggleVoiceMicBtn) {
    toggleVoiceMicBtn.addEventListener("click", () => {
        if (localStream) {
            const audioTrack = localStream.getAudioTracks()[0];
            if (audioTrack) {
                isMicActive = !isMicActive;
                audioTrack.enabled = isMicActive;
                toggleVoiceMicBtn.classList.toggle("active", isMicActive);
            }
        }
    });
}

if (toggleCamBtn) {
    toggleCamBtn.addEventListener("click", () => {
        if (localStream) {
            const videoTrack = localStream.getVideoTracks()[0];
            if (videoTrack) {
                isCamActive = !isCamActive;
                videoTrack.enabled = isCamActive;
                toggleCamBtn.classList.toggle("active", isCamActive);

                if (isCamActive && localVideo) {
                    localVideo.play().catch(() => {});
                }

                // Disable canvas stream video track so WebRTC stops sending video frames when camera is turned off
                if (privacyEngine) {
                    const canvasStream = privacyEngine.getCanvasStream();
                    if (canvasStream && canvasStream.getVideoTracks().length > 0) {
                        canvasStream.getVideoTracks()[0].enabled = isCamActive;
                    }
                }
            }
        }
    });
}

if (toggleBlurBtn) {
    toggleBlurBtn.classList.add("blur-active");
    if (blurBtnText) blurBtnText.textContent = "Unblur Face";
    if (blurBadge) blurBadge.textContent = "AI Face Blur Active";

    toggleBlurBtn.addEventListener("click", async () => {
        if (!privacyEngine && localVideo && localCanvas) {
            privacyEngine = new FacePrivacyEngine(localVideo, localCanvas);
            privacyEngine.startProcessing();
        }
        if (privacyEngine) {
            const active = privacyEngine.toggleBlur();
            toggleBlurBtn.classList.toggle("blur-active", active);
            if (blurBtnText) blurBtnText.textContent = active ? "Unblur Face" : "Blur Face";
            if (blurBadge) blurBadge.textContent = active ? "AI Face Blur Active" : "Clear Stream";

            // Enforce live WebRTC track update if peer connection is active
            if (peerConnection) {
                const senders = peerConnection.getSenders();
                const videoSender = senders.find(s => s.track && s.track.kind === "video");
                const canvasStream = privacyEngine.getCanvasStream();
                if (videoSender && canvasStream && canvasStream.getVideoTracks().length > 0) {
                    try {
                        await videoSender.replaceTrack(canvasStream.getVideoTracks()[0]);
                        console.log("WebRTC video sender track updated with canvas stream!");
                    } catch (e) {
                        console.warn("Track replacement notice:", e);
                    }
                }
            }
        }
    });
}

// Join random pairing pool upon socket connection
// No token passed in event — server reads auth from httpOnly cookie set at handshake time
socket.on("connect", () => {
    socket.emit("find-partner", {
        username: "Stranger",
        gender: userGender,
        mode: activeMode,
        preferredGender,
        preferredCountry
    });
});

// Update online count
socket.on("online-count", (count) => {
    if (onlineCounter) {
        onlineCounter.textContent = `${count} Online`;
    }
});

// Waiting for match
socket.on("waiting", () => {
    setChatState("WAITING");
    addSystemNotice(`Looking for someone in ${activeMode.toUpperCase()} mode...`);
    closePeerConnection();
});

// Matched with stranger
socket.on("matched", async ({ partnerName, partnerGender, mode, partnerUserId, isInitiator }) => {
    activePartnerGender = partnerGender || "Unspecified";
    activePartnerUserId = partnerUserId;

    const genderTag = activePartnerGender === "Male" ? " (Male ♂)" : activePartnerGender === "Female" ? " (Female ♀)" : "";
    
    setChatState("CONNECTED");
    addSystemNotice(`You are now connected with ${partnerName}${genderTag} in ${mode.toUpperCase()} mode. Say Hi!`);

    const storedUser = getStoredUser();
    if (addFriendBtn && storedUser && partnerUserId) {
        addFriendBtn.classList.remove("hidden");
    }

    if (mode === "voice" || mode === "video") {
        await setupWebRTC(isInitiator);
    }
});

// Partner left
socket.on("partner-left", () => {
    setChatState("DISCONNECTED");
    addSystemNotice("Stranger has disconnected.");
    closePeerConnection();
    if (addFriendBtn) addFriendBtn.classList.add("hidden");
});

// Received chat message
socket.on("chat-message", (msg) => {
    hideTypingIndicator();
    appendMessage(msg.sender, msg.text, msg.time);
});

// Typing Events
socket.on("partner-typing", () => showTypingIndicator());
socket.on("partner-stop-typing", () => hideTypingIndicator());

// --- WebSockets WebRTC Signaling ---
socket.on("webrtc-offer", async ({ offer }) => {
    if (!peerConnection) await setupWebRTC(false);
    try {
        await peerConnection.setRemoteDescription(new RTCSessionDescription(offer));
        const answer = await peerConnection.createAnswer();
        await peerConnection.setLocalDescription(answer);
        socket.emit("webrtc-answer", { answer });
    } catch (e) {
        console.error("WebRTC Offer error:", e);
    }
});

socket.on("webrtc-answer", async ({ answer }) => {
    if (peerConnection) {
        try {
            await peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
        } catch (e) {
            console.error("WebRTC Answer error:", e);
        }
    }
});

socket.on("webrtc-ice-candidate", async ({ candidate }) => {
    if (peerConnection && candidate) {
        try {
            await peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (e) {}
    }
});

// --- Friends Socket Events ---
socket.on("friend-request-received", ({ fromUserId, fromUsername }) => {
    pendingFriendRequesterId = fromUserId;
    if (toastUsername) toastUsername.textContent = fromUsername || "Stranger";
    if (friendRequestToast) {
        friendRequestToast.classList.remove("hidden");
        if (typeof anime !== "undefined") {
            anime({
                targets: friendRequestToast,
                translateY: [40, 0],
                opacity: [0, 1],
                easing: "spring(1, 85, 12, 0)",
                duration: 400
            });
        }
    }
});

socket.on("friend-request-sent", () => {
    addSystemNotice("✅ Friend request sent!");
});

socket.on("friend-request-accepted", () => {
    addSystemNotice("🎉 Friend request accepted! You are now friends.");
    fetchFriends();
});

// Get outgoing WebRTC stream (Canvas blurred video track if in video mode)
function getOutgoingStream() {
    if (!localStream) return null;
    if (activeMode === "video" && privacyEngine && localCanvas) {
        const canvasStream = privacyEngine.getCanvasStream();
        if (canvasStream && canvasStream.getVideoTracks().length > 0) {
            const videoTrack = canvasStream.getVideoTracks()[0];
            const audioTrack = localStream.getAudioTracks()[0];
            const tracks = [videoTrack];
            if (audioTrack) tracks.push(audioTrack);
            return new MediaStream(tracks);
        }
    }
    return localStream;
}

// WebRTC PeerConnection Setup
async function setupWebRTC(isInitiator) {
    closePeerConnection();
    peerConnection = new RTCPeerConnection(rtcConfig);

    const outgoingStream = getOutgoingStream();
    if (outgoingStream) {
        outgoingStream.getTracks().forEach((track) => {
            peerConnection.addTrack(track, outgoingStream);
        });
    }

    peerConnection.ontrack = (event) => {
        if (remoteVideo && event.streams[0]) {
            remoteVideo.srcObject = event.streams[0];
            remoteVideo.play().catch(() => {});
            if (videoPlaceholder) videoPlaceholder.classList.add("hidden");
        }
    };

    peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
            socket.emit("webrtc-ice-candidate", { candidate: event.candidate });
        }
    };

    if (isInitiator) {
        try {
            const offer = await peerConnection.createOffer();
            await peerConnection.setLocalDescription(offer);
            socket.emit("webrtc-offer", { offer });
        } catch (e) {
            console.error("Create Offer error:", e);
        }
    }
}

function closePeerConnection() {
    if (peerConnection) {
        peerConnection.close();
        peerConnection = null;
    }
    if (remoteVideo) remoteVideo.srcObject = null;
    if (videoPlaceholder) videoPlaceholder.classList.remove("hidden");
}

function stopAllLocalMediaTracks() {
    if (privacyEngine) {
        privacyEngine.stopProcessing();
    }
    if (localStream) {
        localStream.getTracks().forEach(track => track.stop());
        localStream = null;
    }
}

// UI State handler: Controls enabling inputs and action button states
function setChatState(newState) {
    currentState = newState;
    resetReallyConfirm();
    hideTypingIndicator();

    if (newState === "WAITING") {
        statusBadge.className = "status-badge waiting";
        statusText.textContent = "Looking for a stranger...";
        actionBtn.className = "btn btn-action searching";
        actionBtnText.textContent = "Cancel";
        actionBtn.disabled = false;   // ← FIXED: allow cancel during search
        if (msgInput) { msgInput.disabled = true; msgInput.value = ""; }
        if (sendBtn) sendBtn.disabled = true;
    } else if (newState === "CONNECTED") {
        updateConnectedStatusText();
        actionBtn.className = "btn btn-action connected";
        actionBtnText.textContent = "Stop";
        actionBtn.disabled = false;
        if (msgInput) {
            msgInput.disabled = false;
            msgInput.removeAttribute("disabled");
            msgInput.focus();
        }
        if (sendBtn) {
            sendBtn.disabled = false;
            sendBtn.removeAttribute("disabled");
        }
    } else if (newState === "DISCONNECTED") {
        statusBadge.className = "status-badge disconnected";
        statusText.textContent = "Stranger Disconnected";
        actionBtn.className = "btn btn-action next-partner";
        actionBtnText.textContent = "New Partner";
        actionBtn.disabled = false;
        if (msgInput) msgInput.disabled = true;
        if (sendBtn) sendBtn.disabled = true;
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

// Wire End Call buttons (voice + video viewports)
const endCallBtn = document.getElementById("end-call-btn");
const endVideoCallBtn = document.getElementById("end-video-call-btn");

function endCallDirectly() {
    if (currentState === "CONNECTED") {
        socket.emit("next-partner-cancel");
        closePeerConnection();
        setChatState("DISCONNECTED");
        addSystemNotice("Call ended. Press New Partner to start another chat.");
    } else if (currentState === "WAITING") {
        socket.emit("cancel-search");
        closePeerConnection();
        setChatState("DISCONNECTED");
        addSystemNotice("Search cancelled. Press New Partner to try again.");
    } else {
        skipToNextPartner();
    }
}

if (endCallBtn) {
    endCallBtn.addEventListener("click", () => endCallDirectly());
}
if (endVideoCallBtn) {
    endVideoCallBtn.addEventListener("click", () => endCallDirectly());
}


function updateConnectedStatusText() {
    const genderSymbol = activePartnerGender === "Male" ? " ♂" : activePartnerGender === "Female" ? " ♀" : "";
    statusBadge.className = "status-badge connected";
    statusText.textContent = `Connected with Stranger${genderSymbol}`;
}

// Action Button Click Handler (Omegle 3-step skip sequence)
if (actionBtn) {
    actionBtn.addEventListener("click", () => handleActionClick());
}

function handleActionClick() {
    if (currentState === "CONNECTED") {
        if (!reallyConfirmState) {
            reallyConfirmState = true;
            actionBtn.className = "btn btn-action confirm-stop";
            actionBtnText.textContent = "Really?";
            reallyTimer = setTimeout(() => resetReallyConfirm(), 3000);
        } else {
            resetReallyConfirm();
            skipToNextPartner();
        }
    } else if (currentState === "DISCONNECTED") {
        skipToNextPartner();
    } else if (currentState === "WAITING") {
        // Cancel the search — stop looking and go back to idle
        socket.emit("cancel-search");
        clearChatLog();
        closePeerConnection();
        setChatState("DISCONNECTED");
        addSystemNotice("Search cancelled. Press New Partner to try again.");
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
    closePeerConnection();
    // Token not needed — auth is via httpOnly cookie read by server on handshake
    socket.emit("next-partner", { gender: userGender, mode: activeMode, preferredGender, preferredCountry });
}

// Keyboard Shortcut: ESC key handles blur and partner skip
document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" || e.keyCode === 27) {
        e.preventDefault();
        if (msgInput && document.activeElement === msgInput) {
            msgInput.blur();
        }
        handleActionClick();
    }
});

// Privacy Toolbar Controls
if (toggleMicBtn) {
    toggleMicBtn.addEventListener("click", () => {
        if (localStream) {
            const audioTrack = localStream.getAudioTracks()[0];
            if (audioTrack) {
                isMicActive = !isMicActive;
                audioTrack.enabled = isMicActive;
                toggleMicBtn.classList.toggle("active", isMicActive);
            }
        }
    });
}

// Second toggleCamBtn listener (video viewport toolbar) intentionally omitted here
// Privacy Toolbar Controls - toggleBlurBtn listener handled at line 206


// Add Friend Button — no token in payload; server reads from cookie via socket.data.user
if (addFriendBtn) {
    addFriendBtn.addEventListener("click", () => {
        const storedUser = getStoredUser();
        if (storedUser) {
            socket.emit("send-friend-request");
        }
    });
}

if (acceptFriendBtn) {
    acceptFriendBtn.addEventListener("click", () => {
        if (pendingFriendRequesterId) {
            socket.emit("respond-friend-request", { fromUserId: pendingFriendRequesterId, accept: true });
            if (friendRequestToast) friendRequestToast.classList.add("hidden");
        }
    });
}

if (declineFriendBtn) {
    declineFriendBtn.addEventListener("click", () => {
        if (pendingFriendRequesterId) {
            socket.emit("respond-friend-request", { fromUserId: pendingFriendRequesterId, accept: false });
            if (friendRequestToast) friendRequestToast.classList.add("hidden");
        }
    });
}

// Drawers Handling
if (openFriendsBtn && friendsDrawer) {
    openFriendsBtn.addEventListener("click", () => {
        friendsDrawer.classList.remove("hidden");
        friendsDrawer.classList.add("active");
        fetchFriends();
    });
}

if (closeFriendsBtn && friendsDrawer) {
    closeFriendsBtn.addEventListener("click", () => {
        friendsDrawer.classList.remove("active");
        friendsDrawer.classList.add("hidden");
    });
}

if (openHistoryBtn && historyDrawer) {
    openHistoryBtn.addEventListener("click", () => {
        historyDrawer.classList.remove("hidden");
        historyDrawer.classList.add("active");
        fetchHistory();
    });
}

if (closeHistoryBtn && historyDrawer) {
    closeHistoryBtn.addEventListener("click", () => {
        historyDrawer.classList.remove("active");
        historyDrawer.classList.add("hidden");
    });
}

async function fetchFriends() {
    const storedUser = getStoredUser();
    if (!storedUser || !friendsList) return;

    try {
        const res = await fetch("/api/friends"); // cookie sent automatically (same-origin)
        const data = await res.json();
        if (data.friends && data.friends.length > 0) {
            friendsList.innerHTML = data.friends.map(f => `
                <div class="friend-item">
                    <div class="friend-info">
                        <i class="fa-solid fa-user-circle"></i>
                        <span>${escapeHtml(f.username)} (${escapeHtml(f.gender)})</span>
                    </div>
                    <button class="btn btn-primary btn-sm" onclick="openDm('${escapeHtml(String(f.id))}','${escapeHtml(f.username)}')">Chat</button>
                </div>
            `).join("");
        } else {
            friendsList.innerHTML = `<p class="text-muted text-center padding-20">No friends yet. Add strangers during chat!</p>`;
        }
    } catch (err) {
        console.error("Fetch friends error:", err);
    }
}

async function fetchHistory() {
    const storedUser = getStoredUser();
    if (!storedUser || !historyList) return;

    try {
        const res = await fetch("/api/user/history"); // cookie sent automatically
        const data = await res.json();
        if (data.history && data.history.length > 0) {
            historyList.innerHTML = data.history.map(h => `
                <div class="history-item">
                    <span>${h.mode.toUpperCase()} Match (${h.partnerGender})</span>
                    <span class="text-muted">${new Date(h.createdAt).toLocaleDateString()}</span>
                </div>
            `).join("");
        } else {
            historyList.innerHTML = `<p class="text-muted text-center padding-20">No match history saved yet.</p>`;
        }
    } catch (err) {
        console.error("Fetch history error:", err);
    }
}

// Handle message sending — with client-side length guard
if (chatForm) {
    chatForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const text = msgInput.value.trim();
        if (!text || text.length > 1000 || currentState !== "CONNECTED") return;

        socket.emit("chat-message", text);
        emitStopTyping();
        msgInput.value = "";
        msgInput.focus();
    });
}

// Typing indicators
if (msgInput) {
    msgInput.addEventListener("input", () => {
        if (currentState !== "CONNECTED") return;

        if (msgInput.value.length > 0) {
            socket.emit("typing");
            if (typingTimeout) clearTimeout(typingTimeout);
            typingTimeout = setTimeout(() => emitStopTyping(), 2500);
        } else {
            emitStopTyping();
        }
    });
}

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

function showTypingIndicator() {
    if (statusText && currentState === "CONNECTED") {
        statusText.textContent = "Stranger is typing...";
    }
    if (typingIndicatorBar) {
        typingIndicatorBar.classList.remove("hidden");
    }
}

function hideTypingIndicator() {
    if (currentState === "CONNECTED") {
        updateConnectedStatusText();
    }
    if (typingIndicatorBar) {
        typingIndicatorBar.classList.add("hidden");
    }
}

function scrollToBottom() {
    chatMessagesContainer.scrollTop = chatMessagesContainer.scrollHeight;
}

// ─── Direct Message (DM) Drawer ───────────────────────────────────────────────

let dmTargetUserId   = null;
let dmTargetUsername = null;

const dmDrawer      = document.getElementById("dm-drawer");
const dmPartnerName = document.getElementById("dm-partner-name");
const dmMessages    = document.getElementById("dm-messages");
const dmForm        = document.getElementById("dm-form");
const dmInput       = document.getElementById("dm-input");
const closeDmBtn    = document.getElementById("close-dm-btn");

function appendDmMessage(fromUsername, text, createdAt, isMine) {
    if (!dmMessages) return;
    const div = document.createElement("div");
    div.className = `message-bubble ${isMine ? "you" : "stranger"}`;
    div.innerHTML = `
        <div class="message-meta">
            <span class="sender-name">${escapeHtml(fromUsername)}</span>
            <span class="message-time">${new Date(createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
        </div>
        <div class="message-text"></div>
    `;
    div.querySelector(".message-text").textContent = text;
    dmMessages.appendChild(div);
    dmMessages.scrollTop = dmMessages.scrollHeight;
}

async function openDm(userId, username) {
    dmTargetUserId   = userId;
    dmTargetUsername = username;
    if (dmPartnerName) dmPartnerName.textContent = escapeHtml(username);
    if (dmMessages)    dmMessages.innerHTML = "";
    if (dmDrawer)      dmDrawer.classList.remove("hidden");

    try {
        const res  = await fetch(`/api/dm/${encodeURIComponent(userId)}`);
        const data = await res.json();
        if (data.messages) {
            const storedUser = getStoredUser();
            data.messages.forEach(m => {
                const isMine = storedUser && String(m.sender?._id ?? m.sender) === String(storedUser.id);
                appendDmMessage(m.sender?.username ?? (isMine ? "You" : escapeHtml(username)), m.message, m.createdAt, isMine);
            });
        }
    } catch (err) {
        console.error("[DM] History fetch failed:", err);
    }
}

// Make openDm globally accessible for inline onclick in friends list
window.openDm = openDm;

if (closeDmBtn) {
    closeDmBtn.addEventListener("click", () => {
        if (dmDrawer) dmDrawer.classList.add("hidden");
        dmTargetUserId   = null;
        dmTargetUsername = null;
    });
}

if (dmForm) {
    dmForm.addEventListener("submit", (e) => {
        e.preventDefault();
        if (!dmInput || !dmTargetUserId) return;
        const text = dmInput.value.trim();
        if (!text || text.length > 2000) return;

        const storedUser = getStoredUser();
        if (!storedUser) return;

        socket.emit("dm-message", { toUserId: dmTargetUserId, text });
        dmInput.value = "";
    });
}

// Receive DM sent confirmation from server
socket.on("dm-sent", ({ fromUsername, text, createdAt }) => {
    if (dmDrawer && !dmDrawer.classList.contains("hidden")) {
        appendDmMessage("You", text, createdAt, true);
    }
});

// Receive an incoming DM from another user
socket.on("dm-received", ({ fromUserId, fromUsername, text, createdAt }) => {
    // If the DM drawer is open for this sender, append inline
    if (dmTargetUserId && String(dmTargetUserId) === String(fromUserId)) {
        if (dmDrawer && !dmDrawer.classList.contains("hidden")) {
            appendDmMessage(fromUsername, text, createdAt, false);
            return;
        }
    }
    // Otherwise, show a toast notification
    addSystemNotice(`📩 New DM from ${escapeHtml(fromUsername)}: ${escapeHtml(text.slice(0, 40))}${text.length > 40 ? "…" : ""}`);
});

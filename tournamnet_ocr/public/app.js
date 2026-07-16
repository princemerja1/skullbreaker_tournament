// State management variables
let currentConfig = {};
let lastProcessedTime = null;
let logCount = 0;
let activeViewMode = "raw"; // "raw" or "debug"

// DOM Elements
const elSource = document.getElementById("stat-source");
const elTime = document.getElementById("stat-time");
const elEngine = document.getElementById("stat-engine");
const elSync = document.getElementById("stat-sync");
const elImgFrame = document.getElementById("img-frame");
const elConsole = document.getElementById("log-console");
const btnViewRaw = document.getElementById("btn-view-raw");
const btnViewDebug = document.getElementById("btn-view-debug");

const sectionInGame = document.getElementById("section-in-game");
const sectionResults = document.getElementById("section-results");
const elOverlayPlayers = document.getElementById("overlay-players");
const elOverlayTeams = document.getElementById("overlay-teams");
const elGridCards = document.getElementById("grid-cards");
const elResultsCards = document.getElementById("results-cards");

const modalSettings = document.getElementById("modal-settings");
const btnSettings = document.getElementById("btn-settings");
const btnModalClose = document.getElementById("btn-modal-close");
const btnCancel = document.getElementById("btn-cancel");
const formConfig = document.getElementById("form-config");

const btnManualSync = document.getElementById("btn-manual-sync");
const fileUpload = document.getElementById("file-upload");
const dropdownWindows = document.getElementById("dropdown-windows");
const fieldWindowTitle = document.getElementById("field-window-title");

// Toggle sections in settings form
document.querySelectorAll('input[name="capture_source"]').forEach(radio => {
    radio.addEventListener("change", (e) => {
        const value = e.target.value;
        document.getElementById("config-folder-fields").style.display = value === "folder" ? "block" : "none";
        document.getElementById("config-window-fields").style.display = value === "window" ? "block" : "none";
        if (value === "window") {
            fetchWindows();
        }
    });
});

// Modal Actions
btnSettings.addEventListener("click", () => {
    modalSettings.classList.add("active");
    fetchWindows();
});

const closeModal = () => modalSettings.classList.remove("active");
btnModalClose.addEventListener("click", closeModal);
btnCancel.addEventListener("click", closeModal);

// Dropdown Window Selection
dropdownWindows.addEventListener("change", (e) => {
    if (e.target.value) {
        fieldWindowTitle.value = e.target.value;
    }
});

// Manual Sync Action
btnManualSync.addEventListener("click", async () => {
    try {
        btnManualSync.disabled = true;
        const res = await fetch("/api/sync_last", { method: "POST" });
        const data = await res.json();
        if (data.status === "success") {
            alert("Leaderboard synced successfully!");
        } else {
            alert("Failed to sync leaderboard. Check logs.");
        }
    } catch (e) {
        console.error("Error syncing last result:", e);
        alert("Server error during sync.");
    } finally {
        btnManualSync.disabled = false;
    }
});

// Manual Image Upload
fileUpload.addEventListener("change", async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    const formData = new FormData();
    formData.append("file", file);
    
    try {
        elEngine.textContent = "Processing...";
        elEngine.className = "status-value badge badge-primary";
        
        const res = await fetch("/api/upload", {
            method: "POST",
            body: formData
        });
        const data = await res.json();
        
        elEngine.textContent = "Running";
        elEngine.className = "status-value badge badge-success";
        
        // Clear input
        fileUpload.value = "";
        
        // Trigger status refresh
        refreshStatus();
    } catch (err) {
        console.error("Error uploading file:", err);
        elEngine.textContent = "Error";
        elEngine.className = "status-value badge badge-danger";
        alert("Error processing screenshot.");
    }
});

// Fetch Active Config
async function fetchConfig() {
    try {
        const res = await fetch("/api/config");
        currentConfig = await res.json();
        
        // Populate inputs
        document.querySelector(`input[name="capture_source"][value="${currentConfig.capture_source}"]`).checked = true;
        document.querySelector(`input[name="capture_source"][value="${currentConfig.capture_source}"]`).dispatchEvent(new Event("change"));
        
        document.getElementById("field-watcher-path").value = currentConfig.watcher_path;
        fieldWindowTitle.value = currentConfig.window_title;
        document.getElementById("field-interval").value = currentConfig.capture_interval;
        document.getElementById("field-webhook-url").value = currentConfig.webhook_url;
        document.getElementById("field-api-key").value = currentConfig.api_key;
        document.getElementById("field-auto-sync").checked = currentConfig.auto_sync;
        
        elSync.textContent = currentConfig.auto_sync ? "Auto-Sync" : "Sync Disabled";
        elSync.className = currentConfig.auto_sync ? "status-value badge badge-primary" : "status-value badge badge-secondary";
    } catch (e) {
        console.error("Error fetching config:", e);
    }
}

// Save Config Form
formConfig.addEventListener("submit", async (e) => {
    e.preventDefault();
    const data = {
        capture_source: document.querySelector('input[name="capture_source"]:checked').value,
        watcher_path: document.getElementById("field-watcher-path").value,
        window_title: fieldWindowTitle.value,
        capture_interval: parseFloat(document.getElementById("field-interval").value),
        webhook_url: document.getElementById("field-webhook-url").value,
        api_key: document.getElementById("field-api-key").value,
        auto_sync: document.getElementById("field-auto-sync").checked
    };
    
    try {
        const res = await fetch("/api/config", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: json = JSON.stringify(data)
        });
        const result = await res.json();
        if (result.status === "ok") {
            closeModal();
            fetchConfig();
        }
    } catch (err) {
        console.error("Error saving config:", err);
        alert("Failed to save config.");
    }
});

// Fetch Active Windows for scrcpy selector
async function fetchWindows() {
    try {
        const res = await fetch("/api/windows");
        const list = await res.json();
        
        // Clear previous options
        dropdownWindows.innerHTML = '<option value="">-- Select Active Window --</option>';
        list.forEach(w => {
            const opt = document.createElement("option");
            opt.value = w.title;
            opt.textContent = w.title;
            if (w.title.toLowerCase() === fieldWindowTitle.value.toLowerCase()) {
                opt.selected = true;
            }
            dropdownWindows.appendChild(opt);
        });
    } catch (e) {
        console.error("Error loading windows:", e);
    }
}

// Render Grid Cards (In-game Overlay)
function renderInGameGrid(slots) {
    elGridCards.innerHTML = "";
    
    const slotKeys = Object.keys(slots).sort((a, b) => parseInt(a) - parseInt(b));
    if (slotKeys.length === 0) {
        elGridCards.innerHTML = `
            <div class="grid-empty-state">
                <i class="fa-solid fa-circle-info"></i>
                <p>No active teams detected</p>
                <span>Please ensure the screenshot contains the standard 3x3 game overlay.</span>
            </div>
        `;
        return;
    }
    
    slotKeys.forEach(slot => {
        const data = slots[slot];
        const card = document.createElement("div");
        card.className = "team-card";
        
        // Header
        const header = document.createElement("header");
        header.className = "team-header";
        
        const badge = document.createElement("span");
        const slotNum = parseInt(slot);
        badge.className = `team-slot-badge slot-${slot}`;
        if (!badge.className.includes("slot-0") && !badge.className.includes("slot-1")) {
            badge.className = `team-slot-badge slot-other`;
        }
        badge.textContent = slot;
        
        const gridPos = document.createElement("span");
        gridPos.className = "team-grid-info";
        gridPos.textContent = `Card R${data.grid_position.row + 1} C${data.grid_position.col + 1}`;
        
        header.appendChild(badge);
        header.appendChild(gridPos);
        card.appendChild(header);
        
        // Body (Players)
        const list = document.createElement("div");
        list.className = "players-list";
        
        data.players.forEach(p => {
            const row = document.createElement("div");
            row.className = `player-row ${p.alive ? 'alive' : 'dead'}`;
            if (p.alive && p.eliminations > 0) {
                row.classList.add("has-kills");
            }
            
            const ident = document.createElement("div");
            ident.className = "player-identity";
            
            const dot = document.createElement("div");
            dot.className = "status-dot";
            
            const name = document.createElement("span");
            name.className = "player-name";
            name.textContent = p.name;
            
            ident.appendChild(dot);
            ident.appendChild(name);
            row.appendChild(ident);
            
            const elim = document.createElement("span");
            elim.className = "elim-badge";
            elim.innerHTML = `<i class="fa-solid fa-skull"></i> ${p.eliminations}`;
            row.appendChild(elim);
            
            list.appendChild(row);
        });
        
        card.appendChild(list);
        elGridCards.appendChild(card);
    });
}

// Render Results cards (Podium/Standings)
function renderResultsStandings(ranks) {
    elResultsCards.innerHTML = "";
    
    const rankKeys = Object.keys(ranks).sort((a, b) => ranks[a].rank - ranks[b].rank);
    if (rankKeys.length === 0) {
        elResultsCards.innerHTML = `<p>No ranks parsed.</p>`;
        return;
    }
    
    rankKeys.forEach(key => {
        const data = ranks[key];
        const card = document.createElement("div");
        card.className = "result-card";
        
        // Rank Indicator Column
        const rankCol = document.createElement("div");
        rankCol.className = `result-rank-col rank-${data.rank}`;
        
        const trophyIcon = document.createElement("i");
        if (data.rank === 1) trophyIcon.className = "fa-solid fa-crown";
        else if (data.rank === 2) trophyIcon.className = "fa-solid fa-medal";
        else if (data.rank === 3) trophyIcon.className = "fa-solid fa-award";
        else trophyIcon.className = "fa-solid fa-trophy";
        
        const rankNum = document.createElement("span");
        rankNum.className = "rank-number";
        rankNum.textContent = data.rank;
        
        rankCol.appendChild(trophyIcon);
        rankCol.appendChild(rankNum);
        card.appendChild(rankCol);
        
        // Players Details Column
        const playersCol = document.createElement("div");
        playersCol.className = "result-players-col";
        
        data.players.forEach(p => {
            const pItem = document.createElement("div");
            pItem.className = "result-player-item";
            
            const pName = document.createElement("span");
            pName.className = "result-player-name";
            pName.textContent = p.name;
            
            const pFinish = document.createElement("span");
            pFinish.className = "result-player-finish";
            pFinish.innerHTML = `<i class="fa-solid fa-crosshairs"></i> ${p.finishes} finishes`;
            
            pItem.appendChild(pName);
            pItem.appendChild(pFinish);
            playersCol.appendChild(pItem);
        });
        
        card.appendChild(playersCol);
        elResultsCards.appendChild(card);
    });
}

// Toggle View Modes
btnViewRaw.addEventListener("click", () => {
    activeViewMode = "raw";
    btnViewRaw.classList.add("active");
    btnViewDebug.classList.remove("active");
    elImgFrame.src = `/latest_frame.jpg?t=${Date.now()}`;
});

btnViewDebug.addEventListener("click", () => {
    activeViewMode = "debug";
    btnViewRaw.classList.remove("active");
    btnViewDebug.classList.add("active");
    elImgFrame.src = `/api/debug_overlay?t=${Date.now()}`;
});

// Refresh Status Endpoint
async function refreshStatus() {
    try {
        const res = await fetch("/api/status");
        const status = await res.json();
        
        // Update stats top badges
        elSource.textContent = status.last_processed_source || "None";
        elTime.textContent = status.last_processed_time || "Never";
        
        // If there was a change in timestamp, refresh image
        if (status.last_processed_time !== lastProcessedTime) {
            lastProcessedTime = status.last_processed_time;
            if (status.has_latest_frame) {
                // Add timestamp query parameter to bust browser cache
                if (activeViewMode === "raw") {
                    elImgFrame.src = `/latest_frame.jpg?t=${Date.now()}`;
                } else {
                    elImgFrame.src = `/api/debug_overlay?t=${Date.now()}`;
                }
            }
        }
        
        // Render content depending on screen type
        if (status.last_result) {
            const result = status.last_result;
            const screenType = result.screen_type;
            
            if (screenType === "in_game_overlay") {
                sectionInGame.style.display = "block";
                sectionResults.style.display = "none";
                
                elOverlayPlayers.textContent = result.remaining_players !== null ? result.remaining_players : "-";
                elOverlayTeams.textContent = result.remaining_teams !== null ? result.remaining_teams : "-";
                
                renderInGameGrid(result.slots);
            } else if (screenType === "match_results") {
                sectionInGame.style.display = "none";
                sectionResults.style.display = "block";
                
                renderResultsStandings(result.ranks);
            }
        }
    } catch (e) {
        console.error("Error refreshing status:", e);
    }
}

// Refresh Event Logs
async function refreshLogs() {
    try {
        const res = await fetch("/api/logs");
        const data = await res.json();
        
        // Only re-render if logs length changes
        if (data.logs.length !== logCount) {
            logCount = data.logs.length;
            elConsole.innerHTML = "";
            
            data.logs.forEach(log => {
                const el = document.createElement("div");
                if (log.includes("[ERROR]")) el.className = "text-danger";
                else if (log.includes("[WARNING]")) el.className = "text-gold";
                else el.className = "text-muted";
                
                el.textContent = log;
                elConsole.appendChild(el);
            });
            
            // Scroll to bottom
            elConsole.scrollTop = elConsole.scrollHeight;
        }
    } catch (e) {
        console.error("Error refreshing logs:", e);
    }
}

// Initialize loops
async function init() {
    await fetchConfig();
    await refreshStatus();
    await refreshLogs();
    
    // Setup regular polling
    setInterval(refreshStatus, 2000);
    setInterval(refreshLogs, 1500);
}

document.addEventListener("DOMContentLoaded", init);

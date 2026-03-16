// =============================================================================
//  1. STATE MANAGEMENT & CONSTANTS
// =============================================================================
let globalEmailData = [];
let currentVisibleRows = [];
let currentPage = 1;
let currentFolder = "inbox"; // Tracks 'inbox' or 'trash'
const rowsPerPage = 10;
const tableBody = document.getElementById("tableBody");

// =============================================================================
//  2. UTILITY & HELPER FUNCTIONS
// =============================================================================

// Extract email from "Name <email@domain.com>" format
function extractEmail(senderString) {
  if (!senderString) return "";
  const emailMatch = senderString.match(/<([^>]+)>/);
  if (emailMatch) return emailMatch[1];
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (emailRegex.test(senderString)) return senderString;
  return "";
}

function getFileExtension(filename) {
  return filename ? filename.split(".").pop().toLowerCase() : "";
}

function getFileType(extension) {
  const types = {
    pdf: "PDF Document",
    jpg: "JPEG Image",
    jpeg: "JPEG Image",
    png: "PNG Image",
    gif: "GIF Image",
    doc: "Word Document",
    docx: "Word Document",
    xls: "Excel Spreadsheet",
    xlsx: "Excel Spreadsheet",
    txt: "Text File",
    zip: "ZIP Archive",
    rar: "RAR Archive",
    mp4: "Video File",
    mp3: "Audio File",
  };
  return types[extension] || "File";
}

function getFileIcon(extension) {
  const icons = {
    pdf: "fas fa-file-pdf",
    jpg: "fas fa-file-image",
    jpeg: "fas fa-file-image",
    png: "fas fa-file-image",
    gif: "fas fa-file-image",
    doc: "fas fa-file-word",
    docx: "fas fa-file-word",
    xls: "fas fa-file-excel",
    xlsx: "fas fa-file-excel",
    txt: "fas fa-file-alt",
    zip: "fas fa-file-archive",
    rar: "fas fa-file-archive",
    mp4: "fas fa-file-video",
    mp3: "fas fa-file-audio",
    default: "fas fa-file",
  };
  return icons[extension] || icons["default"];
}

function truncateFileName(filename, maxLength) {
  if (filename.length <= maxLength) return filename;
  const extension = filename.split(".").pop();
  const nameWithoutExt = filename.substring(0, filename.lastIndexOf("."));
  const truncatedName = nameWithoutExt.substring(
    0,
    maxLength - extension.length - 4
  );
  return `${truncatedName}... .${extension}`;
}

function formatBytes(bytes, decimals = 1) {
  if (bytes === 0) return "0 B";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

// =============================================================================
//  3. DATA FETCHING & SYNCHRONIZATION
// =============================================================================

async function loadTableData() {
  const refreshBtn = document.querySelector(
    'button[onclick="loadTableData()"]'
  );
  try {
    if (refreshBtn)
      refreshBtn.innerHTML =
        '<i class="fas fa-spinner fa-spin"></i> Syncing...';

    // Only sync with Gmail if we are in Inbox
    if (currentFolder === "inbox") {
      await fetch("http://localhost:9191/read-mails");
    }

    const response = await fetch("http://localhost:9191/view-db");
    if (!response.ok) throw new Error(`HTTP error! Status: ${response.status}`);
    const dbData = await response.json();

    // Map Data
    globalEmailData = dbData.map((email, index) => ({
      id: email.id,
      sr: index + 1,
      name: email.sender || "Unknown Sender",
      senderEmail: extractEmail(email.sender) || email.senderEmail || "",
      email: email.sender || "",
      subject: email.subject || "No Subject",
      body: email.body || "",
      att: email.attachmentName || "",
      attachmentPath: email.attachmentPath || "",
      date: email.sendDate || new Date().toLocaleString(),
      status: email.status || "Unread",
      replyHistory: email.replyHistory || [],
      trashed: email.trashed || false,
    }));

    globalEmailData.sort((a, b) => new Date(b.date) - new Date(a.date));

    // Apply Folder Filter immediately
    filterByFolder();

    console.log("Emails synced:", globalEmailData.length);
  } catch (error) {
    console.error("Error loading emails:", error);
    alert("Sync failed. Check Backend.");
  } finally {
    if (refreshBtn)
      refreshBtn.innerHTML =
        '<i class="fas fa-sync"></i> Refresh / Fetch New Emails';
  }
}

// =============================================================================
//  4. NAVIGATION & VIEW LOGIC
// =============================================================================

function switchView(folder) {
  currentFolder = folder;
  currentPage = 1;

  // Update Button Styles
  const btnInbox = document.getElementById("btnInbox");
  const btnTrash = document.getElementById("btnTrash");

  if (btnInbox && btnTrash) {
    if (folder === "inbox") {
      btnInbox.style.background = "var(--primary)";
      btnInbox.style.color = "white";
      btnInbox.style.border = "none";

      btnTrash.style.background = "transparent";
      btnTrash.style.color = "var(--text-muted)";
      btnTrash.style.border = "1px solid var(--text-muted)";
    } else {
      btnTrash.style.background = "#dc3545"; // Red for trash
      btnTrash.style.color = "white";
      btnTrash.style.border = "none";

      btnInbox.style.background = "transparent";
      btnInbox.style.color = "var(--text-muted)";
      btnInbox.style.border = "1px solid var(--text-muted)";
    }
  }

  filterByFolder();
}

function filterByFolder() {
  if (currentFolder === "inbox") {
    currentVisibleRows = globalEmailData.filter((row) => !row.trashed);
  } else {
    currentVisibleRows = globalEmailData.filter((row) => row.trashed);
  }
  renderTable();
}

function updatePagination() {
  const totalPages = Math.ceil(currentVisibleRows.length / rowsPerPage);
  document.getElementById("pageNumber").textContent = currentPage;
  document.getElementById("totalPages").textContent = totalPages;
  document.getElementById("prevBtn").disabled = currentPage === 1;
  document.getElementById("nextBtn").disabled =
    currentPage === totalPages || totalPages === 0;
}

function changePage(dir) {
  currentPage += dir;
  renderTable();
}

// Search Listener
document.getElementById("searchInput").addEventListener("keyup", (e) => {
  const filter = e.target.value.toLowerCase();
  currentVisibleRows = globalEmailData.filter((row) =>
    Object.values(row).some((val) => String(val).toLowerCase().includes(filter))
  );
  currentPage = 1;
  renderTable();
});

// =============================================================================
//  5. RENDERING (TABLE & SWIPE LOGIC)
// =============================================================================

function renderTable() {
  tableBody.innerHTML = "";
  const start = (currentPage - 1) * rowsPerPage;
  const end = start + rowsPerPage;
  const rows = currentVisibleRows.slice(start, end);

  if (rows.length === 0) {
    const msg =
      currentFolder === "inbox" ? "No emails in Inbox." : "Trash is empty.";
    tableBody.innerHTML = `<tr><td colspan="11" style="text-align:center; padding: 20px;">${msg}</td></tr>`;
    updatePagination();
    return;
  }

  rows.forEach((row) => {
    const tr = document.createElement("tr");

    // --- SWIPE LOGIC ---
    tr.style.touchAction = "pan-y";
    tr.style.userSelect = "none";
    tr.style.position = "relative";

    let startX = 0;
    let startY = 0;
    let isDragging = false;

    // Mobile
    tr.addEventListener(
      "touchstart",
      (e) => {
        startX = e.changedTouches[0].screenX;
        startY = e.changedTouches[0].screenY;
      },
      { passive: true }
    );

    tr.addEventListener("touchend", (e) => {
      let endX = e.changedTouches[0].screenX;
      let endY = e.changedTouches[0].screenY;
      handleGesture(startX, startY, endX, endY, tr, row.id);
    });

    // Desktop
    tr.addEventListener("mousedown", (e) => {
      if (
        e.target.tagName === "BUTTON" ||
        e.target.closest("button") ||
        e.target.tagName === "INPUT"
      )
        return;
      isDragging = true;
      startX = e.screenX;
      startY = e.screenY;
      tr.style.cursor = "grabbing";
    });

    tr.addEventListener("mouseup", (e) => {
      if (!isDragging) return;
      isDragging = false;
      tr.style.cursor = "default";
      let endX = e.screenX;
      let endY = e.screenY;
      handleGesture(startX, startY, endX, endY, tr, row.id);
    });

    tr.addEventListener("mouseleave", () => {
      if (isDragging) {
        isDragging = false;
        tr.style.cursor = "default";
      }
    });

    function handleGesture(sX, sY, eX, eY, element, id) {
      if (currentFolder !== "inbox") return; // Only swipe in Inbox
      const diffX = eX - sX;
      const diffY = eY - sY;

      if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
        element.style.transition = "transform 0.3s ease, opacity 0.3s ease";
        element.style.transform =
          diffX < 0 ? "translateX(-100%)" : "translateX(100%)";
        element.style.opacity = "0";
        setTimeout(() => {
          moveToTrash(id);
        }, 300);
      }
    }

    // --- ROW CONTENT ---
    const safeName = row.name ? row.name.replace(/'/g, "\\'") : "";
    const safeSub = row.subject ? row.subject.replace(/'/g, "\\'") : "";

    // Styles
    const isUnread = row.status === "Unread";
    const subjectStyle = isUnread
      ? "font-weight: 700; color: var(--text-main);"
      : "";
    const senderStyle = isUnread ? "font-weight: 700;" : "font-weight: 600;";
    let badgeClass = isUnread
      ? "status-unread"
      : row.status === "Replied"
      ? "status-replied"
      : "status-read";

    // Attachments
    const hasAttachments =
      row.att &&
      !row.att.toLowerCase().includes("no attachments") &&
      row.att.trim() !== "";
    let attIcon = hasAttachments ? "fa-paperclip" : "fa-minus";
    let attAction = hasAttachments ? `openModal('attachments', ${row.id})` : "";
    let attBtnStyle = hasAttachments ? "" : "opacity: 0.5; cursor: default;";

    // Action Buttons
    let actionButtons = "";
    if (currentFolder === "inbox") {
      const replyBtn =
        row.status === "Replied"
          ? `<button class="reply-btn-main" onclick="openReplyModal('${safeName}', '${safeSub}', ${row.id})" title="Send another reply"><i class="fas fa-reply-all"></i> Reply Again</button>`
          : `<button class="reply-btn-main" onclick="openReplyModal('${safeName}', '${safeSub}', ${row.id})"><i class="fas fa-reply"></i> Reply</button>`;
      actionButtons = replyBtn;
    } else {
      actionButtons = `
        <div style="display: flex; gap: 5px;">
            <button class="action-btn" onclick="restoreEmail(${row.id})" title="Restore to Inbox" style="background-color: #28a745; color: white; padding: 6px 10px;">
                <i class="fas fa-trash-restore"></i>
            </button>
            <button class="action-btn" onclick="deletePermanently(${row.id})" title="Delete Permanently" style="background-color: #dc3545; color: white; padding: 6px 10px;">
                <i class="fas fa-times"></i>
            </button>
        </div>
      `;
    }

    // HTML
    tr.innerHTML = `
            <td class="col-id">#${row.id}</td>
            <td>${row.sr}</td>
            <td style="${senderStyle}">${row.name}</td>
            <td style="font-size: 0.85rem; color: var(--text-muted);">${row.senderEmail}</td>
            <td class="col-subject" style="${subjectStyle}">${row.subject}</td>
            <td><button class="action-btn btn-view" onclick="viewEmailBody(${row.id})"><i class="fas fa-eye"></i></button></td>
            <td><button class="action-btn" onclick="${attAction}" style="${attBtnStyle}"><i class="fas ${attIcon}"></i></button></td>
            <td style="white-space: nowrap;">${row.date}</td>
            <td><input type="text" class="inward-input" placeholder="No."></td>
            <td class="${badgeClass}"><span class="badge">${row.status}</span></td>
            <td>${actionButtons}</td>
        `;
    tableBody.appendChild(tr);
  });
  updatePagination();
}

// =============================================================================
//  6. EMAIL ACTIONS (TRASH, RESTORE, DELETE, VIEW)
// =============================================================================

async function moveToTrash(id) {
  try {
    await fetch(`http://localhost:9191/move-to-trash/${id}`, {
      method: "POST",
    });
    const email = globalEmailData.find((e) => e.id === id);
    if (email) email.trashed = true;
    filterByFolder();
  } catch (error) {
    console.error("Failed to move to trash:", error);
    alert("Error moving to trash.");
    renderTable();
  }
}

async function restoreEmail(id) {
  if (!confirm("Restore this email to Inbox?")) return;
  try {
    await fetch(`http://localhost:9191/restore-mail/${id}`, { method: "POST" });
    const email = globalEmailData.find((e) => e.id === id);
    if (email) email.trashed = false;
    filterByFolder();
  } catch (error) {
    console.error("Failed to restore:", error);
    alert("Error restoring email.");
  }
}

async function deletePermanently(id) {
  if (!confirm("Permanently delete this email? This cannot be undone.")) return;
  try {
    const response = await fetch(`http://localhost:9191/delete-mail/${id}`, {
      method: "DELETE",
    });
    if (response.ok) {
      globalEmailData = globalEmailData.filter((e) => e.id !== id);
      filterByFolder();
      alert("Email deleted successfully.");
    } else {
      console.error("Server Error:", response.status);
      alert("Failed to delete. Please make sure the backend is running.");
    }
  } catch (error) {
    console.error("Network Failed:", error);
    alert("Error connecting to backend.");
  }
}

async function viewEmailBody(id) {
  const email = globalEmailData.find((e) => e.id === id);
  if (email) {
    openModal("body", email.body);
    if (email.status === "Unread") {
      try {
        await fetch(`http://localhost:9191/mark-read/${id}`, {
          method: "POST",
        });
        email.status = "Read";
        renderTable();
      } catch (error) {
        console.error("Failed to mark as read:", error);
      }
    }
  } else {
    alert("Error: Email content not found.");
  }
}

// =============================================================================
//  7. REPLY FUNCTIONALITY
// =============================================================================

function openReplyModal(name, subject, id) {
  const email = globalEmailData.find((e) => e.id === id);
  if (!email) return;

  document.getElementById("replyRecipient").textContent = `${name} (${
    email.senderEmail || email.email
  })`;
  document.getElementById("replySubject").textContent = subject;
  document.getElementById("replyHistorySection").style.display = "none";
  document.getElementById("replyText").value = "";

  replyModal.dataset.emailId = id;
  replyModal.dataset.senderEmail = email.senderEmail || email.email;
  replyModal.dataset.originalSubject = subject;
  replyModal.style.display = "block";
  setTimeout(() => document.getElementById("replyText").focus(), 100);
}

async function sendReply() {
  const replyText = document.getElementById("replyText").value.trim();
  const emailId = replyModal.dataset.emailId;
  const senderEmail = replyModal.dataset.senderEmail;
  const originalSubject = replyModal.dataset.originalSubject;

  if (!replyText) {
    alert("Please enter a reply message.");
    return;
  }

  try {
    const sendBtn = document.querySelector("#replyModal .reply-btn-main");
    sendBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Sending...';
    sendBtn.disabled = true;

    const url = `http://localhost:9191/send-reply?toEmail=${encodeURIComponent(
      senderEmail
    )}&subject=${encodeURIComponent(
      "Re: " + originalSubject
    )}&body=${encodeURIComponent(replyText)}&emailId=${emailId}`;
    const response = await fetch(url, { method: "POST" });

    if (response.ok) {
      const email = globalEmailData.find((e) => e.id == emailId);
      if (email) {
        email.status = "Replied";
        renderTable();
      }
      alert("Reply sent successfully!");
      closeReplyModal();
    } else {
      throw new Error("Unknown error");
    }
  } catch (error) {
    console.error("Error:", error);
    alert("Failed to send reply.");
  } finally {
    const sendBtn = document.querySelector("#replyModal .reply-btn-main");
    if (sendBtn) {
      sendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reply';
      sendBtn.disabled = false;
    }
  }
}

// =============================================================================
//  8. ATTACHMENT HANDLING
// =============================================================================

function showAttachments(emailId) {
  const email = globalEmailData.find((e) => e.id === emailId);
  const modalContent = document.getElementById("modalContent");

  if (!email || !email.att) {
    modalContent.innerHTML =
      '<div class="attachment-item no-attachment">No attachments found.</div>';
    return;
  }

  const names = email.att.split(";");
  const paths = email.attachmentPath ? email.attachmentPath.split(";") : [];
  let html = '<div class="attachments-container">';

  names.forEach((name, index) => {
    if (
      !name ||
      name.trim() === "" ||
      name.toLowerCase().includes("no attachments")
    )
      return;

    let downloadFileName = name;
    if (paths[index]) {
      downloadFileName = paths[index].split(/[\\/]/).pop();
    }

    const ext = getFileExtension(name);
    const type = getFileType(ext);
    const sizeId = `size-${emailId}-${index}`;

    html += `
      <div class="attachment-item" style="display: flex; align-items: center; justify-content: space-between; padding: 12px; border-bottom: 1px solid #eee;">
        <div style="display: flex; align-items: center; gap: 15px; flex: 1;">
           <i class="${getFileIcon(
             ext
           )}" style="font-size: 1.8rem; color: var(--primary);"></i>
           <div style="min-width: 0;">
             <div style="font-weight: 600; font-size: 0.95rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;" title="${name}">${name}</div>
             <div style="font-size: 0.8rem; color: #666;">
                ${ext.toUpperCase()} • ${type} • <span id="${sizeId}" style="font-weight:500;">Calculating...</span>
             </div>
           </div>
        </div>
        <div class="attachment-actions" style="display: flex; gap: 10px; align-items: center; margin-left: 10px;">
           ${getAttachmentButtons(downloadFileName)}
        </div>
      </div>
    `;
    fetchFileSize(downloadFileName, sizeId);
  });

  html += "</div>";
  modalContent.innerHTML = html;
  setupAttachmentEvents();
}

async function fetchFileSize(fileName, elementId) {
  try {
    const url = `http://localhost:9191/attachments/${encodeURIComponent(
      fileName
    )}`;
    const response = await fetch(url, { method: "HEAD" });
    if (response.ok) {
      const size = response.headers.get("Content-Length");
      if (size) {
        document.getElementById(elementId).textContent = formatBytes(
          parseInt(size)
        );
      }
    }
  } catch (e) {
    console.error("Size fetch error", e);
  }
}

function getAttachmentButtons(fileName) {
  return `
    <button class="preview-btn action-btn" data-file="${fileName}" title="View / Open"><i class="fas fa-eye"></i></button>
    <button class="download-btn action-btn" data-file="${fileName}" title="Download"><i class="fas fa-download"></i></button>
  `;
}

function setupAttachmentEvents() {
  document.querySelectorAll(".preview-btn").forEach((btn) => {
    btn.addEventListener("click", function () {
      const fileName = this.getAttribute("data-file");
      const url = `http://localhost:9191/attachments/${encodeURIComponent(
        fileName
      )}?view=true`;
      window.open(url, "_blank");
    });
  });

  document.querySelectorAll(".download-btn").forEach((btn) => {
    btn.addEventListener("click", function () {
      const fileName = this.getAttribute("data-file");
      const url = `http://localhost:9191/attachments/${encodeURIComponent(
        fileName
      )}`;
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    });
  });
}

function previewImage(fileUrl, fileName) {
  const imagePreviewModal =
    document.getElementById("imagePreviewModal") || createImagePreviewModal();
  const imagePreview = document.getElementById("imagePreview");
  const imageTitle = document.getElementById("imageTitle");

  imageTitle.textContent = fileName;
  imagePreview.src = fileUrl;
  imagePreview.onerror = function () {
    imagePreview.src = "";
    imagePreview.alt = "Unable to load image. Check Backend.";
  };
  imagePreviewModal.style.display = "block";
}

function previewPDF(fileUrl) {
  window.open(fileUrl, "_blank");
}

function downloadFile(fileName) {
  const url = `http://localhost:9191/attachments/${encodeURIComponent(
    fileName
  )}`;
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

function createImagePreviewModal() {
  const modal = document.createElement("div");
  modal.id = "imagePreviewModal";
  modal.className = "modal";
  modal.innerHTML = `
    <div class="modal-content" style="max-width: 90vw; max-height: 90vh;">
      <span class="close" onclick="document.getElementById('imagePreviewModal').style.display='none'">&times;</span>
      <h3 id="imageTitle" style="margin-top:0; margin-bottom:15px;"></h3>
      <div style="display: flex; justify-content: center; align-items: center; min-height: 300px; background: var(--bg-body);">
        <img id="imagePreview" style="max-width: 100%; max-height: 70vh; object-fit: contain;" alt="Preview">
      </div>
      <div style="text-align: center; margin-top: 15px;">
        <button class="download-btn" onclick="downloadFile(document.getElementById('imageTitle').textContent)" style="padding: 8px 16px;">
          <i class="fas fa-download"></i> Download Image
        </button>
      </div>
    </div>
  `;
  document.body.appendChild(modal);
  return modal;
}

// =============================================================================
//  9. MODALS & UI HELPERS
// =============================================================================

const modal = document.getElementById("myModal");
const replyModal = document.getElementById("replyModal");

function openModal(type, content) {
  const modalTitle = document.getElementById("modalTitle");
  const modalContent = document.getElementById("modalContent");
  const modalWrapper = modalContent.parentNode;

  modalTitle.textContent = type === "body" ? "Email Body" : "Attachments";
  modalContent.innerHTML = "";

  if (type === "body") {
    modalWrapper.style.maxHeight = "300px";
    modalWrapper.style.overflowY = "auto";
    modalContent.textContent = content;
    modalContent.style.whiteSpace = "pre-wrap";
  } else if (type === "attachments") {
    modalWrapper.style.maxHeight = "none";
    modalWrapper.style.overflowY = "visible";
    showAttachments(content); // content is email ID
  }
  modal.style.display = "block";
}

function closeModal() {
  modal.style.display = "none";
  const imagePreviewModal = document.getElementById("imagePreviewModal");
  if (imagePreviewModal) imagePreviewModal.style.display = "none";
}

function closeReplyModal() {
  replyModal.style.display = "none";
}

window.onclick = (e) => {
  if (e.target === modal) closeModal();
  if (e.target === replyModal) closeReplyModal();
  const imagePreviewModal = document.getElementById("imagePreviewModal");
  if (imagePreviewModal && e.target === imagePreviewModal)
    imagePreviewModal.style.display = "none";
};

// =============================================================================
//  10. THEME & INITIALIZATION
// =============================================================================

function setupDarkMode() {
  const toggle = document.getElementById("dark-mode");
  const body = document.body;

  if (localStorage.getItem("theme") === "dark") {
    body.classList.add("dark");
    if (toggle) toggle.checked = true;
  }

  if (toggle) {
    toggle.addEventListener("change", () => {
      if (toggle.checked) {
        body.classList.add("dark");
        localStorage.setItem("theme", "dark");
      } else {
        body.classList.remove("dark");
        localStorage.setItem("theme", "light");
      }
    });
  }
}

document.addEventListener("DOMContentLoaded", () => {
  loadTableData();
  setupDarkMode();
});

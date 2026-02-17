// ── State ──────────────────────────────────────────────
let contacts = [];
let currentFilter = 'all';
let currentIndex = 0;

const STORAGE_KEY = 'linkedin-swiper-decisions';

function loadDecisions() {
    try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch {
        return {};
    }
}

function saveDecision(email, decision) {
    const decisions = loadDecisions();
    decisions[email] = decision;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(decisions));
}

function getDecision(contact) {
    const decisions = loadDecisions();
    return decisions[contactKey(contact)];
}

function contactKey(contact) {
    return contact.email || contact.linkedin || `${contact.prenom}-${contact.nom}`;
}

// ── CSV Parsing ───────────────────────────────────────
function parseCSV(text) {
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) return [];

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());

    const mapping = {
        nom: findHeader(headers, ['nom', 'last_name', 'lastname', 'family_name']),
        prenom: findHeader(headers, ['prenom', 'prénom', 'first_name', 'firstname', 'given_name']),
        entreprise: findHeader(headers, ['entreprise', 'company', 'société', 'societe', 'organization']),
        poste: findHeader(headers, ['poste', 'position', 'title', 'job_title', 'role']),
        categorie: findHeader(headers, ['categorie', 'catégorie', 'category', 'type']),
        linkedin: findHeader(headers, ['url_linkedin', 'url linkedin', 'linkedin', 'linkedin_url', 'profile_url']),
        email: findHeader(headers, ['email', 'e-mail', 'mail', 'email_address']),
    };

    const result = [];
    for (let i = 1; i < lines.length; i++) {
        const values = parseCSVLine(lines[i]);
        if (values.length < 2) continue;

        result.push({
            nom: getVal(values, mapping.nom),
            prenom: getVal(values, mapping.prenom),
            entreprise: getVal(values, mapping.entreprise),
            poste: getVal(values, mapping.poste),
            categorie: normalizeCategory(getVal(values, mapping.categorie)),
            linkedin: getVal(values, mapping.linkedin),
            email: getVal(values, mapping.email),
        });
    }
    return result;
}

function parseCSVLine(line) {
    const result = [];
    let current = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inQuotes) {
            if (ch === '"' && line[i + 1] === '"') {
                current += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = false;
            } else {
                current += ch;
            }
        } else {
            if (ch === '"') {
                inQuotes = true;
            } else if (ch === ',' || ch === ';') {
                result.push(current.trim());
                current = '';
            } else {
                current += ch;
            }
        }
    }
    result.push(current.trim());
    return result;
}

function findHeader(headers, candidates) {
    for (const c of candidates) {
        const idx = headers.indexOf(c);
        if (idx !== -1) return idx;
    }
    return -1;
}

function getVal(values, index) {
    return index >= 0 && index < values.length ? values[index].trim() : '';
}

function normalizeCategory(cat) {
    const lower = cat.toLowerCase().trim();
    if (lower.includes('brand') || lower.includes('marque')) return 'brand';
    if (lower.includes('agenc')) return 'agency';
    if (!lower || lower === 'other' || lower === 'autre') return 'other';
    return lower;
}

// ── Filtering ─────────────────────────────────────────
function getFilteredContacts() {
    const decisions = loadDecisions();
    return contacts.filter(c => {
        if (decisions[contactKey(c)]) return false;
        if (currentFilter !== 'all' && c.categorie !== currentFilter) return false;
        return true;
    });
}

function getAcceptedContacts() {
    const decisions = loadDecisions();
    return contacts.filter(c => decisions[contactKey(c)] === 'accepted');
}

// ── Category color class ──────────────────────────────
function categoryClass(cat) {
    if (cat === 'brand') return 'brand';
    if (cat === 'agency') return 'agency';
    if (cat === 'other') return 'other';
    return 'default';
}

// ── Render Cards ──────────────────────────────────────
function renderCards() {
    const stack = document.getElementById('card-stack');
    const emptyState = document.getElementById('empty-state');
    const actions = document.getElementById('swipe-actions');
    stack.innerHTML = '';

    const pending = getFilteredContacts();
    updateCounters();

    if (pending.length === 0) {
        stack.classList.add('hidden');
        emptyState.classList.remove('hidden');
        actions.classList.add('hidden');
        return;
    }

    stack.classList.remove('hidden');
    emptyState.classList.add('hidden');
    actions.classList.remove('hidden');

    // Show up to 3 stacked cards (top card + 2 behind)
    const visible = pending.slice(0, 3);
    visible.forEach((contact, i) => {
        const card = createCardElement(contact, i === 0);
        stack.appendChild(card);
    });

    // Attach drag to top card
    if (stack.firstChild) {
        setupDrag(stack.firstChild);
    }
}

function createCardElement(contact, isTop) {
    const card = document.createElement('div');
    card.className = 'contact-card';
    card.dataset.key = contactKey(contact);

    const fullName = `${contact.prenom} ${contact.nom}`.trim();
    const catClass = categoryClass(contact.categorie);

    card.innerHTML = `
        <span class="card-category ${catClass}">${contact.categorie || 'N/A'}</span>
        <div class="card-name">${escapeHTML(fullName) || 'Inconnu'}</div>
        <div class="card-position">${escapeHTML(contact.poste) || ''}</div>
        <div class="card-company">${escapeHTML(contact.entreprise) || ''}</div>
        <div class="card-details">
            ${contact.email ? `<span>✉ ${escapeHTML(contact.email)}</span>` : ''}
            ${contact.linkedin ? `<a href="${escapeHTML(contact.linkedin)}" target="_blank">🔗 Profil LinkedIn</a>` : ''}
        </div>
        ${isTop ? `
            <div class="swipe-indicator like">GARDER</div>
            <div class="swipe-indicator nope">PASSER</div>
        ` : ''}
    `;
    return card;
}

function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

// ── Counters ──────────────────────────────────────────
function updateCounters() {
    const decisions = loadDecisions();
    let accepted = 0, rejected = 0;
    contacts.forEach(c => {
        const d = decisions[contactKey(c)];
        if (d === 'accepted') accepted++;
        if (d === 'rejected') rejected++;
    });
    const remaining = getFilteredContacts().length;

    document.getElementById('counter-remaining').textContent = `${remaining} restant${remaining > 1 ? 's' : ''}`;
    document.getElementById('counter-accepted').textContent = `✓ ${accepted}`;
    document.getElementById('counter-rejected').textContent = `✗ ${rejected}`;
}

// ── Drag / Swipe Logic ────────────────────────────────
function setupDrag(card) {
    let startX = 0, startY = 0, currentX = 0, isDragging = false;

    const onStart = (e) => {
        isDragging = true;
        const point = e.touches ? e.touches[0] : e;
        startX = point.clientX;
        startY = point.clientY;
        card.style.transition = 'none';
    };

    const onMove = (e) => {
        if (!isDragging) return;
        const point = e.touches ? e.touches[0] : e;
        currentX = point.clientX - startX;
        const rotation = currentX * 0.08;
        card.style.transform = `translateX(${currentX}px) rotate(${rotation}deg)`;

        // Show swipe indicators
        const likeIndicator = card.querySelector('.swipe-indicator.like');
        const nopeIndicator = card.querySelector('.swipe-indicator.nope');
        if (likeIndicator) likeIndicator.style.opacity = Math.min(currentX / 100, 1);
        if (nopeIndicator) nopeIndicator.style.opacity = Math.min(-currentX / 100, 1);
    };

    const onEnd = () => {
        if (!isDragging) return;
        isDragging = false;
        card.style.transition = '';

        const threshold = 100;
        if (currentX > threshold) {
            swipe('accepted', card);
        } else if (currentX < -threshold) {
            swipe('rejected', card);
        } else {
            card.style.transform = '';
            const likeIndicator = card.querySelector('.swipe-indicator.like');
            const nopeIndicator = card.querySelector('.swipe-indicator.nope');
            if (likeIndicator) likeIndicator.style.opacity = 0;
            if (nopeIndicator) nopeIndicator.style.opacity = 0;
        }
        currentX = 0;
    };

    card.addEventListener('mousedown', onStart);
    document.addEventListener('mousemove', onMove);
    document.addEventListener('mouseup', onEnd);

    card.addEventListener('touchstart', onStart, { passive: true });
    document.addEventListener('touchmove', onMove, { passive: true });
    document.addEventListener('touchend', onEnd);
}

function swipe(decision, card) {
    const key = card.dataset.key;
    const contact = contacts.find(c => contactKey(c) === key);
    if (!contact) return;

    saveDecision(key, decision);

    card.classList.add(decision === 'accepted' ? 'swiping-right' : 'swiping-left');
    card.addEventListener('animationend', () => {
        renderCards();
    }, { once: true });
}

// ── Button Actions ────────────────────────────────────
document.getElementById('btn-accept').addEventListener('click', () => {
    const topCard = document.querySelector('.card-stack .contact-card');
    if (topCard) swipe('accepted', topCard);
});

document.getElementById('btn-reject').addEventListener('click', () => {
    const topCard = document.querySelector('.card-stack .contact-card');
    if (topCard) swipe('rejected', topCard);
});

// Keyboard shortcuts
document.addEventListener('keydown', (e) => {
    if (document.getElementById('contact-modal').classList.contains('hidden') === false) return;
    if (!document.getElementById('swiper-screen').classList.contains('active')) return;

    if (e.key === 'ArrowRight' || e.key === 'l') {
        document.getElementById('btn-accept').click();
    } else if (e.key === 'ArrowLeft' || e.key === 'h') {
        document.getElementById('btn-reject').click();
    }
});

// ── Filters ───────────────────────────────────────────
function setupFilters() {
    const container = document.querySelector('.filters');
    const categories = [...new Set(contacts.map(c => c.categorie).filter(Boolean))];

    container.innerHTML = '<button class="filter-btn active" data-category="all">Tous</button>';
    categories.forEach(cat => {
        const btn = document.createElement('button');
        btn.className = 'filter-btn';
        btn.dataset.category = cat;
        btn.textContent = cat.charAt(0).toUpperCase() + cat.slice(1);
        container.appendChild(btn);
    });

    container.addEventListener('click', (e) => {
        if (!e.target.classList.contains('filter-btn')) return;
        container.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        e.target.classList.add('active');
        currentFilter = e.target.dataset.category;
        renderCards();
    });
}

// ── Screens ───────────────────────────────────────────
function showScreen(id) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    document.getElementById(id).classList.add('active');
}

function showSwiper() {
    showScreen('swiper-screen');
    renderCards();
}

function showAccepted() {
    showScreen('accepted-screen');
    renderAcceptedList();
}

// ── Accepted List ─────────────────────────────────────
function renderAcceptedList() {
    const list = document.getElementById('accepted-list');
    const accepted = getAcceptedContacts();

    if (accepted.length === 0) {
        list.innerHTML = '<p style="text-align:center; color:#777; padding:3rem;">Aucun contact accepté pour l\'instant.</p>';
        return;
    }

    list.innerHTML = accepted.map(contact => {
        const fullName = `${contact.prenom} ${contact.nom}`.trim();
        const catClass = categoryClass(contact.categorie);
        return `
            <div class="accepted-card">
                <div class="accepted-info">
                    <h3>${escapeHTML(fullName)}</h3>
                    <p>${escapeHTML(contact.poste)} — ${escapeHTML(contact.entreprise)}</p>
                    <span class="accepted-category card-category ${catClass}">${contact.categorie}</span>
                </div>
                <div class="accepted-actions">
                    <button class="btn-contact" onclick="openContactModal('${escapeAttr(contactKey(contact))}')">Contacter</button>
                </div>
            </div>
        `;
    }).join('');
}

function escapeAttr(str) {
    return str.replace(/'/g, "\\'").replace(/"/g, '&quot;');
}

// ── Contact Modal ─────────────────────────────────────
function openContactModal(key) {
    const contact = contacts.find(c => contactKey(c) === key);
    if (!contact) return;

    const fullName = `${contact.prenom} ${contact.nom}`.trim();
    document.getElementById('modal-name').textContent = fullName;

    // WhatsApp - opens web.whatsapp.com with a search for the contact name
    const waUrl = `https://wa.me/?text=Bonjour ${encodeURIComponent(fullName)}`;
    document.getElementById('modal-whatsapp').href = waUrl;

    // Email
    if (contact.email) {
        document.getElementById('modal-email').href = `mailto:${contact.email}`;
        document.getElementById('modal-email').classList.remove('hidden');
    } else {
        document.getElementById('modal-email').classList.add('hidden');
    }

    // LinkedIn
    if (contact.linkedin) {
        document.getElementById('modal-linkedin').href = contact.linkedin;
        document.getElementById('modal-linkedin').classList.remove('hidden');
    } else {
        document.getElementById('modal-linkedin').classList.add('hidden');
    }

    document.getElementById('contact-modal').classList.remove('hidden');
}

function closeModal() {
    document.getElementById('contact-modal').classList.add('hidden');
}

document.getElementById('contact-modal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
});

// ── File Upload ───────────────────────────────────────
const dropZone = document.getElementById('drop-zone');
const csvInput = document.getElementById('csv-input');

dropZone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {
    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropZone.classList.remove('dragover');
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
});

dropZone.addEventListener('click', (e) => {
    // Avoid double-triggering when clicking on the label (which natively opens file dialog)
    if (e.target.tagName === 'LABEL' || e.target.tagName === 'INPUT') return;
    csvInput.click();
});

csvInput.addEventListener('change', () => {
    if (csvInput.files[0]) handleFile(csvInput.files[0]);
});

function handleFile(file) {
    if (!file.name.endsWith('.csv')) {
        alert('Veuillez sélectionner un fichier CSV.');
        return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
        contacts = parseCSV(e.target.result);
        if (contacts.length === 0) {
            alert('Aucun contact trouvé dans le fichier. Vérifiez le format.');
            return;
        }
        setupFilters();
        showScreen('swiper-screen');
        renderCards();
    };
    reader.readAsText(file);
}

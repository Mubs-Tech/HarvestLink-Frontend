/* ---------- 1. SETTINGS ---------- */
const onMyComputer = ['localhost', '127.0.0.1', ''].includes(location.hostname);
const API_URL = onMyComputer
  ? 'http://localhost:3000'
  : 'postgresql://harvest_db_m4iv_user:2TJQSEqky1osumVmE8heWdZZcZKQnS3y@dpg-dcjvghavcj2c73fac0eg-a.ohio-postgres.render.com/harvest_db_m4iv';

const FRESHNESS = ['Fresh Harvest', 'Sell Soon', 'Sold Out'];

let currentUser = null;


/* ---------- 2. SMALL HELPER FUNCTIONS ---------- */

function $(selector) {
  return document.querySelector(selector);
}

function safe(text) {
  return String(text ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
}

async function callApi(path, method = 'GET', data) {
  const response = await fetch(API_URL + '/api' + path, {
    method: method,
    body: data ? JSON.stringify(data) : undefined,
    headers: {
      'Content-Type': 'application/json',
      Authorization: 'Bearer ' + localStorage.getItem('token'),
    },
  });
  const answer = await response.json();
  if (!response.ok) {
    throw new Error(answer.error);
  }
  return answer;
}

function input(name, value = '', type = 'text', required = true) {
  return `<input name="${name}" type="${type}" placeholder="${name}"
           aria-label="${name}" value="${safe(value)}" ${required ? 'required' : ''}>`;
}

function dropdown(name, options, selected = '') {
  let html = `<select name="${name}" aria-label="${name}">`;
  for (const option of options) {
    html += `<option value="${option}" ${option === selected ? 'selected' : ''}>
               ${option || 'Any ' + name}</option>`;
  }
  return html + '</select>';
}

function makeForm(fields, buttonText, className) {
  return `<form class="${className}">${fields}<button>${buttonText}</button></form>`;
}

function onSubmit(formElement, action) {
  formElement.addEventListener('submit', async (event) => {
    event.preventDefault();
    showMessage('');
    try {
      await action(Object.fromEntries(new FormData(formElement)));
    } catch (error) {
      showMessage(error.message);
    }
  });
}

function showMessage(text) {
  $('#message').textContent = text;
}

const FALLBACK_ASSETS = [
  'assets/hero.png',
  'assets/farmgate.jpg',
  'assets/tomatoes.jpg',
  'assets/maize.jpg',
  'assets/cassava.jpg',
  'assets/handling.jpg',
  'assets/drying.jpg',
];

function getProduceImage(l) {
  const text = `${l.produce || ''} ${l.variety || ''}`.toLowerCase();

  if (text.includes('tomato')) return 'assets/tomatoes.jpg';
  if (text.includes('maize') || text.includes('corn')) return 'assets/maize.jpg';
  if (
    text.includes('cassava') ||
    text.includes('yam') ||
    text.includes('cocoyam') ||
    text.includes('potato')
  ) {
    return 'assets/cassava.jpg';
  }
  if (text.includes('plantain') || text.includes('banana')) return 'assets/plantain.png';

  const seed = Math.abs(Number(l.id) || text.length || 0);
  return FALLBACK_ASSETS[seed % FALLBACK_ASSETS.length];
}


/* ---------- 3. SWITCHING BETWEEN PAGES ---------- */

const appPages = {
  login: showLogin,
  signup: showSignup,
  profile: showProfile,
  listings: showListings,
  inquiries: showInquiries,
  guides: showGuides,
  admin: showAdmin,
};

function updateNavActive(name) {
  const navMap = {
    home: '#home',
    learn: '#home',
    markets: '#markets',
    priceboard: '#markets',
    'price-board': '#markets',
    listings: '#listings',
    guides: '#guides',
    about: '#about',
  };

  const target = navMap[name] || '';

  document.querySelectorAll('header nav a').forEach((link) => {
    const isActive = target !== '' && link.getAttribute('href') === target;
    link.classList.toggle('active', isActive);
    if (isActive) {
      link.setAttribute('aria-current', 'page');
    } else {
      link.removeAttribute('aria-current');
    }
  });
}

async function showPage() {
  let name = location.hash.slice(1) || 'home';

  currentUser = await getCurrentUser();
  updateHeader();
  updateNavActive(name);
  $('header').classList.remove('open');

  if (name === 'logout') {
    localStorage.removeItem('token');
    location.hash = 'login';
    return;
  }

  const onHomePage = ['home', 'learn'].includes(name);
  const onAboutPage = name === 'about';
  const onPriceBoardPage = ['markets', 'priceboard', 'price-board'].includes(name);

  $('#page-home').hidden = !onHomePage;
  $('#page-about').hidden = !onAboutPage;
  $('#page-price-board').hidden = !onPriceBoardPage;
  $('#page-app').hidden = onHomePage || onAboutPage || onPriceBoardPage;

  window.scrollTo(0, 0);

  if (onPriceBoardPage) {
    await renderPriceBoard();
    return;
  }

  if (onHomePage) {
    const section = document.getElementById(name);
    if (section) section.scrollIntoView();
  } else if (!onAboutPage) {
    showMessage('');
    const draw = appPages[name] || showListings;
    try {
      await draw();
    } catch (error) {
      showMessage(error.message);
      $('#view').innerHTML = '';
    }
  }
}

async function getCurrentUser() {
  if (!localStorage.getItem('token')) return null;
  try {
    return await callApi('/me');
  } catch (error) {
    return null;
  }
}

function updateHeader() {
  let html = '';
  if (currentUser) {
    if (currentUser.role === 'buyer' || currentUser.role === 'farmer') {
      html += '<a href="#inquiries">Inquiries</a>';
    }
    if (currentUser.role === 'admin') {
      html += '<a href="#admin">Admin</a>';
    }
    html += '<a href="#profile">Profile</a><a class="btn" href="#logout">Log out</a>';
  } else {
    html = '<a href="#login">Login</a><a class="btn" href="#signup">Get Started ↗</a>';
  }
  $('#account').innerHTML = html;
}

$('#menu').addEventListener('click', () => {
  const isOpen = $('header').classList.toggle('open');
  $('#menu').setAttribute('aria-expanded', isOpen);
});

window.addEventListener('hashchange', showPage);


/* ---------- 4. LOGIN, SIGN UP AND PROFILE ---------- */

function loginCard(title, text, formHtml) {
  return `<div class="login-card">
            <div class="login-left"><h2>${title}</h2><p>${text}</p></div>
            <div class="login-right">${formHtml}</div>
          </div>`;
}

async function signIn(path, data) {
  const answer = await callApi(path, 'POST', data);
  localStorage.setItem('token', answer.token);
  location.hash = 'profile';
  showPage();
}

function showLogin() {
  $('#view').innerHTML = loginCard(
    'Welcome back to the harvest.',
    'Log in to check prices and connect with farmers and buyers.',
    '<h1>Log in</h1>' +
      makeForm(input('email', '', 'email') + input('password', '', 'password'), 'Log in', 'login-form') +
      '<p>New here? <a href="#signup">Create an account</a></p>'
  );
  onSubmit($('.login-form'), (data) => signIn('/login', data));
}

function showSignup() {
  $('#view').innerHTML = loginCard(
    'Grow with HarvestLink.',
    'Create an account to list produce or buy directly from farmers.',
    '<h1>Create account</h1>' +
      makeForm(
        input('name') +
          input('email', '', 'email') +
          input('password', '', 'password') +
          dropdown('role', ['farmer', 'buyer', 'educator']),
        'Register',
        'signup-form'
      ) +
      '<p>Already registered? <a href="#login">Log in</a></p>'
  );
  onSubmit($('.signup-form'), (data) => signIn('/register', data));
}

function showProfile() {
  if (!currentUser) return showLogin();
  $('#view').innerHTML =
    '<h1>My profile</h1>' +
    `<p>${safe(currentUser.email)} · <span class="badge">${currentUser.role}</span></p>` +
    makeForm(
      input('name', currentUser.name) +
        input('location', currentUser.location, 'text', false) +
        input('contact', currentUser.contact, 'text', false) +
        input('market', currentUser.market, 'text', false),
      'Save',
      'profile-form'
    );
  onSubmit($('.profile-form'), async (data) => {
    await callApi('/me', 'PUT', data);
    await showPage();
    showMessage('Profile saved');
  });
}


/* ---------- 5. LISTINGS (the marketplace) ---------- */

function listingFields(l = {}) {
  return (
    input('produce', l.produce) +
    input('variety', l.variety, 'text', false) +
    input('quantity', l.quantity) +
    input('price', l.price, 'number') +
    input('market', l.market) +
    input('available', l.available, 'text', false) +
    dropdown('status', FRESHNESS, l.status)
  );
}

async function showListings(filters = {}) {
  const listings = await callApi('/listings?' + new URLSearchParams(filters));
  const role = currentUser ? currentUser.role : null;

  let html = '<h1>Produce and prices</h1>';
  html += makeForm(
    input('produce', filters.produce, 'text', false) +
      input('market', filters.market, 'text', false) +
      dropdown('status', ['', ...FRESHNESS], filters.status),
    'Search',
    'search-form'
  );

  if (role === 'farmer') {
    html += `<details class="post-listing-box">
               <summary>＋ Post a new produce listing</summary>
               ${makeForm(listingFields(), 'Post listing', 'post-form')}
             </details>`;
  }

  html += '<div class="listings-grid">';
  for (const l of listings) {
    const canEdit = currentUser && (role === 'admin' || currentUser.id === l.seller_id);
    const imgSrc = getProduceImage(l);
    const imgFallback =
      imgSrc === 'assets/plantain.png' ? 'assets/cassava.jpg' : 'assets/hero.png';

    html += `<article class="card listing-card" data-id="${l.id}">
      <div class="listing-img-wrap">
        <img
          src="${safe(imgSrc)}"
          alt="${safe(l.produce)}"
          onerror="this.onerror=null;this.src='${imgFallback}'"
        />
        <span class="badge listing-badge">${safe(l.status)}</span>
      </div>
      <div class="body listing-body">
        <h3>${safe(l.produce)}${l.variety ? ` <span>${safe(l.variety)}</span>` : ''}</h3>
        <p class="muted">⌖ ${safe(l.market)}${l.available ? ` · ${safe(l.available)}` : ''}</p>
        <p class="price"><b>GHS ${safe(l.price)}</b> per unit · ${safe(l.quantity)}</p>
        <p class="muted listing-seller">Seller: ${safe(l.seller)}</p>`;

    if (role === 'buyer' && l.status !== 'Sold Out') {
      html += makeForm(input('message'), 'Reserve / inquire', 'inquiry-form');
    }

    if (canEdit) {
      html += `<details class="listing-edit-details"><summary>Edit listing</summary>
                 ${makeForm(listingFields(l), 'Save changes', 'edit-form')}
                 <button type="button" class="remove-button">Remove listing</button>
               </details>`;
    }

    html += `</div></article>`;
  }

  if (listings.length === 0) {
    html += '<p class="empty-listings">No listings found.</p>';
  }
  html += '</div>';
  $('#view').innerHTML = html;

  onSubmit($('.search-form'), (data) => showListings(data));

  if ($('.post-form')) {
    onSubmit($('.post-form'), async (data) => {
      await callApi('/listings', 'POST', data);
      showListings();
    });
  }

  document.querySelectorAll('.listing-card').forEach((card) => {
    const id = card.dataset.id;
    const inquiryForm = card.querySelector('.inquiry-form');
    const editForm = card.querySelector('.edit-form');
    const removeButton = card.querySelector('.remove-button');

    if (inquiryForm) {
      onSubmit(inquiryForm, async (data) => {
        await callApi('/inquiries', 'POST', { message: data.message, listing_id: id });
        location.hash = 'inquiries';
      });
    }
    if (editForm) {
      onSubmit(editForm, async (data) => {
        await callApi('/listings/' + id, 'PUT', data);
        showListings();
      });
    }
    if (removeButton) {
      removeButton.addEventListener('click', async () => {
        if (confirm('Remove this listing?')) {
          await callApi('/listings/' + id, 'DELETE');
          showListings();
        }
      });
    }
  });
}


/* ---------- 6. INQUIRIES (buyer requests) ---------- */

async function showInquiries() {
  const inquiries = await callApi('/inquiries');
  let html = '<h1>Inquiries</h1><div class="grid">';
  for (const i of inquiries) {
    html += `<div class="card">
      <span class="badge">${i.status}</span>
      <h3>${safe(i.produce)}</h3>
      <p>${safe(i.message)}<br>Buyer: ${safe(i.buyer)} ${safe(i.buyer_contact)}</p>`;
    if (currentUser.role === 'farmer' && i.status === 'Pending') {
      html += `<button data-id="${i.id}">Accepted</button>
               <button data-id="${i.id}">Declined</button>`;
    }
    html += '</div>';
  }
  if (inquiries.length === 0) html += '<p>None yet.</p>';
  $('#view').innerHTML = html + '</div>';

  document.querySelectorAll('#view button').forEach((button) => {
    button.addEventListener('click', async () => {
      await callApi('/inquiries/' + button.dataset.id, 'PUT', { status: button.textContent });
      showInquiries();
    });
  });
}


/* ---------- 7. GUIDES (the Learning Hub) ---------- */

const GUIDE_TOPICS = ['', 'Storage', 'Post-harvest', 'Farming tips', 'Market skills'];

let guideFilters = { category: '', q: '' };

function guideFields(g = {}) {
  return (
    input('title', g.title) +
    input('crop', g.crop) +
    input('topic', g.topic) +
    input('summary', g.summary, 'text', false) +
    input('read_time', g.read_time, 'number', false) +
    input('image', g.image, 'text', false) +
    input('body', g.body)
  );
}

async function showGuides() {
  const guides = await callApi('/guides?' + new URLSearchParams(guideFilters));
  const isAdmin = currentUser && currentUser.role === 'admin';

  let html = `<div class="guide-page">
    <p class="eyebrow">LEARN AT YOUR PACE</p>
    <h1>Explore the guides</h1>
    <p class="guide-intro">Find practical advice for the moments that matter, from harvest to sale.</p>`;

  html += '<div class="guide-controls"><div class="chips">';
  for (const topic of GUIDE_TOPICS) {
    const active = topic === guideFilters.category ? 'chip active' : 'chip';
    html += `<button class="${active}" data-topic="${topic}">${topic || 'All guides'}</button>`;
  }
  html += `</div>
    <form class="search-form guide-search">
      <input name="q" value="${safe(guideFilters.q)}" placeholder="⌕  Search by crop or topic" aria-label="Search guides">
    </form></div>`;

  if (isAdmin) {
    html += `<details class="admin-add"><summary>Add a guide (admin)</summary>
               ${makeForm(guideFields(), 'Add', 'add-form')}</details>`;
  }

  html += `<p class="guide-count">${guides.length} guide${guides.length === 1 ? '' : 's'}</p>
           <div class="guide-grid">`;
  for (const g of guides) {
    html += `<div class="card guide-card" data-id="${g.id}">
      ${g.image ? `<img src="${safe(g.image)}" alt="${safe(g.title)}">` : ''}
      <div class="guide-text">
        <p class="guide-meta"><b>${safe(g.topic).toUpperCase()}</b> &nbsp;•&nbsp; ${safe(g.read_time)} min read</p>
        <h3>${safe(g.title)}</h3>
        <p class="guide-summary">${safe(g.summary)}</p>
        <details><summary>Read guide →</summary><p class="guide-body">${safe(g.body)}</p></details>
        ${isAdmin ? `<details><summary>Edit (admin)</summary>${makeForm(guideFields(g), 'Save', 'edit-form')}</details>` : ''}
      </div>
    </div>`;
  }
  if (guides.length === 0) html += '<p>No guides found.</p>';
  $('#view').innerHTML = html + '</div></div>';

  document.querySelectorAll('.chip').forEach((chip) => {
    chip.addEventListener('click', () => {
      guideFilters.category = chip.dataset.topic;
      showGuides();
    });
  });
  onSubmit($('.guide-search'), (data) => {
    guideFilters.q = data.q;
    showGuides();
  });
  if ($('.add-form')) {
    onSubmit($('.add-form'), async (data) => {
      await callApi('/guides', 'POST', data);
      showGuides();
    });
  }
  document.querySelectorAll('.edit-form').forEach((editForm) => {
    const id = editForm.closest('.card').dataset.id;
    onSubmit(editForm, async (data) => {
      await callApi('/guides/' + id, 'PUT', data);
      showGuides();
    });
  });
}


/* ---------- 8. ADMIN DASHBOARD ---------- */

async function showAdmin() {
  if (!currentUser || currentUser.role !== 'admin') {
    showMessage('Admins only');
    return;
  }

  const [summary, listings, guides] = await Promise.all([
    callApi('/summary'),
    callApi('/listings'),
    callApi('/guides'),
  ]);

  let html = '<h1>Admin Dashboard</h1>';

  // 1. Summary counts
  html += '<h2>Market summary</h2><div class="admin-stats">';
  html += `<div class="admin-stat"><span>Active listings</span><b>${summary.active_listings}</b></div>`;
  html += `<div class="admin-stat"><span>Inquiries placed</span><b>${summary.inquiries}</b></div>`;
  for (const group of summary.users) {
    html += `<div class="admin-stat"><span>Users: ${safe(group.role)}</span><b>${group.total}</b></div>`;
  }
  html += '</div>';

  // 2. Review / Edit / Remove listings
  html += '<h2>Manage listings</h2><div class="admin-listings">';
  if (listings.length === 0) {
    html += '<p class="muted">No listings yet.</p>';
  }
  for (const l of listings) {
    html += `<div class="card admin-listing-card" data-id="${l.id}">
      <div class="admin-listing-head">
        <div>
          <h3>${safe(l.produce)} ${l.variety ? `· ${safe(l.variety)}` : ''}</h3>
          <p class="muted">GHS ${safe(l.price)} · ${safe(l.quantity)} · ${safe(l.market)} · Seller: ${safe(l.seller)}</p>
        </div>
        <span class="badge">${safe(l.status)}</span>
      </div>
      <details><summary>Edit listing</summary>
        ${makeForm(listingFields(l), 'Save changes', 'admin-edit-listing')}
      </details>
      <button type="button" class="remove-listing-btn">Remove listing</button>
    </div>`;
  }
  html += '</div>';

  // 3. Add / Update guides
  html += '<h2>Manage learning guides</h2>';
  html += `<details class="admin-add-guide" open><summary>＋ Add a new guide</summary>
             ${makeForm(guideFields(), 'Add guide', 'admin-add-guide-form')}
           </details>`;

  html += '<div class="admin-guides">';
  for (const g of guides) {
    html += `<div class="card admin-guide-card" data-id="${g.id}">
      <div class="admin-listing-head">
        <div>
          <h3>${safe(g.title)}</h3>
          <p class="muted">${safe(g.topic)} · ${safe(g.crop)} · ${safe(g.read_time)} min read</p>
        </div>
      </div>
      <details><summary>Edit guide</summary>
        ${makeForm(guideFields(g), 'Save guide', 'admin-edit-guide')}
      </details>
    </div>`;
  }
  html += '</div>';

  $('#view').innerHTML = html;

  // Wire up listing edit forms
  document.querySelectorAll('.admin-listing-card').forEach((card) => {
    const id = card.dataset.id;
    const editForm = card.querySelector('.admin-edit-listing');
    const removeBtn = card.querySelector('.remove-listing-btn');

    if (editForm) {
      onSubmit(editForm, async (data) => {
        await callApi('/listings/' + id, 'PUT', data);
        await showAdmin();
        showMessage('Listing updated');
      });
    }

    if (removeBtn) {
      removeBtn.addEventListener('click', async () => {
        if (confirm('Remove this listing?')) {
          await callApi('/listings/' + id, 'DELETE');
          await showAdmin();
          showMessage('Listing removed');
        }
      });
    }
  });

  // Wire up guide forms
  if ($('.admin-add-guide-form')) {
    onSubmit($('.admin-add-guide-form'), async (data) => {
      await callApi('/guides', 'POST', data);
      await showAdmin();
      showMessage('Guide added');
    });
  }

  document.querySelectorAll('.admin-guide-card').forEach((card) => {
    const id = card.dataset.id;
    const editForm = card.querySelector('.admin-edit-guide');
    if (editForm) {
      onSubmit(editForm, async (data) => {
        await callApi('/guides/' + id, 'PUT', data);
        await showAdmin();
        showMessage('Guide updated');
      });
    }
  });
}


/* ---------- 8B. PRICE BOARD PAGE (POWERED BY USER LISTINGS) ---------- */

let priceBoardRows = [];
let priceBoardBound = false;

function getProduceCategory(name = '') {
  const t = name.toLowerCase();
  if (/(tomato|pepper|onion|okra|garden egg|eggplant|cabbage|carrot|lettuce)/.test(t)) {
    return 'Vegetables';
  }
  if (/(maize|corn|rice|beans|millet|sorghum|groundnut|peanut|soya)/.test(t)) {
    return 'Grains';
  }
  if (/(cassava|yam|cocoyam|potato|taro)/.test(t)) {
    return 'Roots & tubers';
  }
  if (/(plantain|banana|mango|pineapple|orange|pawpaw|papaya|avocado)/.test(t)) {
    return 'Fruit';
  }
  return 'Produce';
}

function getListingRegion(listing) {
  const market = (listing.market || '').trim();
  const sellerLoc = (listing.seller_location || '').trim();

  if (market.includes(',')) {
    const part = market.split(',').pop().trim();
    if (part) return part;
  }
  if (sellerLoc.includes(',')) {
    const part = sellerLoc.split(',').pop().trim();
    if (part) return part;
  }

  const text = `${market} ${sellerLoc}`.toLowerCase();
  if (text.includes('techiman') || text.includes('sunyani')) return 'Bono East';
  if (text.includes('ejura') || text.includes('kumasi') || text.includes('kejetia') || text.includes('ashanti')) return 'Ashanti';
  if (text.includes('accra') || text.includes('makola') || text.includes('legon') || text.includes('tema')) return 'Greater Accra';
  if (text.includes('ho') || text.includes('volta')) return 'Volta';
  if (text.includes('tamale') || text.includes('dungu') || text.includes('northern')) return 'Northern';
  if (text.includes('cape coast') || text.includes('central')) return 'Central';
  if (text.includes('takoradi') || text.includes('western')) return 'Western';
  if (text.includes('koforidua') || text.includes('eastern')) return 'Eastern';
  if (text.includes('bolgatanga') || text.includes('upper east')) return 'Upper East';
  if (text.includes('wa') || text.includes('upper west')) return 'Upper West';

  return sellerLoc || market || 'Ghana';
}

function getListingUnit(quantity = '', available = '') {
  const text = `${quantity} ${available}`.toLowerCase();
  if (text.includes('crate')) return 'Per crate';
  if (text.includes('bag') || text.includes('sack')) return 'Per bag';
  if (text.includes('bunch')) return 'Per bunch';
  if (text.includes('basket')) return 'Per basket';
  if (text.includes('box')) return 'Per box';
  if (text.includes('tonne') || text.includes('ton')) return 'Per tonne';
  if (text.includes('kg')) return 'Per kg';
  if (text.includes('piece') || text.includes('pieces')) return 'Per piece';
  return 'Per unit';
}

function formatChange(value) {
  if (value > 0) return { cls: 'up', text: `↑ +${value.toFixed(1)}%` };
  if (value < 0) return { cls: 'down', text: `↓ ${value.toFixed(1)}%` };
  return { cls: 'flat', text: '-0.0%' };
}

function mapListingToPriceRow(l) {
  return {
    id: l.id,
    produce: l.produce || 'Produce',
    variety: l.variety || '',
    category: getProduceCategory(l.produce),
    image: getProduceImage(l),
    market: l.market || 'Local market',
    region: getListingRegion(l),
    unit: getListingUnit(l.quantity, l.available),
    price: Number(l.price) || 0,
    status: l.status || 'Fresh Harvest',
    seller: l.seller || '',
    change: 0,
  };
}

function populatePriceBoardFilters(rows) {
  const regionEl = $('#pb-region');
  const cropEl = $('#pb-crop');
  if (!regionEl || !cropEl) return;

  const currentRegion = regionEl.value;
  const currentCrop = cropEl.value;

  const regions = [...new Set(rows.map((r) => r.region).filter(Boolean))].sort();
  const crops = [...new Set(rows.map((r) => r.produce).filter(Boolean))].sort();

  regionEl.innerHTML =
    `<option value="">All regions</option>` +
    regions.map((r) => `<option value="${safe(r)}">${safe(r)}</option>`).join('');

  cropEl.innerHTML =
    `<option value="">All crops</option>` +
    crops.map((c) => `<option value="${safe(c)}">${safe(c)}</option>`).join('');

  if (regions.includes(currentRegion)) regionEl.value = currentRegion;
  if (crops.includes(currentCrop)) cropEl.value = currentCrop;
}

function drawPriceBoardRows() {
  const searchEl = $('#pb-search');
  const regionEl = $('#pb-region');
  const cropEl = $('#pb-crop');
  const tbody = $('#pb-tbody');
  const countEl = $('#pb-count');
  if (!tbody) return;

  const q = (searchEl?.value || '').trim().toLowerCase();
  const region = regionEl?.value || '';
  const crop = cropEl?.value || '';

  const filtered = priceBoardRows.filter((row) => {
    const matchesSearch =
      !q ||
      row.produce.toLowerCase().includes(q) ||
      row.variety.toLowerCase().includes(q) ||
      row.market.toLowerCase().includes(q) ||
      row.region.toLowerCase().includes(q) ||
      row.category.toLowerCase().includes(q);

    const matchesRegion = !region || row.region === region;
    const matchesCrop = !crop || row.produce === crop;

    return matchesSearch && matchesRegion && matchesCrop;
  });

  if (priceBoardRows.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="pb-empty">No produce listings yet. Farmers can post listings on the Marketplace page.</td></tr>`;
  } else if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="6" class="pb-empty">No price entries match your filters.</td></tr>`;
  } else {
    tbody.innerHTML = filtered
      .map((row) => {
        const ch = formatChange(row.change);
        const fallback =
          row.image === 'assets/plantain.png' ? 'assets/cassava.jpg' : 'assets/hero.png';
        const label = row.variety
          ? `${safe(row.produce)} <small>(${safe(row.variety)})</small>`
          : safe(row.produce);

        return `<tr>
          <td>
            <div class="pb-produce-cell">
              <img
                class="pb-thumb"
                src="${safe(row.image)}"
                alt="${safe(row.produce)}"
                onerror="this.onerror=null;this.src='${fallback}'"
              >
              <div>
                <div class="pb-produce-name">${label}</div>
                <div class="pb-produce-cat">${safe(row.category)} · ${safe(row.status)}</div>
              </div>
            </div>
          </td>
          <td>${safe(row.market)}<br><small class="pb-produce-cat">Seller: ${safe(row.seller)}</small></td>
          <td>${safe(row.region)}</td>
          <td>${safe(row.unit)}</td>
          <td class="pb-price">${row.price.toFixed(2)}</td>
          <td><span class="pb-change ${ch.cls}">${ch.text}</span></td>
        </tr>`;
      })
      .join('');
  }

  const uniqueMarkets = new Set(filtered.map((r) => r.market)).size;
  if (countEl) {
    countEl.textContent = `Showing ${filtered.length} price ${
      filtered.length === 1 ? 'entry' : 'entries'
    } across ${uniqueMarkets} ${uniqueMarkets === 1 ? 'market' : 'markets'}`;
  }
}

async function renderPriceBoard() {
  const tbody = $('#pb-tbody');
  const searchEl = $('#pb-search');
  const regionEl = $('#pb-region');
  const cropEl = $('#pb-crop');
  const clearEl = $('#pb-clear');
  if (!tbody) return;

  try {
    const listings = await callApi('/listings');
    priceBoardRows = listings.map(mapListingToPriceRow);
  } catch (error) {
    priceBoardRows = [];
    tbody.innerHTML = `<tr><td colspan="6" class="pb-empty">Could not load listings: ${safe(
      error.message
    )}. Make sure the backend is running.</td></tr>`;
    return;
  }

  populatePriceBoardFilters(priceBoardRows);
  drawPriceBoardRows();

  if (!priceBoardBound) {
    priceBoardBound = true;
    searchEl?.addEventListener('input', drawPriceBoardRows);
    regionEl?.addEventListener('change', drawPriceBoardRows);
    cropEl?.addEventListener('change', drawPriceBoardRows);
    clearEl?.addEventListener('click', () => {
      if (searchEl) searchEl.value = '';
      if (regionEl) regionEl.value = '';
      if (cropEl) cropEl.value = '';
      drawPriceBoardRows();
    });
  }
}


/* ---------- 9. START ---------- */
showPage();
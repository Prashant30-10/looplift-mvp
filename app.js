const APP_KEY = 'looplift-mvp-v3';
const MAX_IMAGE_BYTES = 3 * 1024 * 1024;
const IMAGE_DB_NAME = 'looplift-mvp-images';
const IMAGE_STORE_NAME = 'assets';

const campaigns = [
  { id: 'clock-out', type: 'BEST MATCH', base: 82, title: 'Clock Out, Catch Up', desc: 'A golden-hour invitation for nearby teams and friend groups.', format: 'Instagram Story + Feed', audience: 'nearby office teams and friend groups', keywords: ['after-work', 'rooftop', 'friends', 'teams'], visualTags: ['rooftop', 'evening', 'group'] },
  { id: 'celebrate', type: 'REACH A NEW AUDIENCE', base: 68, title: 'Make a Wish at Juniper', desc: 'Bring the celebration crowd to Juniper with a less-tested but promising theme.', format: 'Instagram Carousel', audience: 'celebration groups', keywords: ['birthday', 'celebration', 'staff', 'sunset'], visualTags: ['celebration', 'group', 'sunset'] },
  { id: 'five-pm', type: 'START A CONVERSATION', base: 61, title: 'Your 5pm Mood?', desc: 'Use an interactive prompt to invite replies, tags, and shared plans.', format: 'Instagram Story Poll', audience: 'past guests and local coffee lovers', keywords: ['coffee', 'after-work', 'friends'], visualTags: ['coffee', 'friends', 'group'] }
];

const reviewSeed = [
  { id: 'review-rooftop', text: 'Came here after work with friends—the rooftop lights and music made it feel like a mini escape. The truffle fries were gone in five minutes.', rating: 5, status: 'approved', source: 'Synthetic demo review', tags: ['after-work', 'rooftop', 'friends', 'food'] },
  { id: 'review-birthday', text: 'Booked Juniper for my sister’s birthday. The staff surprised us with a small cake and were incredibly kind. Beautiful photos at sunset.', rating: 5, status: 'approved', source: 'Synthetic demo review', tags: ['birthday', 'celebration', 'staff', 'sunset'] },
  { id: 'review-coffee', text: 'A relaxed place around Indiranagar for catching up after work. The cold coffee and peri-peri fries made our team stop worthwhile.', rating: 5, status: 'approved', source: 'Synthetic demo review', tags: ['after-work', 'teams', 'coffee'] }
];

const demoConceptAssets = [
  { id: 'concept-rooftop', name: 'Rooftop concept', meta: 'AI-generated fictional concept · private preview only', src: 'assets/ai-rooftop-concept.png', tag: 'AI concept · demo only', status: 'concept', source: 'concept', manualTags: ['rooftop', 'evening', 'group'] },
  { id: 'concept-celebration', name: 'Celebration concept', meta: 'AI-generated fictional concept · private preview only', src: 'assets/ai-celebration-concept.png', tag: 'AI concept · demo only', status: 'concept', source: 'concept', manualTags: ['celebration', 'group', 'sunset'] },
  { id: 'concept-coffee', name: 'Coffee concept', meta: 'AI-generated fictional concept · private preview only', src: 'assets/ai-coffee-concept.png', tag: 'AI concept · demo only', status: 'concept', source: 'concept', manualTags: ['coffee', 'food close-up'] }
];

const postSeed = [
  { id: 'post-rooftop', campaignId: 'clock-out', title: 'Clock Out, Catch Up', theme: 'After-work rooftop', format: 'Instagram Story + Feed', assetId: 'concept-rooftop', status: 'published', isDemo: true, publishedAt: Date.now() - 45 * 86400000, reached: 842, clicks: 224, claims: 61 },
  { id: 'post-celebration', campaignId: 'celebrate', title: 'Make a Wish at Juniper', theme: 'Celebration moments', format: 'Instagram Carousel', assetId: 'concept-celebration', status: 'published', isDemo: true, publishedAt: Date.now() - 38 * 86400000, reached: 631, clicks: 131, claims: 29 },
  { id: 'post-coffee', campaignId: 'five-pm', title: 'Cold coffee, no hurry', theme: 'Cold coffee ritual', format: 'Instagram Feed', assetId: 'concept-coffee', status: 'published', isDemo: true, publishedAt: Date.now() - 6 * 86400000, reached: 517, clicks: 82, claims: 18 }
];

const queueSeed = [
  { id: 'queue-draft', campaignId: 'celebrate', title: 'Make a Wish at Juniper', format: 'Instagram Carousel', status: 'DRAFT', when: 'Needs an approved photo', state: 'draft' },
  { id: 'queue-published', campaignId: 'five-pm', title: 'Cold coffee, no hurry', format: 'Instagram Feed', status: 'PUBLISHED', when: 'Synthetic demo history', state: 'published' }
];

const storage = Object.fromEntries(['assets', 'reviews', 'queue', 'posts', 'captions', 'visuals', 'outcomes', 'socials', 'wording', 'settings', 'creative', 'profiles'].map(function(key) { return [key, APP_KEY + '-' + key]; }));
const CREATIVE_ENDPOINT = window.LOOPLIFT_CREATIVE_ENDPOINT || '/api/generate-campaign';

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function readJson(key, fallback) { try { const saved = localStorage.getItem(key); return saved ? JSON.parse(saved) : clone(fallback); } catch { return clone(fallback); } }
function writeJson(key, value) { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } }
function escapeHtml(value) { return String(value).replace(/[&<>'"]/g, function(char) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]; }); }
function makeId(prefix) { return prefix + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8); }
function normaliseTags(value) { return (Array.isArray(value) ? value : String(value || '').split(',')).map(function(tag) { return String(tag).trim().toLowerCase(); }).filter(Boolean); }
function legacyAssets() { try { return JSON.parse(sessionStorage.getItem('looplift-uploaded-assets') || '[]'); } catch { return []; } }
function normaliseAsset(asset, index) {
  const pending = /guest submission.*pending/i.test(asset.tag || '');
  const source = asset.source || (pending ? 'guest' : 'owner');
  return {
    id: asset.id || 'legacy-asset-' + index + '-' + String(asset.name || 'image').replace(/[^a-z0-9]+/gi, '-').toLowerCase(),
    name: String(asset.name || 'Untitled image'), meta: String(asset.meta || '').replace(/·\s*·/g, '·'), src: String(asset.src || ''),
    source: source, status: asset.status || (pending ? 'pending' : 'approved'), attribution: asset.attribution || (pending ? 'anonymous' : 'owner'),
    consent: asset.consent !== false, guestId: asset.guestId || (source === 'guest' ? 'maya-demo' : null),
    manualTags: normaliseTags(asset.manualTags || asset.autoTags || []), createdAt: asset.createdAt || Date.now()
  };
}
function normaliseReview(item, index) {
  if (Array.isArray(item)) return { id: 'legacy-review-' + index, text: String(item[0] || '').replace(/^“|”$/g, ''), rating: Number(/([1-5]) stars/.exec(item[1] || '')?.[1]) || 5, status: /Awaiting/i.test(item[1] || '') ? 'pending' : 'approved', source: /Imported/i.test(item[1] || '') ? 'Imported review' : 'Synthetic demo review', tags: [] };
  return { id: item.id || 'review-' + index, text: String(item.text || ''), rating: Number(item.rating) || 5, status: ['approved', 'pending', 'rejected'].includes(item.status) ? item.status : 'pending', source: String(item.source || 'Imported review'), tags: normaliseTags(item.tags || []) };
}
function normaliseQueue(item, index) {
  if (Array.isArray(item)) return { id: 'legacy-queue-' + index, campaignId: campaigns.find(function(campaign) { return campaign.title === item[0]; })?.id || '', title: item[0], format: item[1], status: item[2], when: item[3], state: item[4] };
  return item;
}

let uploadedAssets = readJson(storage.assets, legacyAssets()).map(normaliseAsset);
let reviews = readJson(storage.reviews, reviewSeed).map(normaliseReview);
let queue = readJson(storage.queue, queueSeed).map(normaliseQueue);
let postMetrics = readJson(storage.posts, postSeed);
let selectedCaptions = readJson(storage.captions, {});
let selectedVisuals = readJson(storage.visuals, {});
let outcomeLift = readJson(storage.outcomes, {});
let socialConnections = readJson(storage.socials, {});
let approvedWording = readJson(storage.wording, { postWork: false });
let generatedCreative = readJson(storage.creative, {});
const profileDefaults = { ownerName: 'Aarav Rao', guestName: 'Maya Eats' };
let profiles = Object.assign({}, profileDefaults, readJson(storage.profiles, profileDefaults));
let guestPreview = '';
let chosenStars = 5;
let activeQueueFilter = 'All';
let editingAssetId = null;

function normaliseDisplayName(value, fallback) { return String(value || '').replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 50) || fallback; }
function profileInitials(name) { return normaliseDisplayName(name, '?').split(' ').filter(Boolean).map(function(part) { return part[0]; }).join('').slice(0, 2).toUpperCase() || '?'; }
function profileNames() {
  profiles.ownerName = normaliseDisplayName(profiles.ownerName, profileDefaults.ownerName);
  profiles.guestName = normaliseDisplayName(profiles.guestName, profileDefaults.guestName);
  return profiles;
}
function setSidebarProfile(selector, name, role) {
  const profile = document.querySelector(selector); if (!profile) return;
  const avatar = profile.querySelector('.avatar.soft'); if (avatar) avatar.textContent = profileInitials(name);
  const details = avatar?.nextElementSibling; if (!details) return;
  const roleText = details.querySelector('small') || document.createElement('small'); roleText.textContent = role;
  const displayName = details.querySelector('.profile-name') || document.createElement('span'); displayName.className = 'profile-name'; displayName.style.display = 'block'; displayName.textContent = name;
  details.replaceChildren(displayName, roleText);
}
function makeProfileField(labelText, inputId, value, onSave) {
  const label = document.createElement('label'); label.textContent = labelText;
  const input = document.createElement('input'); input.id = inputId; input.type = 'text'; input.maxLength = 50; input.autocomplete = 'name'; input.value = value;
  input.addEventListener('change', onSave); label.append(input); return label;
}
function ensureProfileControls() {
  const ownerName = document.getElementById('ownerDisplayName'); const restaurantName = document.getElementById('restaurantName');
  if (!ownerName && restaurantName?.parentElement) restaurantName.parentElement.before(makeProfileField('Your display name', 'ownerDisplayName', profileNames().ownerName, saveSettings));
  const guestControls = document.getElementById('guestProfileSettings'); const attributionOptions = document.getElementById('attributionOptions');
  if (!guestControls && attributionOptions?.parentElement) {
    const fieldset = document.createElement('fieldset'); fieldset.id = 'guestProfileSettings'; fieldset.className = 'attribution-options';
    const legend = document.createElement('legend'); legend.textContent = 'YOUR CREATOR PROFILE';
    const saveButton = document.createElement('button'); saveButton.type = 'button'; saveButton.className = 'outline'; saveButton.textContent = 'Save display name'; saveButton.addEventListener('click', saveGuestProfile);
    const hint = document.createElement('small'); hint.textContent = 'Saved only in this browser demo. Public image credit is controlled below.';
    fieldset.append(legend, makeProfileField('Your display name', 'guestDisplayName', profileNames().guestName, saveGuestProfile), saveButton, hint);
    attributionOptions.before(fieldset);
  }
}
function renderProfileNames() {
  const names = profileNames(); ensureProfileControls();
  setSidebarProfile('.sidebar > .sidebar-bottom .profile', names.ownerName, 'Owner');
  setSidebarProfile('.guest-sidebar .profile', names.guestName, 'Guest creator');
  const ownerInput = document.getElementById('ownerDisplayName'), guestInput = document.getElementById('guestDisplayName');
  if (ownerInput) ownerInput.value = names.ownerName; if (guestInput) guestInput.value = names.guestName;
  const creatorLead = document.querySelector('#creator .page-title .lead');
  if (creatorLead) creatorLead.textContent = 'This demo profile keeps ' + names.guestName + '\u2019s submissions separate from owner controls. Production access would require signed-in accounts.';
  const dashboardLabel = document.querySelector('#guestDashboard .eyebrow');
  if (dashboardLabel) dashboardLabel.textContent = 'MY SUBMISSIONS · ' + names.guestName.toUpperCase();
}

let imageDbPromise = null;
function imageDatabase() {
  if (imageDbPromise) return imageDbPromise;
  imageDbPromise = new Promise(function(resolve, reject) {
    const request = indexedDB.open(IMAGE_DB_NAME, 1);
    request.onupgradeneeded = function() { request.result.createObjectStore(IMAGE_STORE_NAME, { keyPath: 'id' }); };
    request.onsuccess = function() { resolve(request.result); };
    request.onerror = function() { reject(request.error); };
  });
  return imageDbPromise;
}
function saveImageSource(id, src) {
  return imageDatabase().then(function(db) {
    return new Promise(function(resolve, reject) {
      const request = db.transaction(IMAGE_STORE_NAME, 'readwrite').objectStore(IMAGE_STORE_NAME).put({ id: id, src: src });
      request.onsuccess = function() { resolve(); };
      request.onerror = function() { reject(request.error); };
    });
  });
}
function removeImageSource(id) {
  return imageDatabase().then(function(db) {
    return new Promise(function(resolve, reject) {
      const request = db.transaction(IMAGE_STORE_NAME, 'readwrite').objectStore(IMAGE_STORE_NAME).delete(id);
      request.onsuccess = function() { resolve(); };
      request.onerror = function() { reject(request.error); };
    });
  }).catch(function() {});
}
function hydrateAssetSources() {
  return imageDatabase().then(function(db) {
    return new Promise(function(resolve, reject) {
      const request = db.transaction(IMAGE_STORE_NAME, 'readonly').objectStore(IMAGE_STORE_NAME).getAll();
      request.onsuccess = function() {
        const sources = new Map(request.result.map(function(item) { return [item.id, item.src]; }));
        uploadedAssets = uploadedAssets.map(function(asset) { return sources.has(asset.id) ? Object.assign({}, asset, { src: sources.get(asset.id) }) : asset; });
        autoSelectToneVisuals(ownerSettings(), false);
        render();
        resolve();
      };
      request.onerror = function() { reject(request.error); };
    });
  }).catch(function() {});
}
function persistAssets() {
  const imageWrites = uploadedAssets.filter(function(asset) { return String(asset.src).startsWith('data:'); }).map(function(asset) { return saveImageSource(asset.id, asset.src); });
  const metadata = uploadedAssets.map(function(asset) { return String(asset.src).startsWith('data:') ? Object.assign({}, asset, { src: '' }) : asset; });
  Promise.all(imageWrites).then(function() {
    if (!writeJson(storage.assets, metadata)) toast('This browser could not save the image library metadata.');
  }).catch(function() { toast('This browser could not persist the image. Try a smaller JPG or PNG.'); });
}
function persistState() {
  writeJson(storage.reviews, reviews); writeJson(storage.queue, queue); writeJson(storage.posts, postMetrics);
  writeJson(storage.captions, selectedCaptions); writeJson(storage.visuals, selectedVisuals); writeJson(storage.outcomes, outcomeLift);
  writeJson(storage.socials, socialConnections); writeJson(storage.wording, approvedWording); writeJson(storage.creative, generatedCreative);
}
function suggestedTags(asset) {
  if (asset.manualTags?.length) return normaliseTags(asset.manualTags);
  const text = String(asset.name || '') + ' ' + String(asset.meta || '');
  const tags = [];
  if (/rooftop|terrace/i.test(text)) tags.push('rooftop');
  if (/sunset|golden|evening|night/i.test(text)) tags.push('evening');
  if (/birthday|celebration|cake/i.test(text)) tags.push('celebration');
  if (/coffee|latte|brew/i.test(text)) tags.push('coffee');
  if (/food|fries|dish|meal/i.test(text)) tags.push('food close-up');
  if (/friend|group|team|people/i.test(text)) tags.push('group');
  return tags.length ? tags : ['restaurant image', 'needs tag review'];
}
function getAsset(id) { return uploadedAssets.find(function(asset) { return asset.id === id; }) || demoConceptAssets.find(function(asset) { return asset.id === id; }) || null; }
function eligibleAssets() { return uploadedAssets.filter(function(asset) { return asset.status === 'approved' && asset.consent && asset.src; }); }
function isRecent(assetId) { return postMetrics.some(function(post) { return post.status === 'published' && post.assetId === assetId && Date.now() - post.publishedAt < 30 * 86400000; }); }

function sliderValue(id, fallback) { const field = document.getElementById(id); return field ? Number(field.value) : fallback; }
function toneProfile() {
  const polish = sliderValue('tonePolish', 50), energy = sliderValue('toneEnergy', 50), social = sliderValue('toneSocial', 50);
  const p = polish > 66 ? 'refined' : polish < 34 ? 'casual' : 'balanced';
  const e = energy > 66 ? 'energetic' : energy < 34 ? 'calm' : 'warm';
  const s = social > 66 ? 'social' : social < 34 ? 'intimate' : 'welcoming';
  return { polish: polish, energy: energy, social: social, label: p + ', ' + e + ' and ' + s, visual: (polish > 60 ? 'clean, refined framing' : 'candid framing') + ' · ' + (energy > 60 ? 'brighter, bolder crop' : 'soft, restrained treatment') + ' · ' + (social > 60 ? 'group moments' : 'close, intimate detail') };
}
function ownerSettings() {
  const tone = toneProfile();
  return {
    name: document.getElementById('restaurantName')?.value.trim() || 'Juniper & Co.',
    location: document.getElementById('restaurantLocation')?.value.trim() || 'Indiranagar, Bengaluru',
    goals: { footfall: sliderValue('goalFootfall', 60), groups: sliderValue('goalGroups', 25), repeat: sliderValue('goalRepeat', 15) },
    tone: tone, voice: tone.label, cta: document.getElementById('preferredCta')?.value.trim() || 'Learn more',
    offer: document.getElementById('liveOffer')?.value.trim() || '', offerDays: document.getElementById('offerDays')?.value.trim() || '',
    offerMinimum: Number(document.getElementById('offerMinimum')?.value || 1), offerExpiry: document.getElementById('offerExpiry')?.value || '',
    prohibited: (document.getElementById('prohibitedWords')?.value || '').split(',').map(function(word) { return word.trim().toLowerCase(); }).filter(Boolean),
    window: document.getElementById('postingWindow')?.value || 'Weekdays · 5:00–7:00 PM', channel: document.getElementById('primaryChannel')?.value || 'Instagram'
  };
}
function primaryGoal(settings) { return Object.entries(settings.goals).sort(function(a, b) { return b[1] - a[1]; })[0]; }
function channelFormat(campaign, settings) { return settings.channel === 'LinkedIn' ? 'LinkedIn company post' : settings.channel === 'Facebook' ? 'Facebook Page post' : campaign.format; }
function formatOffer(settings) {
  if (!settings.offer) return '';
  const group = !/group/i.test(settings.offer) && settings.offerMinimum > 1 ? ' for groups of ' + settings.offerMinimum + '+' : '';
  return settings.offer + group + (settings.offerDays ? ' · ' + settings.offerDays : '');
}
function toneContract(tone) {
  const writing = tone.polish > 66 ? { label: 'refined', rules: ['polished and precise vocabulary', 'one concise sentence where possible', 'no emoji'] } : tone.polish < 34 ? { label: 'casual', rules: ['conversational vocabulary', 'friendly contractions are welcome', 'at most one restrained emoji'] } : { label: 'balanced', rules: ['clear, warm vocabulary', 'short readable sentences', 'no more than one restrained emoji'] };
  const energy = tone.energy > 66 ? { label: 'energetic', rules: ['use active verbs', 'create gentle momentum', 'use a direct call to action'] } : tone.energy < 34 ? { label: 'calm', rules: ['use spacious, unhurried wording', 'avoid urgency', 'use a soft invitation'] } : { label: 'warm', rules: ['use welcoming language', 'keep the pace natural', 'use an inviting call to action'] };
  const social = tone.social > 66 ? { label: 'social', rules: ['centre shared plans and groups', 'prefer group-moment imagery'] } : tone.social < 34 ? { label: 'intimate', rules: ['centre a personal pause or close detail', 'prefer close, quieter imagery'] } : { label: 'welcoming', rules: ['make room for familiar company', 'prefer approachable imagery'] };
  return { writing: writing, energy: energy, social: social, summary: writing.label + ', ' + energy.label + ' and ' + social.label };
}
function tonePhrase(tone) {
  const contract = toneContract(tone);
  const writing = { refined: 'considered', casual: 'easygoing', balanced: 'warm' }[contract.writing.label];
  const energy = { energetic: 'lively', calm: 'unhurried', warm: 'welcoming' }[contract.energy.label];
  const social = { social: 'shareable', intimate: 'personal', welcoming: 'easy' }[contract.social.label];
  return writing + ', ' + energy + ', ' + social + ' plans';
}
function goalCopy(settings) {
  const goal = primaryGoal(settings)[0];
  if (goal === 'groups') return 'Bring your people together';
  if (goal === 'repeat') return 'Make room for your next familiar stop';
  return 'Make a weekday catch-up part of the plan';
}
function channelCopy(campaign, settings) {
  const tone = tonePhrase(settings.tone), offer = formatOffer(settings);
  const offerText = offer ? ' ' + offer + '.' : '', cta = settings.cta ? ' ' + settings.cta + '.' : '';
  const lead = campaign.id === 'clock-out' && approvedWording.postWork ? 'Your post-work ritual, upgraded. ' : '';
  const templates = [
    lead + goalCopy(settings) + '. ' + tone + ' for ' + campaign.audience + ' in ' + settings.location + '.' + offerText + cta,
    settings.cta + ' — ' + goalCopy(settings).toLowerCase() + ' with ' + tone + ' for ' + campaign.audience + '.' + offerText,
    'Make room for ' + campaign.audience + ': ' + goalCopy(settings).toLowerCase() + ' at ' + settings.name + '.' + offerText + cta,
    'The next catch-up starts at ' + settings.name + '. ' + tone + ' for ' + campaign.audience + '.' + offerText + cta,
    'Bring the people you mean to see. ' + goalCopy(settings) + ' with ' + tone + ' in ' + settings.location + '.' + offerText + cta,
    'A small reason to gather: ' + goalCopy(settings).toLowerCase() + ' at ' + settings.name + '.' + offerText + cta
  ];
  const tag = settings.location.split(',')[0].replace(/[^a-z0-9]/gi, '');
  if (settings.channel === 'LinkedIn') return templates.map(function(copy) { return settings.name + ' is creating better local team moments. ' + copy; });
  if (settings.channel === 'Facebook') return templates.map(function(copy) { return 'Tag your catch-up crew: ' + copy; });
  return templates.map(function(copy) { return copy + '\n\n#' + tag + 'Eats #CafeMoments'; });
}
function evidenceCount(campaign) { return reviews.filter(function(review) { return review.status === 'approved' && campaign.keywords.some(function(keyword) { return review.tags.includes(keyword) || review.text.toLowerCase().includes(keyword); }); }).length; }
function visualFit(asset, campaign, tone) {
  if (!asset) return 0;
  const tags = suggestedTags(asset);
  let score = campaign.visualTags.filter(function(tag) { return tags.includes(tag); }).length * 5;
  if (tone.social > 66 && tags.includes('group')) score += 3;
  if (tone.energy > 66 && (tags.includes('evening') || tags.includes('celebration'))) score += 2;
  if (tone.polish > 66 && !tags.includes('needs tag review')) score += 2;
  return Math.min(score, 20);
}
function autoSelectToneVisuals(settings, persist) {
  const remaining = eligibleAssets().filter(function(asset) { return !isRecent(asset.id); });
  const next = {};
  campaigns.forEach(function(campaign) {
    const selected = remaining.slice().sort(function(a, b) { return visualFit(b, campaign, settings.tone) - visualFit(a, campaign, settings.tone); })[0];
    if (selected) { next[campaign.id] = selected.id; remaining.splice(remaining.findIndex(function(asset) { return asset.id === selected.id; }), 1); }
  });
  selectedVisuals = next;
  if (persist !== false) writeJson(storage.visuals, selectedVisuals);
}
function recommendation(campaign, settings) {
  const impact = { footfall: { 'clock-out': 12, celebrate: 2, 'five-pm': 6 }, groups: { 'clock-out': 5, celebrate: 14, 'five-pm': 3 }, repeat: { 'clock-out': 4, celebrate: 4, 'five-pm': 13 } };
  const asset = getAsset(selectedVisuals[campaign.id]), evidence = evidenceCount(campaign), visual = visualFit(asset, campaign, settings.tone);
  const boost = Math.round(Object.entries(settings.goals).reduce(function(sum, entry) { return sum + impact[entry[0]][campaign.id] * entry[1] / 100; }, 0));
  const captions = channelCopy(campaign, settings), index = selectedCaptions[campaign.id] || 0, caption = captions[index % captions.length];
  const blocked = settings.prohibited.filter(function(word) { return caption.toLowerCase().includes(word); });
  const expired = Boolean(settings.offer && settings.offerExpiry && new Date(settings.offerExpiry + 'T23:59:59') < new Date());
  const goal = primaryGoal(settings), schedulable = Boolean(asset && asset.status === 'approved' && !isRecent(asset.id));
  return { asset: asset, captions: captions, index: index, caption: caption, blocked: blocked, expired: expired, schedulable: schedulable, evidence: evidence, score: Math.max(0, campaign.base + boost + visual + evidence * 2 + (outcomeLift[campaign.id] || 0) - blocked.length * 30 - (expired ? 18 : 0)), reason: evidence + ' approved review' + (evidence === 1 ? '' : 's') + ' · +' + boost + ' from your ' + goal[1] + '% ' + goal[0] + ' goal mix · +' + visual + ' tone/image fit · +' + (outcomeLift[campaign.id] || 0) + ' outcome signal' };
}

function approvedSignals(campaign) {
  const signals = [];
  reviews.filter(function(review) { return review.status === 'approved'; }).forEach(function(review) {
    review.tags.forEach(function(tag) {
      if (campaign.keywords.includes(tag) && !signals.includes(tag)) signals.push(tag);
    });
  });
  return signals.slice(0, 8);
}
function creativeSignature(campaign, settings, rec) {
  return JSON.stringify({
    campaign: campaign.id,
    goals: settings.goals,
    tone: settings.tone,
    name: settings.name,
    location: settings.location,
    cta: settings.cta,
    offer: formatOffer(settings),
    prohibited: settings.prohibited,
    channel: settings.channel,
    window: settings.window,
    evidence: approvedSignals(campaign),
    asset: rec.asset ? { id: rec.asset.id, source: rec.asset.source, tags: suggestedTags(rec.asset) } : null
  });
}
function campaignBrief(campaign, settings, rec) {
  const primary = primaryGoal(settings);
  return {
    version: 'looplift-creative-brief-v1',
    brand: { name: settings.name, location: settings.location },
    campaign: { id: campaign.id, internal_name: campaign.title, purpose: campaign.desc, audience: campaign.audience, recommended_format: channelFormat(campaign, settings) },
    strategy: { primary_goal: primary[0], primary_goal_weight: primary[1], goal_weights: settings.goals, posting_window: settings.window, channel: settings.channel },
    tone_contract: toneContract(settings.tone),
    approved_review_signals: approvedSignals(campaign),
    eligible_asset: rec.asset ? { id: rec.asset.id, source: rec.asset.source, tags: suggestedTags(rec.asset), freshness: 'fresh' } : null,
    offer: formatOffer(settings),
    guardrails: { required_cta: settings.cta, prohibited_words: settings.prohibited, owner_approval_required: true, only_approved_signals: true },
    limitations: ['Draft only. Owner approval is required before scheduling.', 'Do not quote guest reviews or infer facts beyond this brief.', 'Do not treat AI concept visuals as eligible assets.']
  };
}
function publicContentIssues(variant, settings) {
  const publicText = [variant.caption, (variant.hashtags || []).join(' '), variant.call_to_action].join(' ').toLowerCase();
  const issues = settings.prohibited.filter(function(word) { return word && publicText.includes(word.toLowerCase()); }).map(function(word) { return 'contains prohibited word “' + word + '”'; });
  const unsupportedClaim = /\b(best|cheapest|guaranteed|#1|number\s*one|top[-\s]?rated|award[-\s]?winning|perfect)\b/i;
  if (unsupportedClaim.test(publicText)) issues.push('contains an unsupported promotional claim');
  if (String(variant.call_to_action || '').trim().toLowerCase() !== String(settings.cta || '').trim().toLowerCase()) issues.push('changes the owner-approved CTA');
  if (String(variant.caption || '').length > 280) issues.push('caption is longer than 280 characters');
  return issues;
}
function normaliseCreativeVariant(value, settings) {
  const variant = {
    internal_name: String(value?.internal_name || '').trim().slice(0, 80),
    caption: String(value?.caption || '').trim().replace(/\s+/g, ' ').slice(0, 280),
    hashtags: Array.isArray(value?.hashtags) ? value.hashtags.map(function(tag) { return String(tag).trim().replace(/\s+/g, ''); }).filter(function(tag) { return /^#[a-z0-9_]{2,40}$/i.test(tag); }).slice(0, 5) : [],
    call_to_action: String(value?.call_to_action || '').trim().slice(0, 100),
    visual_direction: String(value?.visual_direction || '').trim().slice(0, 180),
    owner_note: String(value?.owner_note || '').trim().slice(0, 180)
  };
  if (!variant.internal_name || !variant.caption || variant.hashtags.length < 3 || !variant.call_to_action || !variant.visual_direction || !variant.owner_note) throw new Error('The creative response was incomplete, so LoopLift kept the controlled template.');
  const issues = publicContentIssues(variant, settings);
  if (issues.length) throw new Error('The creative response failed safety checks: ' + issues.join('; ') + '.');
  return variant;
}
function generatedCreativeFor(campaign, settings, rec) {
  const saved = generatedCreative[campaign.id];
  if (!saved || saved.signature !== creativeSignature(campaign, settings, rec) || !Array.isArray(saved.variants) || !saved.variants.length) return null;
  const selected = Math.min(Number(saved.selected) || 0, saved.variants.length - 1);
  try { return { variant: normaliseCreativeVariant(saved.variants[selected], settings), index: selected, count: saved.variants.length, generatedAt: saved.generatedAt }; } catch { return null; }
}
function campaignContent(campaign, settings, rec) {
  const generated = generatedCreativeFor(campaign, settings, rec);
  if (!generated) return { source: 'controlled', caption: rec.caption, hashtags: [], call_to_action: settings.cta, visual_direction: settings.tone.visual, owner_note: 'Deterministic fallback template. Generate an AI draft to explore controlled creative variants.' };
  const variant = generated.variant;
  return { source: 'llm', caption: variant.caption + '\n\n' + variant.hashtags.join(' '), hashtags: variant.hashtags, call_to_action: variant.call_to_action, visual_direction: variant.visual_direction, owner_note: variant.owner_note, index: generated.index, count: generated.count };
}
let generatingCreative = {};
async function generateCreative(campaignId) {
  const settings = ownerSettings(), campaign = campaigns.find(function(item) { return item.id === campaignId; });
  if (!campaign || generatingCreative[campaignId]) return;
  const rec = recommendation(campaign, settings);
  if (rec.blocked.length || rec.expired) { toast('Resolve public-copy guardrails or the expired offer before generating a draft.'); return; }
  generatingCreative[campaignId] = true; renderCampaigns();
  try {
    const response = await fetch(CREATIVE_ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ brief: campaignBrief(campaign, settings, rec) }) });
    const text = await response.text();
    let payload = null;
    try { payload = JSON.parse(text); } catch {
      if (!response.ok) throw new Error([404, 405, 501].includes(response.status) ? 'Creative generation is not configured for this static deployment.' : 'The creative service is temporarily unavailable.');
      throw new Error('The creative service returned an unreadable response.');
    }
    if (!response.ok) throw new Error(payload?.error || 'The creative service could not generate a draft.');
    if (!Array.isArray(payload?.variants) || payload.variants.length < 1) throw new Error('The creative service did not return any usable variants.');
    const variants = payload.variants.slice(0, 3).map(function(variant) { return normaliseCreativeVariant(variant, settings); });
    generatedCreative[campaignId] = { signature: creativeSignature(campaign, settings, rec), variants: variants, selected: 0, generatedAt: Date.now() };
    writeJson(storage.creative, generatedCreative);
    toast('Three AI creative drafts passed LoopLift’s local safety checks. Owner review is still required.');
  } catch (error) {
    toast((error?.message || 'Creative generation is unavailable.') + ' The controlled template remains active.');
  } finally {
    delete generatingCreative[campaignId]; renderCampaigns();
  }
}
function chooseGeneratedVariant(campaignId) {
  const saved = generatedCreative[campaignId];
  if (!saved?.variants?.length) return;
  saved.selected = ((Number(saved.selected) || 0) + 1) % saved.variants.length;
  writeJson(storage.creative, generatedCreative); renderCampaigns(); toast('Showing AI draft ' + (saved.selected + 1) + ' of ' + saved.variants.length + '.');
}
function useControlledTemplate(campaignId) {
  delete generatedCreative[campaignId];
  writeJson(storage.creative, generatedCreative); renderCampaigns(); toast('Controlled template restored.');
}

function renderCampaigns() {
  const settings = ownerSettings(), grid = document.getElementById('campaignGrid');
  if (!grid) return;
  const ranked = campaigns.map(function(campaign) { return { campaign: campaign, rec: recommendation(campaign, settings) }; }).sort(function(a, b) { return b.rec.score - a.rec.score; });
  grid.innerHTML = ranked.map(function(item, position) {
    const campaign = item.campaign, rec = item.rec, content = campaignContent(campaign, settings, rec), hasAiDraft = content.source === 'llm', blocked = rec.blocked.length || rec.expired || !rec.schedulable;
    const message = rec.expired ? 'Blocked: the configured offer has expired. Update the expiry before approval.' : rec.blocked.length ? 'Blocked: public caption/hashtags contain prohibited word' + (rec.blocked.length > 1 ? 's' : '') + ' “' + escapeHtml(rec.blocked.join(', ')) + '”.' : 'An approved, unused restaurant or guest image is needed before this campaign can be scheduled.';
    const style = rec.asset ? "background-image:linear-gradient(0deg,#15221c99,transparent),url('" + rec.asset.src + "')" : 'background-image:linear-gradient(135deg,#283d37,#718157)';
    const label = rec.asset ? (isRecent(rec.asset.id) ? 'RECENTLY PUBLISHED · NEW PHOTO NEEDED' : (rec.asset.source === 'guest' ? 'CREATOR-APPROVED' : 'OWNER-OWNED') + ' · FRESH ASSET') : 'VISUAL NEEDED · CONCEPTS STAY PRIVATE';
    const copyLabel = hasAiDraft ? 'AI DRAFT ' + (content.index + 1) + '/' + content.count + ' · VALIDATED · OWNER REVIEW REQUIRED' : escapeHtml(settings.channel) + ' · CONTROLLED TEMPLATE ' + (rec.index + 1) + '/' + rec.captions.length + ' · ' + escapeHtml(settings.voice);
    const copyDetails = hasAiDraft ? '<span class="creative-detail">Visual direction: ' + escapeHtml(content.visual_direction) + '<br>Owner-only note: ' + escapeHtml(content.owner_note) + '</span>' : '<span>Recommended schedule: ' + escapeHtml(settings.window) + '</span>';
    const generateDisabled = (rec.blocked.length || rec.expired || generatingCreative[campaign.id]) ? 'disabled' : '';
    const creativeActions = hasAiDraft ? '<button class="text-button ai-action" onclick="chooseGeneratedVariant(\'' + campaign.id + '\')">Show next AI draft →</button><button class="text-button ai-action" onclick="useControlledTemplate(\'' + campaign.id + '\')">Use controlled template</button>' : '<button class="text-button ai-action" ' + generateDisabled + ' onclick="generateCreative(\'' + campaign.id + '\')">' + (generatingCreative[campaign.id] ? 'Generating AI drafts…' : 'Generate AI drafts ✦') + '</button>';
    return '<article class="campaign ' + (position === 0 ? 'featured' : '') + '"><div class="campaign-image" style="' + style + '"><span>' + label + '</span></div><div class="campaign-body"><div class="campaign-top"><small>' + (position === 0 ? 'TOP RECOMMENDATION · ' : '') + escapeHtml(campaign.type) + '</small><b class="score">' + rec.score + ' / 100</b></div><h2>' + escapeHtml(campaign.title) + '</h2><p>' + escapeHtml(campaign.desc) + '</p><div class="campaign-copy"><small>' + copyLabel + '</small><p>' + escapeHtml(content.caption) + '</p>' + copyDetails + '</div>' + (blocked ? '<div class="guardrail">' + message + '</div>' : '<div class="reason">✦ ' + escapeHtml(rec.reason) + '<br><span>' + escapeHtml(channelFormat(campaign, settings)) + ' · CTA: ' + escapeHtml(content.call_to_action) + '</span></div>') + '<div class="campaign-actions"><button class="primary" ' + (blocked ? 'disabled' : '') + ' onclick="approveCampaign(\'' + campaign.id + '\')">' + (blocked ? 'Needs an approved photo' : 'Approve & schedule') + '</button><button class="outline" onclick="chooseCaption(\'' + campaign.id + '\')">Try another template</button></div><div class="creative-actions">' + creativeActions + '</div><button class="visual-toggle" onclick="chooseVisual(\'' + campaign.id + '\')">Choose a different approved visual</button></div></article>';
  }).join('');
}
function renderReviewList() {
  const target = document.getElementById('reviewList');
  if (!target) return;
  target.innerHTML = reviews.map(function(review) {
    const label = review.status === 'approved' ? 'TRUSTED' : review.status === 'rejected' ? 'REJECTED' : 'PENDING';
    const actions = review.status === 'pending' ? '<div class="review-actions"><button class="asset-approve" onclick="moderateReview(\'' + review.id + '\',\'approved\')">Approve as evidence</button><button class="asset-reject" onclick="moderateReview(\'' + review.id + '\',\'rejected\')">Reject</button></div>' : '';
    return '<article class="review"><span class="review-state ' + review.status + '">' + label + '</span><div><p>“' + escapeHtml(review.text) + '”</p><small>' + escapeHtml(review.source) + ' · ' + review.rating + ' stars' + (review.tags.length ? ' · ' + escapeHtml(review.tags.join(', ')) : '') + '</small>' + actions + '</div></article>';
  }).join('') || '<p class="empty">No reviews yet.</p>';
}
function assetLabel(asset) { if (asset.status === 'pending') return 'Guest submission · pending'; if (asset.status === 'rejected') return 'Guest submission · rejected'; if (asset.status === 'approved' && asset.source === 'guest') return 'Guest submission · approved'; if (asset.status === 'approved') return 'Owner image · approved'; return asset.tag || 'AI concept · demo only'; }
function renderAssets() {
  const grid = document.getElementById('assetGrid');
  if (!grid) return;
  grid.innerHTML = uploadedAssets.concat(demoConceptAssets).map(function(asset) {
    const editable = asset.source !== 'concept', tags = suggestedTags(asset);
    const moderation = asset.status === 'pending' ? '<button class="asset-approve" onclick="moderateAsset(\'' + asset.id + '\',\'approved\')">Approve</button><button class="asset-reject" onclick="moderateAsset(\'' + asset.id + '\',\'rejected\')">Reject</button>' : '';
    const editor = editingAssetId === asset.id ? '<div class="tag-editor"><label>Tags, comma separated<input id="tag-editor-' + asset.id + '" value="' + escapeHtml(tags.join(', ')) + '"></label><button class="asset-approve" onclick="saveAssetTags(\'' + asset.id + '\')">Save tags</button></div>' : '';
    const controls = editable ? '<div class="asset-controls">' + moderation + '<button class="asset-edit" onclick="toggleAssetTagEditor(\'' + asset.id + '\')">Edit tags</button><button class="asset-delete" onclick="deleteAsset(\'' + asset.id + '\')">Delete</button></div>' : '<p class="asset-policy">Private idea preview only — not eligible for publishing.</p>';
    return '<article class="asset asset-' + asset.status + '"><div class="asset-photo" style="background-image:url(\'' + asset.src + '\')"><span>' + escapeHtml(assetLabel(asset)) + '</span></div><div class="asset-body"><b>' + escapeHtml(asset.name) + '</b><p>' + escapeHtml(asset.meta) + '</p><p class="asset-auto">Suggested tags: ' + escapeHtml(tags.join(' · ')) + '<br><span>' + (asset.manualTags?.length ? 'Owner-confirmed tags' : 'Filename/metadata heuristic — review before use') + '</span></p>' + editor + controls + '</div></article>';
  }).join('');
}
function renderGuestDashboard() {
  const target = document.getElementById('myImages');
  if (!target) return;
  const images = uploadedAssets.filter(function(asset) { return asset.source === 'guest' && asset.guestId === 'maya-demo'; });
  target.innerHTML = images.map(function(asset) {
    const label = asset.status === 'approved' ? 'FEATURED READY' : asset.status === 'rejected' ? 'NOT FEATURED' : 'UNDER REVIEW';
    const state = asset.status === 'approved' ? 'published' : asset.status === 'rejected' ? 'rejected' : 'draft';
    const detail = asset.status === 'approved' ? 'Approved for owner-selected campaigns · ' + (asset.attribution === 'anonymous' ? 'Anonymous attribution' : 'Credit: ' + asset.attribution) : asset.status === 'rejected' ? 'Not approved for marketing use' : 'Submitted today · ' + (asset.attribution === 'anonymous' ? 'Anonymous attribution' : 'Credit requested: ' + asset.attribution);
    return '<article><div class="my-photo" style="background-image:url(\'' + asset.src + '\')"></div><b>' + escapeHtml(asset.name) + '</b><span class="status ' + state + '">' + label + '</span><small>' + escapeHtml(detail) + '</small></article>';
  }).join('') || '<p class="empty">No photos submitted from this demo creator yet.</p>';
}
function renderQueue(filter) {
  activeQueueFilter = filter || activeQueueFilter;
  const target = document.getElementById('queueList');
  if (!target) return;
  const shown = activeQueueFilter === 'All' ? queue : queue.filter(function(item) { return item.status === activeQueueFilter.toUpperCase(); });
  target.innerHTML = shown.map(function(item) { const creative = item.creativeSource === 'llm' ? 'AI draft · owner approved' : 'Controlled template'; return '<div class="queue-item"><div class="queue-thumb"></div><div><b>' + escapeHtml(item.title) + '</b><small>' + escapeHtml(item.format) + ' · ' + creative + '</small>' + (item.caption ? '<small class="queue-caption">' + escapeHtml(item.caption) + '</small>' : '') + '</div><span class="status ' + escapeHtml(item.state) + '">' + escapeHtml(item.status) + '</span><small>' + escapeHtml(item.when) + '</small><button class="outline" onclick="toast(\'' + escapeHtml(item.title) + ': ' + escapeHtml(item.status.toLowerCase()) + '\')">View</button></div>'; }).join('') || '<p class="empty">No campaigns in this status yet.</p>';
  document.querySelectorAll('.queue-tabs button').forEach(function(button) { button.classList.toggle('selected', button.textContent.trim() === activeQueueFilter); });
}
function renderPerformance() {
  const target = document.getElementById('postPerformance');
  if (!target) return;
  const posts = postMetrics.filter(function(post) { return post.status === 'published'; }).sort(function(a, b) { return b.publishedAt - a.publishedAt; });
  target.innerHTML = posts.map(function(post) {
    const asset = getAsset(post.assetId) || demoConceptAssets[0], conversion = post.clicks ? Math.round(post.claims / post.clicks * 100) : 0, age = Math.max(0, Math.floor((Date.now() - post.publishedAt) / 86400000));
    return '<article class="post-row"><div class="post-thumb" style="background-image:url(\'' + asset.src + '\')"></div><div><b>' + escapeHtml(post.title) + '</b><small>' + (post.isDemo ? 'Synthetic demo history · ' : '') + escapeHtml(post.theme) + ' · ' + escapeHtml(post.format) + ' · ' + age + ' days ago</small></div><div><strong>' + post.reached + '</strong><small>reached</small></div><div><strong>' + post.clicks + '</strong><small>clicks</small></div><div><strong>' + post.claims + '</strong><small>claims</small></div><div><strong>' + conversion + '%</strong><small>click → claim</small></div></article>';
  }).join('') || '<p class="empty">Published campaign results will appear here.</p>';
  const totals = posts.reduce(function(sum, post) { return { reached: sum.reached + post.reached, clicks: sum.clicks + post.clicks, claims: sum.claims + post.claims }; }, { reached: 0, clicks: 0, claims: 0 });
  [['visits', totals.reached], ['claims', totals.claims], ['performanceReached', totals.reached], ['performanceClicked', totals.clicks], ['performanceOfferViews', Math.max(totals.clicks, totals.claims)], ['funnelClaims', totals.claims]].forEach(function(pair) { const field = document.getElementById(pair[0]); if (field) field.textContent = Number(pair[1]).toLocaleString(); });
}
function renderInsights() {
  const approved = reviews.filter(function(review) { return review.status === 'approved'; }), pending = reviews.filter(function(review) { return review.status === 'pending'; });
  const afterWork = approved.filter(function(review) { return review.tags.some(function(tag) { return ['after-work', 'rooftop', 'friends', 'teams'].includes(tag); }); }).length;
  [['overviewReviewCount', afterWork], ['intelligenceSignalCount', afterWork], ['trustedReviewCount', approved.length], ['pendingReviewCount', pending.length], ['campaignEvidenceCount', approved.length]].forEach(function(pair) { const field = document.getElementById(pair[0]); if (field) field.textContent = pair[1]; });
  const approve = document.getElementById('approveWordingButton'), state = document.getElementById('approvedWordingState');
  if (approve) { approve.textContent = approvedWording.postWork ? 'Approved ✓' : 'Approve wording'; approve.classList.toggle('primary', approvedWording.postWork); approve.classList.toggle('outline', !approvedWording.postWork); }
  if (state) state.textContent = approvedWording.postWork ? 'OWNER APPROVED · now available in the Clock Out template' : 'NEEDS OWNER APPROVAL';
}
function renderSocials() {
  document.querySelectorAll('.social-connection').forEach(function(row) {
    const network = row.dataset.network, connected = Boolean(socialConnections[network]), button = row.querySelector('button'), detail = row.querySelector('small');
    if (!button || !detail) return;
    button.textContent = connected ? 'Connected ✓' : 'Connect'; button.classList.toggle('primary', connected); button.classList.toggle('outline', !connected);
    detail.textContent = connected ? 'Demo account connected · Owner approval required' : (network === 'LinkedIn' ? 'Company page' : network === 'Facebook' ? 'Page' : 'Business account') + ' · Not connected';
  });
}
function render() { renderCampaigns(); renderReviewList(); renderAssets(); renderGuestDashboard(); renderQueue(); renderPerformance(); renderInsights(); renderSocials(); }

function showView(id) {
  document.querySelectorAll('.view').forEach(function(view) { view.classList.remove('active'); });
  document.querySelectorAll('.nav').forEach(function(nav) { nav.classList.remove('active'); });
  document.getElementById(id)?.classList.add('active'); document.querySelector('[data-view="' + id + '"]')?.classList.add('active');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}
function applyGoalPriorities() {
  const map = { footfall: 'rankFootfall', groups: 'rankGroups', repeat: 'rankRepeat' }, weights = { 1: 60, 2: 25, 3: 15 };
  Object.entries(map).forEach(function(entry) { const rank = document.getElementById(entry[1]), target = document.getElementById('goal' + entry[0][0].toUpperCase() + entry[0].slice(1)); if (rank && target) { rank.dataset.previous = rank.value; target.value = weights[rank.value]; } });
  const primary = Object.entries(map).find(function(entry) { return document.getElementById(entry[1])?.value === '1'; })?.[0] || 'footfall', summary = document.getElementById('goalPrioritySummary');
  if (summary) summary.textContent = 'Your main recommendation goal is ' + (primary === 'footfall' ? 'weekday footfall' : primary === 'groups' ? 'group bookings' : 'repeat visits') + '.';
}
function setGoalRank(goal, rank) {
  const field = document.getElementById('rank' + goal[0].toUpperCase() + goal.slice(1));
  if (!field) return;
  const old = field.dataset.previous || field.value, other = Array.from(document.querySelectorAll('.goal-priority select')).find(function(select) { return select !== field && select.value === rank; });
  if (other) other.value = old;
  field.value = rank; document.querySelectorAll('.goal-priority select').forEach(function(select) { select.dataset.previous = select.value; }); applyGoalPriorities();
}
function setToneValue(id, value, button) { const field = document.getElementById(id); if (!field) return; field.value = value; button.closest('.tone-choice')?.querySelectorAll('button').forEach(function(item) { item.classList.remove('selected'); }); button.classList.add('selected'); updateToneChoices(); }
function updateToneChoices() {
  const tone = toneProfile();
  document.querySelectorAll('.tone-choice').forEach(function(group) { const value = Number(document.getElementById(group.dataset.tone)?.value); group.querySelectorAll('button').forEach(function(button) { button.classList.toggle('selected', Number(button.getAttribute('onclick')?.match(/,([0-9]+),/)?.[1]) === value); }); });
  const hint = document.getElementById('toneChoiceHint'); if (hint) hint.textContent = 'Selected tone: ' + tone.label + '. Visual direction: ' + tone.visual + '.';
}
function chooseCaption(campaignId) { const campaign = campaigns.find(function(item) { return item.id === campaignId; }); if (!campaign) return; const count = channelCopy(campaign, ownerSettings()).length; selectedCaptions[campaignId] = ((selectedCaptions[campaignId] || 0) + 1) % count; writeJson(storage.captions, selectedCaptions); renderCampaigns(); toast('A different controlled template is ready. Safety checks were recalculated.'); }
function chooseVisual(campaignId) {
  const settings = ownerSettings(), campaign = campaigns.find(function(item) { return item.id === campaignId; }), elsewhere = new Set(Object.entries(selectedVisuals).filter(function(entry) { return entry[0] !== campaignId; }).map(function(entry) { return entry[1]; }));
  const options = eligibleAssets().filter(function(asset) { return !isRecent(asset.id) && !elsewhere.has(asset.id); });
  if (!options.length) { toast('No unused approved photo is available. Upload or approve another authentic image before reuse.'); return; }
  const ranked = options.slice().sort(function(a, b) { return visualFit(b, campaign, settings.tone) - visualFit(a, campaign, settings.tone); }), current = ranked.findIndex(function(asset) { return asset.id === selectedVisuals[campaignId]; });
  selectedVisuals[campaignId] = ranked[(current + 1 + ranked.length) % ranked.length].id; writeJson(storage.visuals, selectedVisuals); renderCampaigns(); toast('Campaign visual updated using unused approved imagery only.');
}
function approveCampaign(campaignId) {
  const settings = ownerSettings(), campaign = campaigns.find(function(item) { return item.id === campaignId; }); if (!campaign) return;
  const rec = recommendation(campaign, settings);
  if (rec.blocked.length || rec.expired || !rec.schedulable) { toast('This campaign needs an approved unused image and clear guardrails before scheduling.'); return; }
  const content = campaignContent(campaign, settings, rec);
  const existing = queue.find(function(item) { return item.campaignId === campaignId && ['DRAFT', 'SCHEDULED'].includes(item.status); });
  const item = { id: existing?.id || makeId('queue'), campaignId: campaignId, title: campaign.title, format: channelFormat(campaign, settings), caption: content.caption, creativeSource: content.source, status: 'SCHEDULED', when: settings.window, state: 'scheduled' };
  queue = existing ? queue.map(function(entry) { return entry.id === existing.id ? item : entry; }) : [item].concat(queue);
  const previous = postMetrics.find(function(post) { return post.campaignId === campaignId && post.status === 'scheduled'; });
  const post = { id: previous?.id || makeId('post'), campaignId: campaignId, title: campaign.title, theme: campaign.type.toLowerCase(), format: channelFormat(campaign, settings), assetId: rec.asset.id, caption: content.caption, creativeSource: content.source, status: 'scheduled', isDemo: false, publishedAt: null, reached: 0, clicks: 0, claims: 0 };
  postMetrics = previous ? postMetrics.map(function(entry) { return entry.id === previous.id ? post : entry; }) : [post].concat(postMetrics);
  persistState(); render(); showView('queue'); toast(campaign.title + ' is scheduled. It will not publish automatically.');
}
function filterQueue(button, status) { activeQueueFilter = status; renderQueue(status); }
function simulateEvent() {
  const scheduled = postMetrics.find(function(post) { return post.status === 'scheduled'; });
  if (!scheduled) { toast('Schedule an approved campaign first to simulate its attributed result.'); return; }
  const campaign = campaigns.find(function(item) { return item.id === scheduled.campaignId; }), result = Object.assign({}, scheduled, { status: 'published', publishedAt: Date.now(), reached: scheduled.reached + 86, clicks: scheduled.clicks + 18, claims: scheduled.claims + 5 });
  postMetrics = postMetrics.map(function(post) { return post.id === scheduled.id ? result : post; });
  queue = queue.map(function(item) { return item.campaignId === scheduled.campaignId && item.status === 'SCHEDULED' ? Object.assign({}, item, { status: 'PUBLISHED', state: 'published', when: 'Tracked demo result · 5 claims' }) : item; });
  outcomeLift[scheduled.campaignId] = Math.min(12, (outcomeLift[scheduled.campaignId] || 0) + 2); persistState(); render();
  document.getElementById('learningTitle').textContent = 'The loop is learning from a post.';
  document.getElementById('learningCopy').textContent = 'A qualified event was attributed to “' + (campaign?.title || scheduled.title) + '”. Its exact image is excluded from selection for the next 30 days.';
  toast('Tracked result added to this post. Performance and freshness were updated.');
}
function moderateAsset(assetId, status) {
  uploadedAssets = uploadedAssets.map(function(asset) { return asset.id === assetId ? Object.assign({}, asset, { status: status, meta: asset.meta.replace(/\s*·?\s*awaiting owner moderation/i, '').trim() + ' · owner ' + (status === 'approved' ? 'approved' : 'declined') }) : asset; });
  persistAssets(); autoSelectToneVisuals(ownerSettings()); render(); toast(status === 'approved' ? 'Guest photo approved and now eligible for campaign selection.' : 'Guest photo declined. It remains visible only in the guest demo dashboard.');
}
function toggleAssetTagEditor(assetId) { editingAssetId = editingAssetId === assetId ? null : assetId; renderAssets(); }
function saveAssetTags(assetId) {
  const input = document.getElementById('tag-editor-' + assetId); if (!input) return;
  uploadedAssets = uploadedAssets.map(function(asset) { return asset.id === assetId ? Object.assign({}, asset, { manualTags: normaliseTags(input.value) }) : asset; });
  editingAssetId = null; persistAssets(); autoSelectToneVisuals(ownerSettings()); render(); toast('Owner-confirmed tags saved. Visual matching was refreshed.');
}
function deleteAsset(assetId) {
  const asset = uploadedAssets.find(function(item) { return item.id === assetId; });
  if (!asset || !window.confirm('Delete “' + asset.name + '” from this browser’s asset library? This cannot be undone.')) return;
  uploadedAssets = uploadedAssets.filter(function(item) { return item.id !== assetId; });
  Object.entries(selectedVisuals).forEach(function(entry) { if (entry[1] === assetId) delete selectedVisuals[entry[0]]; });
  removeImageSource(assetId); persistAssets(); persistState(); autoSelectToneVisuals(ownerSettings()); render(); toast('Asset removed from the local library.');
}
function moderateReview(reviewId, status) { reviews = reviews.map(function(review) { return review.id === reviewId ? Object.assign({}, review, { status: status }) : review; }); writeJson(storage.reviews, reviews); render(); toast(status === 'approved' ? 'Review approved as campaign evidence.' : 'Review rejected and excluded from campaign evidence.'); }
function validateImage(file) {
  if (!file || !['image/jpeg', 'image/png'].includes(file.type)) { toast('Choose a JPG or PNG image.'); return false; }
  if (file.size > MAX_IMAGE_BYTES) { toast('Use an image under 3MB so this browser demo can persist it across owner and guest tabs.'); return false; }
  return true;
}
function addOwnerImages(input) {
  const files = Array.from(input.files).filter(validateImage); if (!files.length) return;
  let done = 0;
  files.forEach(function(file) {
    const reader = new FileReader();
    reader.onload = function(event) {
      uploadedAssets.unshift(normaliseAsset({ id: makeId('owner'), name: file.name.replace(/\.[^/.]+$/, ''), meta: 'Owner upload · approved for campaign selection', src: event.target.result, source: 'owner', status: 'approved', consent: true, createdAt: Date.now() }, uploadedAssets.length));
      done += 1;
      if (done === files.length) { persistAssets(); autoSelectToneVisuals(ownerSettings()); render(); toast(files.length + ' owner image' + (files.length > 1 ? 's' : '') + ' added and made eligible.'); }
    };
    reader.readAsDataURL(file);
  });
  input.value = '';
}
function previewGuestImage(input) {
  const file = input.files[0]; if (!validateImage(file)) return;
  const reader = new FileReader();
  reader.onload = function(event) {
    guestPreview = event.target.result;
    const box = document.querySelector('.upload-box'); let preview = document.getElementById('guestImagePreview');
    if (!preview) { preview = document.createElement('img'); preview.id = 'guestImagePreview'; preview.className = 'guest-image-preview'; preview.alt = 'Selected guest upload preview'; box.prepend(preview); }
    preview.src = guestPreview; box.classList.add('has-preview'); document.getElementById('guestUploadIcon').textContent = '✓';
    document.getElementById('guestUploadTitle').textContent = 'Photo selected'; document.getElementById('guestUploadHint').textContent = file.name + ' · ready for attribution and permission'; document.getElementById('guestChooseButton').textContent = 'Change photo';
  };
  reader.readAsDataURL(file);
}
function updateAttribution() { const credit = document.querySelector('input[name="attribution"][value="credit"]')?.checked, handle = document.getElementById('creditHandle'); if (handle) { handle.disabled = !credit; handle.style.opacity = credit ? '1' : '.45'; } }
function saveGuestProfile() {
  profiles.guestName = normaliseDisplayName(document.getElementById('guestDisplayName')?.value, profileDefaults.guestName);
  writeJson(storage.profiles, profiles); renderProfileNames(); toast('Guest display name saved for this browser demo.');
}
function resetGuestUpload() {
  guestPreview = ''; document.getElementById('guestImagePreview')?.remove(); document.querySelector('.upload-box')?.classList.remove('has-preview');
  document.getElementById('guestUploadIcon').textContent = '↑'; document.getElementById('guestUploadTitle').textContent = 'Choose a photo from your gallery'; document.getElementById('guestUploadHint').textContent = 'JPG or PNG, up to 3MB in this browser demo'; document.getElementById('guestChooseButton').textContent = 'Choose image';
  document.getElementById('guestImageInput').value = ''; document.getElementById('consent').checked = false; document.getElementById('creditHandle').value = ''; document.querySelector('input[name="attribution"][value="credit"]').checked = true; updateAttribution();
}
function submitCreator() {
  if (!guestPreview) { toast('Choose a photo from your gallery first.'); return; }
  if (!document.getElementById('consent').checked) { toast('Please grant marketing-use permission before submitting.'); return; }
  const choice = document.querySelector('input[name="attribution"]:checked')?.value || 'anonymous', handle = document.getElementById('creditHandle')?.value.trim();
  if (choice === 'credit' && !handle) { toast('Add a handle for credit, or choose anonymous attribution.'); return; }
  const attribution = choice === 'credit' ? handle : 'anonymous';
  uploadedAssets.unshift(normaliseAsset({ id: makeId('guest'), name: 'Guest photo submission', meta: 'Guest creator · ' + (choice === 'credit' ? 'credit requested: ' + handle : 'anonymous attribution') + ' · consent verified · awaiting owner moderation', src: guestPreview, source: 'guest', status: 'pending', attribution: attribution, consent: true, guestId: 'maya-demo', createdAt: Date.now() }, uploadedAssets.length));
  persistAssets(); render(); resetGuestUpload();
  const status = document.getElementById('creatorStatus'); status.textContent = 'Submitted → under review. The owner can approve or decline it in Asset Library.';
  setTimeout(function() { if (status.textContent.startsWith('Submitted')) status.textContent = ''; }, 3000); toast('Photo submitted. It is now pending owner moderation.');
}
function pickStars(value) { chosenStars = value; document.querySelectorAll('#stars button').forEach(function(star, index) { star.classList.toggle('picked', index < value); }); }
function submitGuestReview() {
  const input = document.getElementById('guestReviewText'), value = input.value.trim();
  if (value.length < 12) { toast('Please add a little more detail to your review.'); return; }
  reviews.unshift({ id: makeId('guest-review'), text: value, rating: chosenStars, status: 'pending', source: 'Guest creator submission', tags: [] });
  writeJson(storage.reviews, reviews); render(); input.value = ''; document.getElementById('reviewStatus').textContent = 'Thank you! Your review is now in the owner’s Review Intelligence inbox for moderation.'; toast('Review submitted to the owner review dashboard.');
}
function parseCsv(text) {
  const rows = []; let row = [], field = '', quoted = false;
  for (let i = 0; i < text.length; i += 1) {
    const char = text[i], next = text[i + 1];
    if (char === '"' && quoted && next === '"') { field += '"'; i += 1; } else if (char === '"') quoted = !quoted;
    else if (char === ',' && !quoted) { row.push(field.trim()); field = ''; }
    else if ((char === '\n' || char === '\r') && !quoted) { if (char === '\r' && next === '\n') i += 1; row.push(field.trim()); if (row.some(Boolean)) rows.push(row); row = []; field = ''; } else field += char;
  }
  row.push(field.trim()); if (row.some(Boolean)) rows.push(row); return rows;
}
function importReviews(input) {
  const file = input.files[0]; if (!file) return;
  if (!/\.(csv|txt)$/i.test(file.name)) { toast('Upload a .csv or .txt file with one review per row.'); input.value = ''; return; }
  const reader = new FileReader();
  reader.onload = function(event) {
    const text = String(event.target.result || ''); let entries;
    if (/\.csv$/i.test(file.name)) { const rows = parseCsv(text), header = rows[0]?.map(function(value) { return value.toLowerCase(); }) || [], column = header.findIndex(function(value) { return /review|text|comment|content/.test(value); }); entries = column >= 0 ? rows.slice(1).map(function(row) { return row[column]; }) : rows.map(function(row) { return row[0]; }); } else entries = text.split(/\r?\n/);
    const existing = new Set(reviews.map(function(review) { return review.text.trim().toLowerCase(); }));
    const imported = entries.map(function(value) { return String(value || '').trim(); }).filter(function(value) { return value.length >= 12 && !existing.has(value.toLowerCase()); }).slice(0, 30).map(function(value) { return { id: makeId('import-review'), text: value, rating: 5, status: 'pending', source: 'Imported from ' + file.name, tags: [] }; });
    if (!imported.length) { toast('No new review text was found in that file.'); return; }
    reviews.unshift.apply(reviews, imported); writeJson(storage.reviews, reviews); render(); toast(imported.length + ' review' + (imported.length > 1 ? 's' : '') + ' imported for owner moderation.');
  };
  reader.readAsText(file); input.value = '';
}
function approveWording() { approvedWording.postWork = true; writeJson(storage.wording, approvedWording); render(); toast('Owner-approved wording is now available in the Clock Out template.'); }
function connectSocial(button, network) { socialConnections[network] = true; writeJson(storage.socials, socialConnections); renderSocials(); toast(network + ' connection simulated. Publishing still requires owner approval.'); }
function saveSettings() {
  profiles.ownerName = normaliseDisplayName(document.getElementById('ownerDisplayName')?.value, profileDefaults.ownerName);
  writeJson(storage.profiles, profiles);
  const values = Object.fromEntries(Array.from(document.querySelectorAll('.settings-card input,.settings-card select,.settings-card textarea')).filter(function(field) { return field.id; }).map(function(field) { return [field.id, field.value]; }));
  writeJson(storage.settings, values); const settings = ownerSettings(), name = document.querySelector('.restaurant-switch b'), location = document.querySelector('.restaurant-switch small');
  if (name) name.textContent = settings.name; if (location) location.textContent = settings.location;
  renderProfileNames(); autoSelectToneVisuals(settings); render(); const goal = primaryGoal(settings);
  document.getElementById('learningTitle').textContent = 'Optimising for ' + goal[1] + '% ' + goal[0] + '.';
  document.getElementById('learningCopy').textContent = 'Scores now combine approved review evidence, your three-goal mix, ' + settings.channel + ' copy style, owner-confirmed tags, ' + settings.window + ' schedule, offer validity and public-content guardrails.';
  toast('Saved. Campaign scores, templates, visual eligibility and safety checks were refreshed.');
}
function setGuestNav(active) { const index = { upload: 0, dashboard: 1, review: 2 }[active] ?? 0; Array.from(document.querySelectorAll('.guest-nav')).forEach(function(link) { link.classList.remove('active'); }); document.querySelectorAll('.guest-nav')[index]?.classList.add('active'); }
function guestMode() { document.body.classList.add('guest-active'); document.querySelector('.guest-mode').classList.add('selected'); document.querySelector('.owner-mode').classList.remove('selected'); showView('creator'); setGuestNav('upload'); toast('Guest creator portal active. Owner analytics and controls are hidden in this demo view.'); }
function ownerMode() { document.body.classList.remove('guest-active'); document.querySelector('.owner-mode').classList.add('selected'); document.querySelector('.guest-mode').classList.remove('selected'); const pending = uploadedAssets.some(function(asset) { return asset.source === 'guest' && asset.status === 'pending'; }); showView(pending ? 'assets' : 'overview'); toast(pending ? 'Guest submission awaiting moderation in Asset Library.' : 'Owner workspace active.'); }
function openGuestPortal(section) { guestMode(); const target = section === 'dashboard' ? document.getElementById('guestDashboard') : section === 'review' ? document.querySelector('.guest-review') : document.querySelector('.creator-layout'); if (section === 'dashboard') document.getElementById('guestDashboard').classList.remove('hidden'); setGuestNav(section); target?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
function showGuestDashboard() { document.getElementById('guestDashboard').classList.remove('hidden'); document.getElementById('guestDashboard').scrollIntoView({ behavior: 'smooth' }); setGuestNav('dashboard'); }
function toast(message) { const target = document.getElementById('toast'); if (!target) return; target.textContent = message; target.classList.add('show'); clearTimeout(toast.timeout); toast.timeout = setTimeout(function() { target.classList.remove('show'); }, 3600); }
function restoreSettings() {
  Object.entries(readJson(storage.settings, {})).forEach(function(entry) { const field = document.getElementById(entry[0]); if (field) field.value = entry[1]; });
  applyGoalPriorities(); updateToneChoices(); const settings = ownerSettings(), name = document.querySelector('.restaurant-switch b'), location = document.querySelector('.restaurant-switch small');
  if (name) name.textContent = settings.name; if (location) location.textContent = settings.location;
  renderProfileNames();
}
function syncSharedState() {
  uploadedAssets = readJson(storage.assets, []).map(normaliseAsset); reviews = readJson(storage.reviews, reviewSeed).map(normaliseReview); queue = readJson(storage.queue, queueSeed).map(normaliseQueue); postMetrics = readJson(storage.posts, postSeed);
  selectedCaptions = readJson(storage.captions, {}); selectedVisuals = readJson(storage.visuals, {}); outcomeLift = readJson(storage.outcomes, {}); socialConnections = readJson(storage.socials, {}); approvedWording = readJson(storage.wording, { postWork: false }); generatedCreative = readJson(storage.creative, {}); profiles = Object.assign({}, profileDefaults, readJson(storage.profiles, profileDefaults));
  restoreSettings(); render(); hydrateAssetSources();
}

document.querySelectorAll('[data-view]').forEach(function(link) { link.addEventListener('click', function(event) { event.preventDefault(); showView(link.dataset.view); }); });
window.addEventListener('storage', function(event) { if (Object.values(storage).includes(event.key)) syncSharedState(); });
ensureProfileControls();
restoreSettings();
autoSelectToneVisuals(ownerSettings());
pickStars(5);
updateAttribution();
render();
hydrateAssetSources();

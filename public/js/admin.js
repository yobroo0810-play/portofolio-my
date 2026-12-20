let token = localStorage.getItem('admin_token');
const $ = id => document.getElementById(id);

async function api(path, opts={}){
  const headers = { ...(opts.headers||{}) };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (opts.body) headers['Content-Type'] = 'application/json';
  const res = await fetch(path, { ...opts, headers });
  if (res.status === 401){ logout(); throw new Error('Unauthorized'); }
  if (!res.ok){ const err = await res.json().catch(()=>({error:'Error'})); throw new Error(err.error||'Error'); }
  return res.json();
}

$('loginForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  try{
    const res = await fetch('/api/login', {
      method:'POST', headers:{'Content-Type':'application/json'},
      body: JSON.stringify({ username: $('username').value, password: $('password').value })
    });
    if(!res.ok) throw new Error();
    const data = await res.json();
    token = data.token; localStorage.setItem('admin_token', token);
    showDashboard();
  }catch{ $('loginError').textContent = '❌ Username atau password salah'; }
});

function logout(){ token = null; localStorage.removeItem('admin_token'); location.reload(); }
$('logoutBtn')?.addEventListener('click', logout);

function showDashboard(){
  $('loginScreen').classList.add('hidden');
  $('dashboard').classList.remove('hidden');
  loadAll();
}

if (token) showDashboard();

document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t=>t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c=>c.classList.remove('active'));
    tab.classList.add('active');
    $('tab-' + tab.dataset.tab).classList.add('active');
  });
});

async function loadStats(){
  const s = await api('/api/admin/stats');
  $('statProjects').textContent = s.projects;
  $('statSkills').textContent = s.skills;
  $('statMessages').textContent = s.messages;
  $('statUnread').textContent = s.unread;
  const b = $('unreadBadge');
  b.textContent = s.unread; b.style.display = s.unread ? 'inline-block' : 'none';
}

async function loadProfileForm(){
  const p = await api('/api/profile');
  const form = $('profileForm');
  Object.keys(p).forEach(k => { if(form.elements[k]) form.elements[k].value = p[k] || ''; });
}

$('profileForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  try{
    await api('/api/admin/profile', { method:'PUT', body: JSON.stringify(data) });
    $('profileStatus').textContent = '✅ Profile tersimpan';
    $('profileStatus').className = 'form-status success';
  }catch(err){
    $('profileStatus').textContent = '❌ ' + err.message;
    $('profileStatus').className = 'form-status error';
  }
});

async function loadProjects(){
  const items = await api('/api/projects');
  $('projectsList').innerHTML = items.length ? items.map(p => `
    <div class="item-card">
      <div>
        <h4>${p.title}</h4>
        <p>${p.description || '-'}</p>
        <div class="msg-meta">${p.tech_stack || ''}</div>
      </div>
      <div class="item-actions">
        <button class="icon-btn" onclick='editProject(${JSON.stringify(p).replace(/'/g,"&#39;")})'>✏️</button>
        <button class="icon-btn danger" onclick="deleteProject(${p.id})">🗑️</button>
      </div>
    </div>`).join('') : '<p style="color:var(--muted)">Belum ada project.</p>';
}

window.editProject = p => {
  const form = $('projectForm');
  $('projectFormWrap').classList.remove('hidden');
  Object.keys(p).forEach(k => { if(form.elements[k]) form.elements[k].value = p[k] || ''; });
};

window.deleteProject = async id => {
  if(!confirm('Hapus project ini?')) return;
  await api(`/api/admin/projects/${id}`, { method:'DELETE' });
  loadProjects(); loadStats();
};

$('addProjectBtn')?.addEventListener('click', () => {
  $('projectForm').reset();
  $('projectForm').elements.id.value = '';
  $('projectFormWrap').classList.remove('hidden');
});
$('cancelProject')?.addEventListener('click', () => $('projectFormWrap').classList.add('hidden'));

$('projectForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  const id = data.id; delete data.id;
  try{
    if(id) await api(`/api/admin/projects/${id}`, { method:'PUT', body: JSON.stringify(data) });
    else await api('/api/admin/projects', { method:'POST', body: JSON.stringify(data) });
    $('projectFormWrap').classList.add('hidden');
    loadProjects(); loadStats();
  }catch(err){ alert(err.message); }
});

async function loadSkills(){
  const items = await api('/api/skills');
  $('skillsList').innerHTML = items.length ? items.map(s => `
    <div class="item-card">
      <div>
        <h4>${s.name}</h4>
        <p>${s.category} — Level ${s.level}%</p>
      </div>
      <div class="item-actions">
        <button class="icon-btn danger" onclick="deleteSkill(${s.id})">🗑️</button>
      </div>
    </div>`).join('') : '<p style="color:var(--muted)">Belum ada skill.</p>';
}

window.deleteSkill = async id => {
  if(!confirm('Hapus skill ini?')) return;
  await api(`/api/admin/skills/${id}`, { method:'DELETE' });
  loadSkills(); loadStats();
};

$('skillForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(e.target));
  data.level = parseInt(data.level);
  try{
    await api('/api/admin/skills', { method:'POST', body: JSON.stringify(data) });
    e.target.reset(); e.target.elements.level.value = 80;
    loadSkills(); loadStats();
  }catch(err){ alert(err.message); }
});

async function loadMessages(){
  const items = await api('/api/admin/messages');
  $('messagesList').innerHTML = items.length ? items.map(m => `
    <div class="item-card ${m.is_read?'':'unread'}">
      <div style="flex:1">
        <div class="msg-meta"><strong>${m.name}</strong> — ${m.email} • ${new Date(m.created_at).toLocaleString('id-ID')}</div>
        <p>${m.message}</p>
      </div>
      <div class="item-actions">
        ${!m.is_read?`<button class="icon-btn" onclick="markRead(${m.id})" title="Tandai dibaca">✅</button>`:''}
        <button class="icon-btn danger" onclick="deleteMessage(${m.id})">🗑️</button>
      </div>
    </div>`).join('') : '<p style="color:var(--muted)">Belum ada pesan.</p>';
}

window.markRead = async id => {
  await api(`/api/admin/messages/${id}/read`, { method:'PUT' });
  loadMessages(); loadStats();
};
window.deleteMessage = async id => {
  if(!confirm('Hapus pesan ini?')) return;
  await api(`/api/admin/messages/${id}`, { method:'DELETE' });
  loadMessages(); loadStats();
};

function loadAll(){ loadStats(); loadProfileForm(); loadProjects(); loadSkills(); loadMessages(); }

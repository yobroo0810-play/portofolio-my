const api = async (path, opts={}) => {
  const res = await fetch(path, opts);
  if (!res.ok) throw new Error('API error');
  return res.json();
};

async function loadProfile(){
  try{
    const p = await api('/api/profile');
    const set = (id,v) => { const el = document.getElementById(id); if(el) el.textContent = v || '-'; };
    ['heroName:name','heroTagline:tagline','heroSchool:school','heroMajor:major',
     'heroGrad:graduation','aboutSchool:school','aboutMajor:major','aboutGrad:graduation',
     'aboutBio:bio','aboutPhone:phone','aboutEmail:email','contactPhone:phone',
     'contactEmail:email','contactSchool:school'].forEach(map => {
      const [id,key] = map.split(':'); set(id, p[key]);
    });
    const socials = [];
    if(p.instagram) socials.push({i:'📷',u:p.instagram,t:'Instagram'});
    if(p.github) socials.push({i:'💻',u:p.github,t:'GitHub'});
    if(p.linkedin) socials.push({i:'💼',u:p.linkedin,t:'LinkedIn'});
    const html = socials.map(s => `<a href="${s.u}" target="_blank" class="social-btn" title="${s.t}">${s.i}</a>`).join('');
    document.getElementById('heroSocials').innerHTML = html;
    document.getElementById('contactSocials').innerHTML = html;
  }catch(e){console.error(e);}
}

async function loadSkills(){
  try{
    const skills = await api('/api/skills');
    const grouped = {};
    skills.forEach(s => (grouped[s.category] = grouped[s.category] || []).push(s));
    document.getElementById('skillsContainer').innerHTML = Object.entries(grouped).map(([cat, items]) => `
      <div class="glass skill-group">
        <h3>${cat}</h3>
        ${items.map(s => `
          <div class="skill-item">
            <div class="skill-head"><span>${s.name}</span><span>${s.level}%</span></div>
            <div class="skill-bar"><div class="skill-fill" style="width:0%" data-width="${s.level}%"></div></div>
          </div>`).join('')}
      </div>`).join('');
    setTimeout(() => document.querySelectorAll('.skill-fill').forEach(b => b.style.width = b.dataset.width), 200);
  }catch(e){console.error(e);}
}

async function loadProjects(){
  try{
    const projects = await api('/api/projects');
    const grid = document.getElementById('projectsGrid');
    if(!projects.length){ grid.innerHTML = '<p style="color:var(--muted);text-align:center;grid-column:1/-1">Belum ada project.</p>'; return; }
    grid.innerHTML = projects.map(p => `
      <div class="glass project-card">
        <div class="project-cover" style="${p.image_url?`background-image:url('${p.image_url}')`:''}">
          ${!p.image_url?'<span>🚀</span>':''}
        </div>
        <div class="project-body">
          <h3>${p.title}</h3>
          <p>${p.description || ''}</p>
          ${p.tech_stack?`<div class="tech-tags">${p.tech_stack.split(',').map(t=>`<span>${t.trim()}</span>`).join('')}</div>`:''}
          ${p.link?`<a href="${p.link}" target="_blank" class="project-link">Lihat Project →</a>`:''}
        </div>
      </div>`).join('');
  }catch(e){console.error(e);}
}

document.getElementById('contactForm')?.addEventListener('submit', async e => {
  e.preventDefault();
  const status = document.getElementById('formStatus');
  const data = Object.fromEntries(new FormData(e.target));
  try{
    await api('/api/messages', { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) });
    status.textContent = '✅ Pesan berhasil terkirim! Terima kasih.';
    status.className = 'form-status success';
    e.target.reset();
  }catch(err){
    status.textContent = '❌ Gagal mengirim. Coba lagi.';
    status.className = 'form-status error';
  }
});

document.querySelectorAll('a[href^="#"]').forEach(a => a.addEventListener('click', e => {
  const t = document.querySelector(a.getAttribute('href'));
  if(t){ e.preventDefault(); t.scrollIntoView({behavior:'smooth'}); document.getElementById('navLinks').classList.remove('active'); }
}));

document.getElementById('menuToggle')?.addEventListener('click', () => document.getElementById('navLinks').classList.toggle('active'));

loadProfile(); loadSkills(); loadProjects();

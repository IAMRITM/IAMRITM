/* ---------------- device detection ---------------- */
const isTouch = window.matchMedia('(hover: none), (pointer: coarse)').matches || 'ontouchstart' in window;
const isSmall = window.innerWidth < 640;
const isMobile = isTouch || isSmall;
if(isMobile) document.body.classList.add('is-mobile');

/* ---------------- clock ---------------- */
function tick(){
  const d = new Date();
  const p = n => String(n).padStart(2,'0');
  const el = document.getElementById('clock');
  if(el) el.textContent = `${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())}`;
}
tick(); setInterval(tick, 1000);

/* ---------------- custom crosshair cursor (desktop only) ---------------- */
const crosshair = document.getElementById('crosshair');
if(crosshair && !isMobile){
  crosshair.innerHTML = '<i></i>';
  window.addEventListener('mousemove', e=>{
    crosshair.style.left = e.clientX + 'px';
    crosshair.style.top = e.clientY + 'px';
  });
  document.addEventListener('mousedown', ()=> crosshair.style.transform = 'translate(-50%,-50%) scale(.7)');
  document.addEventListener('mouseup', ()=> crosshair.style.transform = 'translate(-50%,-50%) scale(1)');
} else if(crosshair){
  crosshair.remove();
}

/* ---------------- particle network background ---------------- */
const canvas = document.getElementById('net');
const ctx = canvas.getContext('2d');
let W, H, particles = [];
const PCOUNT = isMobile ? 22 : 80;
const LINK_DIST = isMobile ? 100 : 140;
const dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 2);

function resize(){
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr,0,0,dpr,0,0);
}
window.addEventListener('resize', resize);
resize();

function initParticles(){
  particles = [];
  for(let i=0;i<PCOUNT;i++){
    particles.push({
      x: Math.random()*W,
      y: Math.random()*H,
      vx: (Math.random()-.5)*.35,
      vy: (Math.random()-.5)*.35,
      r: Math.random()*1.6+.6
    });
  }
}
initParticles();

const mouse = {x:-9999, y:-9999};
window.addEventListener('mousemove', e=>{ mouse.x = e.clientX; mouse.y = e.clientY; });
if(isMobile){
  // gentle drift target instead of a real mouse link on touch devices
  window.addEventListener('touchmove', e=>{
    const t = e.touches[0];
    if(t){ mouse.x = t.clientX; mouse.y = t.clientY; }
  }, {passive:true});
}

let lastFrame = 0;
const FRAME_INTERVAL = isMobile ? 1000/30 : 0; // cap to 30fps on phones to save battery

function drawNet(ts){
  requestAnimationFrame(drawNet);
  if(FRAME_INTERVAL && ts - lastFrame < FRAME_INTERVAL) return;
  lastFrame = ts;

  ctx.clearRect(0,0,W,H);

  for(const p of particles){
    p.x += p.vx; p.y += p.vy;
    if(p.x < 0 || p.x > W) p.vx *= -1;
    if(p.y < 0 || p.y > H) p.vy *= -1;
  }

  for(let i=0;i<particles.length;i++){
    for(let j=i+1;j<particles.length;j++){
      const a = particles[i], b = particles[j];
      const dx = a.x-b.x, dy = a.y-b.y;
      const dist = Math.sqrt(dx*dx+dy*dy);
      if(dist < LINK_DIST){
        ctx.strokeStyle = `rgba(255,94,20,${(1 - dist/LINK_DIST) * 0.14})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x,a.y);
        ctx.lineTo(b.x,b.y);
        ctx.stroke();
      }
    }
  }

  if(!isMobile){
    for(const p of particles){
      const dx = p.x-mouse.x, dy = p.y-mouse.y;
      const dist = Math.sqrt(dx*dx+dy*dy);
      if(dist < 160){
        ctx.strokeStyle = `rgba(255,140,61,${(1-dist/160)*0.35})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x,p.y);
        ctx.lineTo(mouse.x,mouse.y);
        ctx.stroke();
      }
    }
  }

  for(const p of particles){
    ctx.fillStyle = 'rgba(255,158,92,0.55)';
    ctx.beginPath();
    ctx.arc(p.x,p.y,p.r,0,Math.PI*2);
    ctx.fill();
  }
}
requestAnimationFrame(drawNet);

/* ---------------- breach gate ---------------- */
const gate = document.getElementById('gate');
const gateBtn = document.getElementById('gateBtn');
const main = document.getElementById('main');

function enterSite(){
  gate.classList.add('gone');
  main.classList.add('show');
  document.body.style.overflow = 'auto';
  setTimeout(runReveals, 200);
}

if(gateBtn){
  gateBtn.addEventListener('click', enterSite);
}

/* ---------------- reveal on scroll ---------------- */
function runReveals(){
  const targets = document.querySelectorAll('.reveal-in, .panel, .skill, .link-row');
  const io = new IntersectionObserver((entries)=>{
    entries.forEach((entry, idx)=>{
      if(entry.isIntersecting){
        const el = entry.target;
        const siblings = Array.from(el.parentElement.children).indexOf(el);
        setTimeout(()=>{
          el.classList.add('in');
          if(el.classList.contains('skill')){
            const meter = el.querySelector('.meter i');
            if(meter) setTimeout(()=>{ meter.style.width = meter.dataset.level + '%'; }, 250);
          }
        }, Math.min(siblings,6) * 90);
        io.unobserve(el);
      }
    });
  }, { threshold: 0.15 });

  targets.forEach(t => io.observe(t));
}

/* ---------------- 3D tilt on panels/skills (desktop only) ---------------- */
if(!isMobile){
  document.querySelectorAll('.tilt').forEach(el=>{
    el.addEventListener('mousemove', e=>{
      const rect = el.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const rx = ((y / rect.height) - 0.5) * -6;
      const ry = ((x / rect.width) - 0.5) * 6;
      el.style.transform = `perspective(700px) rotateX(${rx}deg) rotateY(${ry}deg) translateZ(2px)`;
    });
    el.addEventListener('mouseleave', ()=>{
      el.style.transform = 'perspective(700px) rotateX(0) rotateY(0)';
    });
  });
}

/* ---------------- link glow: cursor on desktop, tap pulse on mobile ---------------- */
document.querySelectorAll('.link-row').forEach(el=>{
  if(!isMobile){
    el.addEventListener('mousemove', e=>{
      const rect = el.getBoundingClientRect();
      const mx = ((e.clientX - rect.left) / rect.width) * 100;
      const my = ((e.clientY - rect.top) / rect.height) * 100;
      el.style.setProperty('--mx', mx + '%');
      el.style.setProperty('--my', my + '%');
    });
  } else {
    el.addEventListener('touchstart', ()=>{
      el.style.setProperty('--mx', '50%');
      el.style.setProperty('--my', '50%');
      el.classList.add('tapped');
      setTimeout(()=> el.classList.remove('tapped'), 400);
    }, {passive:true});
  }
});

/* keyboard fallback: Enter to breach */
window.addEventListener('keydown', e=>{
  if(e.key === 'Enter' && gate && !gate.classList.contains('gone')){
    enterSite();
  }
});

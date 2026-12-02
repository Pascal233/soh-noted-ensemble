'use strict';
/* =============================================
   Soh NOTED Ensemble — Admin Portal JS
   Admin ID : SNE-ADMIN-0001
   Default PIN : moxart2024
   ============================================= */

// ── Storage ──
const G  = k => { try{return JSON.parse(localStorage.getItem(k))||[];}catch{return[];} };
const GO = k => { try{return JSON.parse(localStorage.getItem(k))||{};}catch{return{};} };
const S  = (k,v) => localStorage.setItem(k,JSON.stringify(v));

const KM = 'sne_m';       // members
const KS = 'sne_s';       // sessions
const KR = 'sne_r';       // attendance records
const KT = 'sne_tickets'; // ticket orders
const KG = 'sne_msgs';    // contact messages
const KP = 'sne_admin_pin';

// ── PIN hash ──
function hp(pin){
  let h=0;
  for(let i=0;i<pin.length;i++){h=Math.imul(31,h)+pin.charCodeAt(i)|0;}
  return h.toString(16);
}

// ── Admin default credentials ──
const ADMIN_ID  = 'SNE-ADMIN-0001';
const ADMIN_DEFAULT_PIN = hp('moxart2024');

function getAdminPin(){ return localStorage.getItem(KP) || ADMIN_DEFAULT_PIN; }

// ── Seed admin member if needed ──
function seedAdmin(){
  let ms=G(KM);
  if(!ms.find(m=>m.id===ADMIN_ID)){
    ms.push({id:ADMIN_ID,name:'Frederick Owusu Boakye',voice:'Music Director',role:'Executive Director',phone:'0548580708',year:'2015',pin:ADMIN_DEFAULT_PIN,status:'active',isAdmin:true});
    S(KM,ms);
  }
}

// ── Toast ──
function toast(msg,type=''){
  const t=document.getElementById('admToast');
  if(!t) return;
  t.textContent=msg;
  t.className=`adm-toast ${type} show`;
  setTimeout(()=>t.classList.remove('show'),3800);
}

// ── Helpers ──
function fmtDate(d){
  if(!d) return '—';
  return new Date(d+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
}
function fmtDateTime(iso){
  if(!iso) return '—';
  const d=new Date(iso);
  return d.toLocaleDateString('en-GB',{day:'numeric',month:'short'})+' '+d.toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
}
function cap(s){return s?s.charAt(0).toUpperCase()+s.slice(1):'';}
function genCode(){return Math.floor(100000+Math.random()*900000).toString();}
function genMemberId(name,phone,year){
  const seed=(name+phone+year).toLowerCase().replace(/\s/g,'');
  let h=0;
  for(let i=0;i<seed.length;i++){h=((h<<5)-h)+seed.charCodeAt(i);h|=0;}
  return 'SNE-'+year+'-'+(Math.abs(h)%9000+1000);
}

// ── Attendance helpers ──
function memberStats(mId){
  const ss=G(KS),rs=G(KR);
  let p=0,e=0,a=0;
  ss.forEach(s=>{
    const r=rs.find(r=>r.sId===s.id&&r.mId===mId);
    if(!r||r.status==='absent') a++;
    else if(r.status==='present') p++;
    else e++;
  });
  const tot=ss.length;
  const pct=tot>0?Math.round(p/tot*100):0;
  return{p,e,a,tot,pct};
}
function statusPill(pct){
  if(pct>=70) return{lbl:'Active',cls:'adm-pill-green'};
  if(pct>=40) return{lbl:'At Risk',cls:'adm-pill-amber'};
  return{lbl:'Inactive',cls:'adm-pill-red'};
}
function sesTiming(s){
  const now=new Date();
  const start=new Date(s.date+'T'+s.start);
  const openAt=new Date(start.getTime()-s.openBefore*60000);
  const closeAt=new Date(start.getTime()+s.closeAfter*60000);
  if(now<openAt) return{status:'upcoming'};
  if(now>closeAt) return{status:'closed'};
  return{status:'open'};
}
function setRecord(sId,mId,status,extra={}){
  let rs=G(KR);
  const i=rs.findIndex(r=>r.sId===sId&&r.mId===mId);
  const rec={sId,mId,status,time:new Date().toISOString(),...extra};
  if(i>=0) rs[i]=rec; else rs.push(rec);
  S(KR,rs);
}

// ── Concert prices (editable) ──
const DEFAULT_PRICES = {
  concert1:{name:'Christmas Carol Concert 2026', student:30,regular:50,vip:150},
  concert2:{name:'Easter Cantata 2027',          student:35,regular:60,vip:180},
  concert3:{name:"Founders' Night Gala",         student:50,regular:100,vip:300}
};
function getPrices(){ return GO('sne_prices') || DEFAULT_PRICES; }

// ── Ticket price calculator ──
function calcAmount(concertKey,type,qty){
  const p=getPrices();
  const c=p[concertKey]||Object.values(p)[0];
  return (c[type]||c.regular)*qty;
}

// ═══════════════════════════════════════════
// LOGIN
// ═══════════════════════════════════════════
document.addEventListener('DOMContentLoaded',()=>{

document.getElementById('adminPassToggle')?.addEventListener('click',()=>{
  const f=document.getElementById('adminPass');
  f.type=f.type==='password'?'text':'password';
});

document.getElementById('adminLoginForm')?.addEventListener('submit',e=>{
  e.preventDefault();
  const id  = document.getElementById('adminUser').value.trim().toUpperCase();
  const pin = document.getElementById('adminPass').value.trim();
  const err = document.getElementById('adminLoginErr');
  err.textContent='';

  if(id!==ADMIN_ID){err.textContent='Invalid Admin ID.';return;}
  if(hp(pin)!==getAdminPin()){err.textContent='Incorrect PIN. Try again.';return;}

  sessionStorage.setItem('sne_admin_logged','1');
  document.getElementById('adminLogin').style.display='none';
  document.getElementById('adminDash').style.display='flex';
  initDash();
});

// Auto-login if session active
if(sessionStorage.getItem('sne_admin_logged')==='1'){
  document.getElementById('adminLogin').style.display='none';
  document.getElementById('adminDash').style.display='flex';
  initDash();
}

// Logout
document.getElementById('adminLogout')?.addEventListener('click',()=>{
  sessionStorage.removeItem('sne_admin_logged');
  location.reload();
});

// Mobile sidebar toggle
document.getElementById('adminMenuTog')?.addEventListener('click',()=>{
  document.getElementById('adminSidebar').classList.toggle('open');
  const overlay = document.getElementById('sidebarOverlay');
  if (overlay) overlay.style.display = document.getElementById('adminSidebar').classList.contains('open') ? 'block' : 'none';
});

}); // DOMContentLoaded

// ═══════════════════════════════════════════
// DASHBOARD INIT
// ═══════════════════════════════════════════
function initDash(){
  seedAdmin();
  setupNavigation();
  goPage('pageOverview');
}

function setupNavigation(){
  document.querySelectorAll('.adm-nav-item').forEach(btn=>{
    btn.addEventListener('click',()=>{
      goPage(btn.dataset.page);
      document.getElementById('adminSidebar').classList.remove('open');
    });
  });
}

function goPage(pageId){
  document.querySelectorAll('.adm-page').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.adm-nav-item').forEach(b=>b.classList.remove('active'));
  document.getElementById(pageId)?.classList.add('active');
  document.querySelector(`[data-page="${pageId}"]`)?.classList.add('active');
  const titles={pageOverview:'Overview',pageTickets:'Ticket Orders',pageConcerts:'Concerts',pageMembers:'Choir Members',pageAttendance:'Attendance',pageMessages:'Messages',pageSettings:'Settings',pageAnnouncements:'Announcements',pageDues:'Payments',pageFinSummary:'Financial Summary'};
  document.getElementById('pageTitle').textContent=titles[pageId]||'';
  // Close sidebar on mobile
  document.getElementById('adminSidebar').classList.remove('open');
  const overlay = document.getElementById('sidebarOverlay');
  if (overlay) overlay.style.display = 'none';
  // Load page data
  if(pageId==='pageOverview')   loadOverview();
  if(pageId==='pageTickets')    loadTickets();
  if(pageId==='pageConcerts')   loadConcerts();
  if(pageId==='pageMembers')    loadMembers();
  if(pageId==='pageAttendance') initAttendancePage();
  if(pageId==='pageMessages')   loadMessages();
  if(pageId==='pageSettings')   loadSettings();
  if(pageId==='pageAnnouncements') loadAnnouncements();
  if(pageId==='pageDues')          loadDues();
  if(pageId==='pageFinSummary')    loadFinSummary();
}
window.goPage=goPage;

// ═══════════════════════════════════════════
// OVERVIEW
// ═══════════════════════════════════════════
function loadOverview(){
  const tickets = G(KT);
  const members = G(KM).filter(m=>!m.isAdmin);
  const msgs    = G(KG).filter(m=>!m.read);

  // Ticket KPI
  document.getElementById('kpiTickets').textContent = tickets.length;
  const rev = tickets.filter(t=>t.status==='paid').reduce((s,t)=>s+(t.amount||0),0);
  document.getElementById('kpiRevenue').textContent = 'GHS '+rev.toLocaleString();

  // Member payments KPI — sum all paid records across all 4 categories
  const PAY_KEYS = ['sne_pay_dues','sne_pay_welfare','sne_pay_costume','sne_pay_trip'];
  const PAY_LABELS = {sne_pay_dues:'Monthly Dues',sne_pay_welfare:'Welfare',sne_pay_costume:'Costume',sne_pay_trip:'Trip/Transport'};
  let memberPayTotal = 0;
  PAY_KEYS.forEach(k=>{ G(k).filter(r=>r.paid).forEach(r=>{ memberPayTotal+=(r.amount||0); }); });
  const kpiMP = document.getElementById('kpiMemberPay');
  if(kpiMP) kpiMP.textContent = 'GHS '+memberPayTotal.toLocaleString();

  document.getElementById('kpiMembers').textContent = members.length;
  document.getElementById('kpiMessages').textContent = msgs.length;
  const active = members.filter(m=>memberStats(m.id).pct>=70).length;
  document.getElementById('kpiActive').textContent = active;

  // Message badge
  const badge=document.getElementById('msgBadge');
  if(msgs.length>0){badge.style.display='inline';badge.textContent=msgs.length;}
  else badge.style.display='none';

  // Recent ticket orders
  const tbody=document.getElementById('ovRecentOrders');
  const recent=tickets.slice(-5).reverse();
  if(!recent.length){tbody.innerHTML='<tr><td colspan="6" class="adm-empty">No orders yet.</td></tr>';}
  else{
    tbody.innerHTML=recent.map(t=>`<tr>
      <td style="font-family:monospace;font-size:.76rem">${t.ref}</td>
      <td><strong>${t.name}</strong></td>
      <td>${t.concert}</td>
      <td>${t.qty}</td>
      <td>GHS ${(t.amount||0).toLocaleString()}</td>
      <td><span class="adm-pill ${t.status==='paid'?'adm-pill-green':t.status==='pending'?'adm-pill-amber':'adm-pill-red'}">${cap(t.status)}</span></td>
    </tr>`).join('');
  }

  // Recent messages
  const msgDiv=document.getElementById('ovRecentMessages');
  const recentMsgs=G(KG).slice(-3).reverse();
  if(!recentMsgs.length){msgDiv.innerHTML='<p class="adm-empty" style="padding:20px">No messages yet.</p>';}
  else{
    msgDiv.innerHTML=recentMsgs.map(m=>`
      <div class="adm-msg-item ${m.read?'':'unread'}" onclick="goPage('pageMessages')" style="cursor:pointer;margin:0;border-radius:0;border-left:none;border-right:none;border-top:none">
        <div class="adm-msg-avatar">${m.name?m.name[0].toUpperCase():'?'}</div>
        <div class="adm-msg-content">
          <p class="adm-msg-name">${m.name||'—'}</p>
          <p class="adm-msg-subject">${cap(m.subject||'General')}</p>
          <p class="adm-msg-preview">${m.message||''}</p>
        </div>
        <div class="adm-msg-meta">
          <span class="adm-msg-time">${fmtDateTime(m.time)}</span>
          ${!m.read?'<span class="adm-unread-dot"></span>':''}
        </div>
      </div>`).join('');
  }

  // Recent member payments — all Finance-recorded payments, most recent first
  const recentPayTbody = document.getElementById('ovRecentPayments');
  if(recentPayTbody){
    const allPaid = [];
    Object.entries({
      dues:'Monthly Dues', welfare:'Welfare', costume:'Costume', trip:'Trip/Transport'
    }).forEach(([k,label])=>{
      G('sne_pay_'+k).filter(r=>r.paid).forEach(r=>{
        allPaid.push({...r, _label:label, _color:PAY_CATS[k]?.color||'#1e3a8a'});
      });
    });
    // Sort by paidDate descending
    allPaid.sort((a,b)=>new Date(b.paidDate||0)-new Date(a.paidDate||0));
    const latest = allPaid.slice(0,10);
    if(!latest.length){
      recentPayTbody.innerHTML='<tr><td colspan="6" class="adm-empty">No member payments recorded yet. The Finance Director records these.</td></tr>';
    } else {
      recentPayTbody.innerHTML = latest.map(r=>{
        const dateStr = r.paymentDate
          ? new Date(r.paymentDate+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
          : r.paidDate ? new Date(r.paidDate).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '—';
        const mo = ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(r.month)]||r.month;
        return `<tr>
          <td>${dateStr}</td>
          <td><strong>${r.memberName||r.memberId||'—'}</strong></td>
          <td><span class="adm-pill adm-pill-blue" style="background:${r._color}20;color:${r._color}">${r._label}</span></td>
          <td style="color:var(--t400);font-size:.82rem">${mo} ${r.year||''}</td>
          <td style="font-weight:700;color:#166534">GHS ${(r.amount||0).toLocaleString()}</td>
          <td style="font-size:.8rem;color:var(--t400)">${r.recordedBy||'Finance Director'}</td>
        </tr>`;
      }).join('');
    }
  }
}

// ═══════════════════════════════════════════
// TICKETS
// ═══════════════════════════════════════════
function loadTickets(){
  renderTickets();
  document.getElementById('ticketSearch')?.addEventListener('input',renderTickets);
  document.getElementById('ticketConcertFilter')?.addEventListener('change',renderTickets);
  document.getElementById('ticketStatusFilter')?.addEventListener('change',renderTickets);
  document.getElementById('exportTicketsBtn')?.addEventListener('click',exportTickets);

  // Manual order
  document.getElementById('toggleManualOrder')?.addEventListener('click',()=>{
    const f=document.getElementById('manualOrderForm');
    f.style.display=f.style.display==='none'?'block':'none';
  });
  document.getElementById('cancelManualOrder')?.addEventListener('click',()=>{
    document.getElementById('manualOrderForm').style.display='none';
  });
  document.getElementById('saveManualOrder')?.addEventListener('click',saveManualOrder);
}

function renderTickets(){
  const srch   =(document.getElementById('ticketSearch')?.value||'').toLowerCase();
  const concert=(document.getElementById('ticketConcertFilter')?.value||'');
  const status =(document.getElementById('ticketStatusFilter')?.value||'');
  let tickets=G(KT);
  if(srch) tickets=tickets.filter(t=>t.name?.toLowerCase().includes(srch)||t.ref?.toLowerCase().includes(srch)||t.phone?.includes(srch));
  if(concert) tickets=tickets.filter(t=>t.concert===concert);
  if(status)  tickets=tickets.filter(t=>t.status===status);
  const tbody=document.getElementById('ticketsBody');
  if(!tickets.length){tbody.innerHTML='<tr><td colspan="12" class="adm-empty">No orders match your filter.</td></tr>';return;}
  tbody.innerHTML=tickets.slice().reverse().map(t=>`<tr>
    <td style="font-family:monospace;font-size:.74rem">${t.ref}</td>
    <td>${fmtDateTime(t.time)}</td>
    <td><strong>${t.name||'—'}</strong></td>
    <td>${t.email||'—'}</td>
    <td>${t.phone||'—'}</td>
    <td>${t.concert||'—'}</td>
    <td>${cap(t.type||'—')}</td>
    <td>${t.qty||1}</td>
    <td>GHS ${(t.amount||0).toLocaleString()}</td>
    <td>${cap(t.method||'—')}</td>
    <td><span class="adm-pill ${t.status==='paid'?'adm-pill-green':t.status==='pending'?'adm-pill-amber':'adm-pill-red'}">${cap(t.status)}</span></td>
    <td style="display:flex;gap:5px;flex-wrap:wrap">
      ${t.status!=='paid'?`<button class="adm-btn adm-btn-green adm-btn-sm" onclick="markTicketPaid('${t.ref}')">Mark Paid</button>`:''}
      <button class="adm-btn adm-btn-sm" style="background:var(--border-lt);color:var(--t600)" onclick="deleteTicket('${t.ref}')">Delete</button>
    </td>
  </tr>`).join('');
}

function saveManualOrder(){
  const name   =document.getElementById('moName').value.trim();
  const phone  =document.getElementById('moPhone').value.trim();
  const concert=document.getElementById('moConcert').value;
  const type   =document.getElementById('moType').value;
  const qty    =parseInt(document.getElementById('moQty').value)||1;
  const method =document.getElementById('moMethod').value;
  const notes  =document.getElementById('moNotes').value.trim();
  if(!name||!phone){toast('Please fill in name and phone.','error');return;}
  const cKey=Object.keys(DEFAULT_PRICES).find(k=>DEFAULT_PRICES[k].name===concert)||'concert1';
  const amount=calcAmount(cKey,type,qty);
  const ticket={
    ref:'SNE-'+Date.now(),name,phone,email:'',
    concert,type,qty,amount,method,
    status:'paid',notes,
    time:new Date().toISOString()
  };
  const tickets=G(KT);
  tickets.push(ticket);
  S(KT,tickets);
  document.getElementById('manualOrderForm').style.display='none';
  ['moName','moPhone','moNotes'].forEach(id=>document.getElementById(id).value='');
  renderTickets();
  loadOverview();
  toast('Order saved!','success');
}

window.markTicketPaid=function(ref){
  let ts=G(KT);
  const i=ts.findIndex(t=>t.ref===ref);
  if(i>=0){ts[i].status='paid';S(KT,ts);}
  renderTickets();
  toast('Marked as Paid.','success');
};
window.deleteTicket=function(ref){
  if(!confirm('Delete this order?')) return;
  S(KT,G(KT).filter(t=>t.ref!==ref));
  renderTickets();
  loadOverview();
  toast('Order deleted.','warn');
};

function exportTickets(){
  const ts=G(KT);
  let csv='Ref,Date,Name,Phone,Email,Concert,Type,Qty,Amount,Payment,Status\n';
  ts.forEach(t=>{
    csv+=`"${t.ref}","${fmtDateTime(t.time)}","${t.name}","${t.phone}","${t.email}","${t.concert}","${cap(t.type)}",${t.qty},${t.amount},"${cap(t.method)}","${cap(t.status)}"\n`;
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='SNE_Tickets_'+new Date().toISOString().split('T')[0]+'.csv';
  a.click();
  toast('CSV exported!','success');
}

// ═══════════════════════════════════════════
// CONCERTS
// ═══════════════════════════════════════════
function loadConcerts(){
  const prices=getPrices();
  const tickets=G(KT);
  const grid=document.getElementById('adminConcertsGrid');
  const concerts=[
    {key:'concert1',date:'Sat, 20 Dec 2026',venue:'Wesley Methodist Cathedral, Kumasi',badge:'On Sale'},
    {key:'concert2',date:'Fri, 2 Apr 2027', venue:'Kumasi City Auditorium',              badge:'Coming Soon'},
    {key:'concert3',date:'Sat, 15 May 2027',venue:'Golden Tulip Hotel, Kumasi',          badge:'Limited'},
  ];
  grid.innerHTML=concerts.map(c=>{
    const p=prices[c.key]||{};
    const sold=tickets.filter(t=>t.concert===p.name&&t.status==='paid');
    const revenue=sold.reduce((s,t)=>s+(t.amount||0),0);
    return `<div class="adm-concert-card">
      <div class="adm-cc-head">
        <h4>${p.name||c.key}</h4>
        <p>${c.date}</p>
      </div>
      <div class="adm-cc-body">
        <div class="adm-cc-row"><span>Venue</span><span>${c.venue}</span></div>
        <div class="adm-cc-row"><span>Tickets Sold</span><span>${sold.length}</span></div>
        <div class="adm-cc-row"><span>Revenue</span><span>GHS ${revenue.toLocaleString()}</span></div>
        <div class="adm-cc-row"><span>Student Price</span><span>GHS ${p.student||'—'}</span></div>
        <div class="adm-cc-row"><span>Regular Price</span><span>GHS ${p.regular||'—'}</span></div>
        <div class="adm-cc-row"><span>VIP Price</span><span>GHS ${p.vip||'—'}</span></div>
        <div class="adm-cc-row"><span>Status</span><span><span class="adm-pill adm-pill-blue">${c.badge}</span></span></div>
      </div>
    </div>`;
  }).join('');
}

// ═══════════════════════════════════════════
// CHOIR MEMBERS
// ═══════════════════════════════════════════
function loadMembers(){
  renderMembers();
  document.getElementById('memberSearch')?.addEventListener('input',renderMembers);
  document.getElementById('memberVoiceFilter')?.addEventListener('change',renderMembers);
  document.getElementById('memberStatusFilter')?.addEventListener('change',renderMembers);

  document.getElementById('addMemberBtn')?.addEventListener('click',()=>{
    const f=document.getElementById('addMemberFormWrap');
    f.style.display=f.style.display==='none'?'block':'none';
  });
  document.getElementById('cancelNewMember')?.addEventListener('click',()=>{
    document.getElementById('addMemberFormWrap').style.display='none';
  });

  // Auto-generate ID
  ['newMName','newMPhone','newMYear'].forEach(id=>{
    document.getElementById(id)?.addEventListener('blur',autoMemberId);
  });

  document.getElementById('saveNewMember')?.addEventListener('click',saveNewMember);
}

function autoMemberId(){
  const n=document.getElementById('newMName').value.trim();
  const p=document.getElementById('newMPhone').value.trim();
  const y=document.getElementById('newMYear').value||new Date().getFullYear();
  if(n&&p) document.getElementById('newMId').value=genMemberId(n,p,y);
}

function saveNewMember(){
  const name =document.getElementById('newMName').value.trim();
  const id   =document.getElementById('newMId').value.trim().toUpperCase();
  const voice=document.getElementById('newMVoice').value;
  const role =document.getElementById('newMRole').value;
  const phone=document.getElementById('newMPhone').value.trim();
  const year =document.getElementById('newMYear').value.trim();
  const pin  =document.getElementById('newMPin').value.trim();
  const err  =document.getElementById('newMemberErr');
  err.textContent='';
  if(!name||!id||!phone||!year||!pin){err.textContent='Please fill in all fields.';return;}
  if(pin.length<4){err.textContent='PIN must be at least 4 digits.';return;}
  let ms=G(KM);
  if(ms.find(m=>m.id===id)){err.textContent='This ID already exists.';return;}
  ms.push({id,name,voice,role,phone,year,pin:hp(pin),status:'active',isAdmin:false});
  S(KM,ms);
  document.getElementById('addMemberFormWrap').style.display='none';
  ['newMName','newMId','newMPhone','newMYear','newMPin'].forEach(x=>document.getElementById(x).value='');
  renderMembers();
  loadOverview();
  toast(name+' added!','success');
}

function renderMembers(){
  const srch  =(document.getElementById('memberSearch')?.value||'').toLowerCase();
  const voice =(document.getElementById('memberVoiceFilter')?.value||'');
  const status=(document.getElementById('memberStatusFilter')?.value||'');
  let ms=G(KM).filter(m=>!m.isAdmin);
  if(voice)  ms=ms.filter(m=>m.voice===voice);
  if(status) ms=ms.filter(m=>m.status===status);
  if(srch)   ms=ms.filter(m=>m.name.toLowerCase().includes(srch)||m.id.toLowerCase().includes(srch));
  const tbody=document.getElementById('membersBody');
  if(!ms.length){tbody.innerHTML='<tr><td colspan="9" class="adm-empty">No members found.</td></tr>';return;}
  tbody.innerHTML=ms.map(m=>{
    const st=memberStats(m.id);
    const {lbl,cls}=statusPill(st.pct);
    const sc=m.status==='active'?'adm-pill-green':'adm-pill-red';
    return `<tr>
      <td style="font-family:monospace;font-size:.74rem">${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td>${m.voice}</td>
      <td>${m.role}</td>
      <td>${m.phone||'—'}</td>
      <td>${m.year||'—'}</td>
      <td><strong>${st.pct}%</strong> <span class="adm-pill ${cls}" style="margin-left:4px">${lbl}</span></td>
      <td><span class="adm-pill ${sc}">${cap(m.status)}</span></td>
      <td style="display:flex;gap:5px;flex-wrap:wrap">
        <button class="adm-btn adm-btn-sm adm-btn-o" onclick="toggleMember('${m.id}')">${m.status==='active'?'Deactivate':'Activate'}</button>
        <button class="adm-btn adm-btn-sm adm-btn-o" onclick="resetMemberPin('${m.id}')">Reset PIN</button>
        <button class="adm-btn adm-btn-sm adm-btn-danger" onclick="deleteMember('${m.id}')">Delete</button>
      </td>
    </tr>`;
  }).join('');
}

window.toggleMember=function(id){
  let ms=G(KM);
  const i=ms.findIndex(m=>m.id===id);
  if(i<0) return;
  ms[i].status=ms[i].status==='active'?'inactive':'active';
  S(KM,ms); renderMembers(); loadOverview();
  toast('Member status updated.','success');
};
window.resetMemberPin=function(id){
  const p=prompt('New temporary PIN for member '+id+' (4+ digits):');
  if(!p||p.length<4){toast('PIN must be at least 4 digits.','error');return;}
  let ms=G(KM);
  const i=ms.findIndex(m=>m.id===id);
  if(i<0) return;
  ms[i].pin=hp(p); S(KM,ms);
  toast('PIN reset for '+ms[i].name+'.','success');
};
window.deleteMember=function(id){
  const ms=G(KM);
  const m=ms.find(mb=>mb.id===id);
  if(!confirm('Delete '+m?.name+'? All attendance records will also be removed.')) return;
  S(KM,ms.filter(mb=>mb.id!==id));
  S(KR,G(KR).filter(r=>r.mId!==id));
  renderMembers(); loadOverview();
  toast('Member deleted.','warn');
};

// ═══════════════════════════════════════════
// ATTENDANCE
// ═══════════════════════════════════════════
let sesCode='';
function initAttendancePage(){
  // Tabs
  document.querySelectorAll('.adm-att-tab').forEach(t=>{
    t.addEventListener('click',()=>{
      document.querySelectorAll('.adm-att-tab').forEach(x=>x.classList.remove('active'));
      document.querySelectorAll('.adm-att-panel').forEach(x=>x.classList.remove('active'));
      t.classList.add('active');
      document.getElementById(t.dataset.atab)?.classList.add('active');
    });
  });
  initSessions();
  initLive();
  initReports();
}

// Sessions
function initSessions(){
  sesCode=genCode();
  document.getElementById('sesCodePreview').textContent=sesCode;
  document.getElementById('regenSesCode')?.addEventListener('click',()=>{
    sesCode=genCode();
    document.getElementById('sesCodePreview').textContent=sesCode;
  });
  document.getElementById('newSesBtn')?.addEventListener('click',()=>{
    const f=document.getElementById('newSesFormCard');
    f.style.display=f.style.display==='none'?'block':'none';
    if(f.style.display==='block'){
      document.getElementById('sesDateA').value=new Date().toISOString().split('T')[0];
      document.getElementById('sesStartA').value='10:00';
      document.getElementById('sesEndA').value='13:00';
      document.getElementById('sesVenueA').value='Kumasi, Ashanti Region';
      sesCode=genCode();
      document.getElementById('sesCodePreview').textContent=sesCode;
    }
  });
  document.getElementById('cancelSesA')?.addEventListener('click',()=>document.getElementById('newSesFormCard').style.display='none');
  document.getElementById('saveSesA')?.addEventListener('click',()=>{
    const title=document.getElementById('sesTitleA').value.trim();
    const type =document.getElementById('sesTypeA').value;
    const date =document.getElementById('sesDateA').value;
    const start=document.getElementById('sesStartA').value;
    const end  =document.getElementById('sesEndA').value;
    const venue=document.getElementById('sesVenueA').value.trim();
    const before=parseInt(document.getElementById('sesBeforeA').value)||30;
    const after =parseInt(document.getElementById('sesAfterA').value)||60;
    if(!title||!date||!start||!end||!venue){toast('Fill in all session fields.','error');return;}
    const ss=G(KS);
    ss.push({id:'S-'+Date.now(),title,type,date,start,end,venue,code:sesCode,openBefore:before,closeAfter:after});
    S(KS,ss);
    document.getElementById('newSesFormCard').style.display='none';
    renderSessions();
    toast('Session created!','success');
  });
  renderSessions();
}

function renderSessions(){
  const ss=G(KS).sort((a,b)=>b.date.localeCompare(a.date));
  const tbody=document.getElementById('sesBodyA');
  if(!ss.length){tbody.innerHTML='<tr><td colspan="8" class="adm-empty">No sessions yet.</td></tr>';return;}
  tbody.innerHTML=ss.map(s=>{
    const t=sesTiming(s);
    const sc=t.status==='open'?'adm-pill-green':t.status==='upcoming'?'adm-pill-blue':'adm-pill-gray';
    const pc=G(KR).filter(r=>r.sId===s.id&&r.status==='present').length;
    return `<tr>
      <td>${fmtDate(s.date)}</td>
      <td><strong>${s.title}</strong></td>
      <td><span class="adm-pill adm-pill-blue">${s.type}</span></td>
      <td>${s.start}–${s.end}</td>
      <td style="font-family:monospace;font-weight:700;letter-spacing:.15em;color:var(--navy);font-size:.9rem">${s.code}</td>
      <td>${pc}</td>
      <td><span class="adm-pill ${sc}">${cap(t.status)}</span></td>
      <td><button class="adm-btn adm-btn-danger adm-btn-sm" onclick="deleteSession('${s.id}')">Delete</button></td>
    </tr>`;
  }).join('');
}
window.deleteSession=function(id){
  if(!confirm('Delete this session and all its records?')) return;
  S(KS,G(KS).filter(s=>s.id!==id));
  S(KR,G(KR).filter(r=>r.sId!==id));
  renderSessions();
  toast('Session deleted.','warn');
};

// Live
function initLive(){
  loadLiveSelect();
  document.getElementById('liveSesSel')?.addEventListener('change',renderLive);
  document.getElementById('liveSrchA')?.addEventListener('input',renderLive);
  document.getElementById('liveVoiceA')?.addEventListener('change',renderLive);
}
function loadLiveSelect(){
  const sel=document.getElementById('liveSesSel');
  if(!sel) return;
  const ss=G(KS).sort((a,b)=>b.date.localeCompare(a.date));
  const cur=sel.value;
  sel.innerHTML='<option value="">Select session</option>'+ss.map(s=>`<option value="${s.id}"${s.id===cur?' selected':''}>${fmtDate(s.date)} — ${s.title}</option>`).join('');
  if(cur) renderLive();
}
function renderLive(){
  const sId  =document.getElementById('liveSesSel').value;
  const srch =(document.getElementById('liveSrchA').value||'').toLowerCase();
  const voice=(document.getElementById('liveVoiceA').value||'');
  const banner=document.getElementById('admLiveBanner');
  if(!sId){banner.style.display='none';document.getElementById('liveBodyA').innerHTML='<tr><td colspan="6" class="adm-empty">Select a session.</td></tr>';return;}
  const ses=G(KS).find(s=>s.id===sId);
  if(!ses) return;
  banner.style.display='flex';
  document.getElementById('admLiveCode').textContent=ses.code;
  document.getElementById('admLiveWin').textContent=`Opens ${ses.openBefore}m before · Closes ${ses.closeAfter}m after start`;
  let ms=G(KM).filter(m=>!m.isAdmin);
  if(voice) ms=ms.filter(m=>m.voice===voice);
  if(srch)  ms=ms.filter(m=>m.name.toLowerCase().includes(srch)||m.id.toLowerCase().includes(srch));
  const rs=G(KR);
  let pc=0,ec=0,ac=0;
  const rows=ms.map(m=>{
    const r=rs.find(r=>r.sId===sId&&r.mId===m.id);
    const st=r?r.status:'absent';
    if(st==='present')pc++; else if(st==='excused')ec++; else ac++;
    const cls=st==='present'?'adm-pill-green':st==='excused'?'adm-pill-amber':'adm-pill-red';
    const tm=r?new Date(r.time).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'}):'—';
    return `<tr>
      <td style="font-family:monospace;font-size:.74rem">${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td>${m.voice}</td>
      <td><span class="adm-pill ${cls}">${cap(st)}</span></td>
      <td>${tm}</td>
      <td style="display:flex;gap:5px;flex-wrap:wrap;align-items:center">
        ${st==='pending'?`<button class="adm-btn adm-btn-green adm-btn-sm" onclick="liveApprove('${sId}','${m.id}')">Approve</button><button class="adm-btn adm-btn-danger adm-btn-sm" onclick="liveReject('${sId}','${m.id}')">Reject</button>`:''}
        ${st==='absent'?`<button class="adm-btn adm-btn-green adm-btn-sm" onclick="liveMarkPresent('${sId}','${m.id}')">Mark Present</button>`:''}
        ${st==='present'?`<button class="adm-btn adm-btn-sm adm-btn-o" onclick="liveRemove('${sId}','${m.id}')">Remove</button>`:''}
        ${st==='excused'&&r.excuseReason?`<span style="font-size:.74rem;color:var(--amber);font-style:italic;max-width:220px;white-space:normal">"${r.excuseReason}"</span>`:''}
        ${st==='excused'?`<button class="adm-btn adm-btn-green adm-btn-sm" onclick="liveApprove('${sId}','${m.id}')">Mark Present</button>`:''}
      </td>
    </tr>`;
  }).join('')||'<tr><td colspan="6" class="adm-empty">No members match filter.</td></tr>';
  document.getElementById('liveBodyA').innerHTML=rows;
  document.getElementById('admLivePres').textContent=pc+' Present';
  document.getElementById('admLiveExc').textContent=ec+' Excused';
  document.getElementById('admLiveAbs').textContent=ac+' Absent';
}
window.liveMarkPresent=function(sId,mId){setRecord(sId,mId,'present');renderLive();toast('Marked Present.','success');};
window.liveRemove=function(sId,mId){S(KR,G(KR).filter(r=>!(r.sId===sId&&r.mId===mId)));renderLive();toast('Mark removed.','');};
window.liveApprove=function(sId,mId){ setRecord(sId,mId,'present'); renderLive(); toast('Approved — member is Present.','success'); };
window.liveReject=function(sId,mId){ S(KR,G(KR).filter(r=>!(r.sId===sId&&r.mId===mId))); renderLive(); toast('Check-in rejected.','warn'); };

// Reports
function initReports(){
  document.getElementById('rptSrchA')?.addEventListener('input',renderReports);
  document.getElementById('rptVoiceA')?.addEventListener('change',renderReports);
  document.getElementById('rptStatusA')?.addEventListener('change',renderReports);
  document.getElementById('exportAttBtn')?.addEventListener('click',exportAtt);
  renderReports();
}
function renderReports(){
  const srch  =(document.getElementById('rptSrchA')?.value||'').toLowerCase();
  const voice =(document.getElementById('rptVoiceA')?.value||'');
  const filter=(document.getElementById('rptStatusA')?.value||'');
  let ms=G(KM).filter(m=>!m.isAdmin);
  if(voice) ms=ms.filter(m=>m.voice===voice);
  if(srch)  ms=ms.filter(m=>m.name.toLowerCase().includes(srch)||m.id.toLowerCase().includes(srch));
  const tbody=document.getElementById('rptBodyA');
  const rows=ms.map(m=>{
    const st=memberStats(m.id);
    const {lbl,cls}=statusPill(st.pct);
    const key=st.pct>=70?'active':st.pct>=40?'risk':'inactive';
    if(filter&&filter!==key) return '';
    return `<tr>
      <td style="font-family:monospace;font-size:.74rem">${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td>${m.voice}</td>
      <td style="color:var(--green);font-weight:700">${st.p}</td>
      <td style="color:var(--amber);font-weight:700">${st.e}</td>
      <td style="color:var(--crimson);font-weight:700">${st.a}</td>
      <td><strong>${st.pct}%</strong></td>
      <td><span class="adm-pill ${cls}">${lbl}</span></td>
    </tr>`;
  }).filter(Boolean).join('')||'<tr><td colspan="8" class="adm-empty">No results.</td></tr>';
  tbody.innerHTML=rows;
}
function exportAtt(){
  const ms=G(KM).filter(m=>!m.isAdmin);
  const ss=G(KS); const rs=G(KR);
  let csv='ID,Name,Voice,Role,'+ss.map(s=>s.date+' '+s.title).join(',')+',Present,Excused,Absent,%,Status\n';
  ms.forEach(m=>{
    const st=memberStats(m.id);
    const {lbl}=statusPill(st.pct);
    let row=`"${m.id}","${m.name}","${m.voice}","${m.role}",`;
    ss.forEach(s=>{const r=rs.find(r=>r.sId===s.id&&r.mId===m.id);row+=(r?cap(r.status):'Absent')+',';});
    row+=`${st.p},${st.e},${st.a},${st.pct}%,"${lbl}"`;
    csv+=row+'\n';
  });
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download='SNE_Attendance_'+new Date().toISOString().split('T')[0]+'.csv';
  a.click();
  toast('CSV exported!','success');
}

// ═══════════════════════════════════════════
// MESSAGES
// ═══════════════════════════════════════════
let currentMsg=null;
function loadMessages(){
  renderMessages();
  document.getElementById('msgSearch')?.addEventListener('input',renderMessages);
  document.getElementById('msgSubjectFilter')?.addEventListener('change',renderMessages);
  document.getElementById('msgReadFilter')?.addEventListener('change',renderMessages);
  document.getElementById('msgModalClose')?.addEventListener('click',()=>document.getElementById('msgModal').classList.remove('open'));
  document.getElementById('msgMarkRead')?.addEventListener('click',()=>{
    if(!currentMsg) return;
    let msgs=G(KG);
    const i=msgs.findIndex(m=>m.id===currentMsg.id);
    if(i>=0){msgs[i].read=true;S(KG,msgs);}
    document.getElementById('msgModal').classList.remove('open');
    renderMessages();loadOverview();
  });
  document.getElementById('msgReply')?.addEventListener('click',()=>{
    if(!currentMsg) return;
    window.open('mailto:'+currentMsg.email+'?subject=Re: '+encodeURIComponent(currentMsg.subject||'Your Message'),'_blank');
  });
}

function renderMessages(){
  const srch   =(document.getElementById('msgSearch')?.value||'').toLowerCase();
  const subject=(document.getElementById('msgSubjectFilter')?.value||'');
  const readF  =(document.getElementById('msgReadFilter')?.value||'');
  let msgs=G(KG);
  if(srch)    msgs=msgs.filter(m=>m.name?.toLowerCase().includes(srch)||m.message?.toLowerCase().includes(srch));
  if(subject) msgs=msgs.filter(m=>m.subject===subject);
  if(readF==='unread') msgs=msgs.filter(m=>!m.read);
  if(readF==='read')   msgs=msgs.filter(m=>m.read);
  const div=document.getElementById('msgList');
  if(!msgs.length){div.innerHTML='<p class="adm-empty" style="padding:40px;text-align:center">No messages match your filter.</p>';return;}
  div.innerHTML=msgs.slice().reverse().map(m=>`
    <div class="adm-msg-item ${m.read?'':'unread'}" onclick="openMessage('${m.id}')">
      <div class="adm-msg-avatar">${m.name?m.name[0].toUpperCase():'?'}</div>
      <div class="adm-msg-content">
        <p class="adm-msg-name">${m.name||'—'} ${m.phone?'<span style="color:var(--t400);font-weight:400">· '+m.phone+'</span>':''}</p>
        <p class="adm-msg-subject">${cap(m.subject||'General')}</p>
        <p class="adm-msg-preview">${m.message||''}</p>
      </div>
      <div class="adm-msg-meta">
        <span class="adm-msg-time">${fmtDateTime(m.time)}</span>
        ${!m.read?'<span class="adm-unread-dot"></span>':''}
      </div>
    </div>`).join('');
}

window.openMessage=function(id){
  const msgs=G(KG);
  const m=msgs.find(msg=>msg.id===id);
  if(!m) return;
  currentMsg=m;
  document.getElementById('msgModalSubject').textContent=cap(m.subject||'Message')+' from '+m.name;
  document.getElementById('msgModalBody').innerHTML=`
    <div style="margin-bottom:14px">
      <p><strong>Name:</strong> ${m.name||'—'}</p>
      <p><strong>Email:</strong> ${m.email||'—'}</p>
      <p><strong>Phone:</strong> ${m.phone||'—'}</p>
      <p><strong>Subject:</strong> ${cap(m.subject||'General')}</p>
      <p><strong>Date:</strong> ${fmtDateTime(m.time)}</p>
    </div>
    <div style="background:var(--bg);border-radius:8px;padding:14px;font-size:.9rem;line-height:1.75;color:var(--t700)">
      ${m.message||'(No message body)'}
    </div>`;
  document.getElementById('msgModal').classList.add('open');
};

// ═══════════════════════════════════════════
// SETTINGS
// ═══════════════════════════════════════════
function loadSettings(){
  // Prices
  const p=getPrices();
  const div=document.getElementById('priceSettings');
  div.innerHTML=Object.entries(p).map(([key,c])=>`
    <div style="margin-bottom:16px;padding:14px;background:var(--bg);border-radius:8px">
      <p style="font-size:.82rem;font-weight:700;color:var(--navy);margin-bottom:8px">${c.name}</p>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px">
        <div class="adm-fg"><label>Student</label><input type="number" data-concert="${key}" data-type="student" value="${c.student}" min="0"/></div>
        <div class="adm-fg"><label>Regular</label><input type="number" data-concert="${key}" data-type="regular" value="${c.regular}" min="0"/></div>
        <div class="adm-fg"><label>VIP</label><input type="number" data-concert="${key}" data-type="vip" value="${c.vip}" min="0"/></div>
      </div>
    </div>`).join('');

  document.getElementById('savePricesBtn')?.addEventListener('click',()=>{
    const updated={};
    document.querySelectorAll('#priceSettings input[data-concert]').forEach(inp=>{
      const ck=inp.dataset.concert; const type=inp.dataset.type;
      if(!updated[ck]) updated[ck]={...getPrices()[ck]};
      updated[ck][type]=parseInt(inp.value)||0;
    });
    S('sne_prices',updated);
    toast('Prices saved!','success');
  });

  // PIN change
  document.getElementById('savePinBtn')?.addEventListener('click',()=>{
    const cur =document.getElementById('currentPin').value.trim();
    const nw  =document.getElementById('newPin').value.trim();
    const conf=document.getElementById('confirmPin').value.trim();
    const err =document.getElementById('pinChangeErr');
    err.textContent='';
    if(hp(cur)!==getAdminPin()){err.textContent='Current PIN is incorrect.';return;}
    if(nw.length<4){err.textContent='New PIN must be at least 4 characters.';return;}
    if(nw!==conf){err.textContent='New PINs do not match.';return;}
    localStorage.setItem(KP,hp(nw));
    // Also update admin member record
    let ms=G(KM);
    const i=ms.findIndex(m=>m.id===ADMIN_ID);
    if(i>=0){ms[i].pin=hp(nw);S(KM,ms);}
    ['currentPin','newPin','confirmPin'].forEach(id=>document.getElementById(id).value='');
    toast('PIN updated successfully!','success');
  });
}

// ═══════════════════════════════════════════
// INTERCEPT TICKET PURCHASES FROM MAIN SITE
// ═══════════════════════════════════════════
// Listen for ticket orders saved by the main site
// (The main site saves to localStorage key sne_tickets on payment)
// Contact form messages from the main site go to sne_msgs

// ═══════════════════════════════════════════
// ANNOUNCEMENTS
// ═══════════════════════════════════════════
// Add Announcements page to admin nav and handle it
// Key: sne_announcements — array of {id, title, body, pinned, date, author}

function loadAnnouncements(){
  renderAnnouncements();
  document.getElementById('addAnnBtn')?.addEventListener('click',()=>{
    const f=document.getElementById('addAnnForm');
    f.style.display=f.style.display==='none'?'block':'none';
  });
  document.getElementById('cancelAnnBtn')?.addEventListener('click',()=>{
    document.getElementById('addAnnForm').style.display='none';
  });
  document.getElementById('saveAnnBtn')?.addEventListener('click',()=>{
    const title=document.getElementById('annTitle').value.trim();
    const body=document.getElementById('annBody').value.trim();
    const pinned=document.getElementById('annPinned').checked;
    if(!title||!body){toast('Please add a title and message.','error');return;}
    const anns=JSON.parse(localStorage.getItem('sne_announcements')||'[]');
    anns.unshift({id:'ANN-'+Date.now(),title,body,pinned,date:new Date().toISOString(),author:'Frederick Owusu Boakye'});
    localStorage.setItem('sne_announcements',JSON.stringify(anns));
    document.getElementById('addAnnForm').style.display='none';
    document.getElementById('annTitle').value='';
    document.getElementById('annBody').value='';
    document.getElementById('annPinned').checked=false;
    renderAnnouncements();
    toast('Announcement posted!','success');
  });
}

function renderAnnouncements(){
  const anns=JSON.parse(localStorage.getItem('sne_announcements')||'[]');
  const list=document.getElementById('annList');
  if(!list) return;
  if(!anns.length){list.innerHTML='<p class="adm-empty" style="padding:40px;text-align:center">No announcements yet.</p>';return;}
  list.innerHTML=anns.map(a=>`
    <div class="adm-ann-item ${a.pinned?'pinned':''}">
      <div class="adm-ann-head">
        <div>
          ${a.pinned?'<span class="adm-pill adm-pill-blue" style="margin-right:8px">Pinned</span>':''}
          <strong>${a.title}</strong>
        </div>
        <div style="display:flex;align-items:center;gap:10px">
          <span style="font-size:.74rem;color:var(--t400)">${new Date(a.date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})}</span>
          <button class="adm-btn adm-btn-danger adm-btn-sm" onclick="deleteAnn('${a.id}')">Delete</button>
        </div>
      </div>
      <p class="adm-ann-body">${a.body}</p>
    </div>`).join('');
}
window.deleteAnn=function(id){
  if(!confirm('Delete this announcement?')) return;
  const anns=JSON.parse(localStorage.getItem('sne_announcements')||'[]').filter(a=>a.id!==id);
  localStorage.setItem('sne_announcements',JSON.stringify(anns));
  renderAnnouncements();
  toast('Announcement deleted.','warn');
};

// ═══════════════════════════════════════════
// DUES TRACKER
// ═══════════════════════════════════════════
// PAYMENTS TRACKER — 4 categories
// Keys: sne_pay_dues | sne_pay_welfare | sne_pay_costume | sne_pay_trip
// Each record: {memberId, month, year, amount, paid, paidDate, note}
// ═══════════════════════════════════════════

const PAY_CATS = {
  dues:    { key:'sne_pay_dues',    label:'Monthly Dues',       amount:20,  bodyId:'duesBody',    color:'#1e3a8a' },
  welfare: { key:'sne_pay_welfare', label:'Welfare',            amount:10,  bodyId:'welfareBody', color:'#15803d' },
  costume: { key:'sne_pay_costume', label:'Costume',            amount:50,  bodyId:'costumeBody', color:'#7c3aed' },
  trip:    { key:'sne_pay_trip',    label:'Trip/Transportation', amount:30,  bodyId:'tripBody',    color:'#b45309' }
};

function loadDues(){
  // Payment category tab switching
  document.querySelectorAll('[data-ptab]').forEach(tab=>{
    tab.addEventListener('click',()=>{
      document.querySelectorAll('[data-ptab]').forEach(t=>t.classList.remove('active'));
      document.querySelectorAll('.adm-att-panel[id^="pt"]').forEach(p=>p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.ptab)?.classList.add('active');
      renderAllPayTables();
    });
  });

  document.getElementById('duesMonthSel')?.addEventListener('change', renderAllPayTables);
  document.getElementById('duesYearSel')?.addEventListener('change',  renderAllPayTables);
  document.getElementById('duesSrch')?.addEventListener('input',       renderAllPayTables);
  document.getElementById('exportDuesBtn')?.addEventListener('click',  exportAllPay);
  document.getElementById('genDuesBtn')?.addEventListener('click',     generateAllPayRecords);

  renderAllPayTables();
}

function getPayFilter(){
  const month = document.getElementById('duesMonthSel')?.value || (new Date().getMonth()+1).toString().padStart(2,'0');
  const year  = document.getElementById('duesYearSel')?.value  || new Date().getFullYear().toString();
  const srch  = (document.getElementById('duesSrch')?.value||'').toLowerCase();
  return {month, year, srch};
}

function renderPayTable(catKey){
  const cat = PAY_CATS[catKey];
  if(!cat) return;
  const {month, year, srch} = getPayFilter();
  const records = JSON.parse(localStorage.getItem(cat.key)||'[]');
  const tbody = document.getElementById(cat.bodyId);
  if(!tbody) return;

  const ms = G(KM).filter(m=>!m.isAdmin);

  // Index records for this month/year
  const recByMId  = {};
  const recByName = {};
  records.filter(r=>r.month===month&&r.year===year).forEach(r=>{
    if(r.memberId && r.memberId!=='—') recByMId[r.memberId] = r;
    if(r.memberName) recByName[r.memberName.toLowerCase()] = r;
  });

  // Filtered member list
  const filtered = ms.filter(m=>{
    if(!srch) return true;
    return m.name.toLowerCase().includes(srch) || m.id.toLowerCase().includes(srch);
  });

  // Rows from member list — READ ONLY, no action buttons
  const memberRows = filtered.map(m=>{
    const rec = recByMId[m.id] || recByName[m.name.toLowerCase()];
    const paid = rec && rec.paid;
    const dateStr = rec && rec.paymentDate
      ? new Date(rec.paymentDate+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
      : rec && rec.paidDate
        ? new Date(rec.paidDate).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
        : '—';
    return `<tr>
      <td style="font-family:monospace;font-size:.74rem">${m.id}</td>
      <td><strong>${m.name}</strong></td>
      <td>${m.voice}</td>
      <td>GHS ${rec ? rec.amount : cat.amount}</td>
      <td><span class="adm-pill ${paid ? 'adm-pill-green' : 'adm-pill-red'}">${paid ? 'Paid' : 'Unpaid'}</span></td>
      <td>${dateStr}</td>
      <td style="font-size:.8rem;color:var(--t400)">${rec && rec.recordedBy ? rec.recordedBy : '—'}</td>
    </tr>`;
  });

  // Finance-only entries not in the member list
  const memberIds   = new Set(ms.map(m=>m.id));
  const memberNames = new Set(ms.map(m=>m.name.toLowerCase()));
  const extraRows = records
    .filter(r=>r.paid && r.month===month && r.year===year)
    .filter(r=>{
      const notInList = !memberIds.has(r.memberId) && !memberNames.has((r.memberName||'').toLowerCase());
      if(!srch) return notInList;
      return notInList && ((r.memberName||'').toLowerCase().includes(srch)||(r.memberId||'').toLowerCase().includes(srch));
    })
    .map(r=>{
      const dateStr = r.paymentDate
        ? new Date(r.paymentDate+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
        : r.paidDate ? new Date(r.paidDate).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}) : '—';
      return `<tr style="background:#f0fdf4">
        <td style="font-family:monospace;font-size:.74rem;color:var(--t400)">${r.memberId||'—'}</td>
        <td><strong>${r.memberName||'—'}</strong> <span style="font-size:.7rem;color:#15803d;font-style:italic">Finance entry</span></td>
        <td style="color:var(--t400)">—</td>
        <td>GHS ${r.amount||0}</td>
        <td><span class="adm-pill adm-pill-green">Paid</span></td>
        <td>${dateStr}</td>
        <td style="font-size:.8rem;color:var(--t400)">${r.recordedBy||'Finance Director'}</td>
      </tr>`;
    });

  if(!memberRows.length && !extraRows.length){
    tbody.innerHTML=`<tr><td colspan="7" class="adm-empty">No members yet. Add members first.</td></tr>`;
    return;
  }
  tbody.innerHTML = [...memberRows, ...extraRows].join('');
}

function renderAllPayTables(){
  Object.keys(PAY_CATS).forEach(k => renderPayTable(k));
}

window.markPayPaid=function(catKey,mId,month,year){
  const cat = PAY_CATS[catKey];
  let rs = JSON.parse(localStorage.getItem(cat.key)||'[]');
  const i = rs.findIndex(r=>r.memberId===mId&&r.month===month&&r.year===year);
  // Look up member name so Financial Summary can display it
  const member = G(KM).find(m=>m.id===mId);
  const rec = {
    memberId:mId,
    memberName: member?member.name:mId,
    month, year,
    amount:cat.amount,
    paid:true,
    paidDate:new Date().toISOString(),
    paymentDate: new Date().toISOString().split('T')[0],
    recordedBy:'Executive Director',
    category:catKey
  };
  if(i>=0) rs[i]=rec; else rs.push(rec);
  localStorage.setItem(cat.key, JSON.stringify(rs));
  renderPayTable(catKey);
  // Refresh overview KPIs too
  const kpiMP = document.getElementById('kpiMemberPay');
  if(kpiMP){ let t=0; ['sne_pay_dues','sne_pay_welfare','sne_pay_costume','sne_pay_trip'].forEach(k=>G(k).filter(r=>r.paid).forEach(r=>t+=(r.amount||0))); kpiMP.textContent='GHS '+t.toLocaleString(); }
  toast(cat.label+' marked as Paid for '+(member?member.name:mId)+'.','success');
};

window.markPayUnpaid=function(catKey,mId,month,year){
  const cat = PAY_CATS[catKey];
  let rs = JSON.parse(localStorage.getItem(cat.key)||'[]');
  const i = rs.findIndex(r=>r.memberId===mId&&r.month===month&&r.year===year);
  if(i>=0){rs[i].paid=false; rs[i].paidDate=null; rs[i].paymentDate=null;}
  localStorage.setItem(cat.key, JSON.stringify(rs));
  renderPayTable(catKey);
  toast('Payment status updated.','');
};

// Keep old aliases for backward compatibility
window.markDuesPaid   = (mId,month,year) => window.markPayPaid('dues',mId,month,year);
window.markDuesUnpaid = (mId,month,year) => window.markPayUnpaid('dues',mId,month,year);

function generateAllPayRecords(){
  const month = document.getElementById('duesMonthSel')?.value || (new Date().getMonth()+1).toString().padStart(2,'0');
  const year  = document.getElementById('duesYearSel')?.value  || new Date().getFullYear().toString();
  const ms    = G(KM).filter(m=>!m.isAdmin);
  let total   = 0;
  Object.entries(PAY_CATS).forEach(([catKey,cat])=>{
    let rs = JSON.parse(localStorage.getItem(cat.key)||'[]');
    ms.forEach(m=>{
      if(!rs.find(r=>r.memberId===m.id&&r.month===month&&r.year===year)){
        rs.push({memberId:m.id, month, year, amount:cat.amount, paid:false, paidDate:null, category:catKey});
        total++;
      }
    });
    localStorage.setItem(cat.key, JSON.stringify(rs));
  });
  renderAllPayTables();
  toast(total+' payment records generated for all categories!','success');
}

// Keep old alias
function generateMonthlyDues(){ generateAllPayRecords(); }

function exportAllPay(){
  const ms   = G(KM).filter(m=>!m.isAdmin);
  const month= document.getElementById('duesMonthSel')?.value||'01';
  const year = document.getElementById('duesYearSel')?.value||'2026';
  let csv    = 'ID,Name,Voice,Category,Month,Year,Amount,Status,Date Paid\n';
  Object.entries(PAY_CATS).forEach(([catKey,cat])=>{
    const rs = JSON.parse(localStorage.getItem(cat.key)||'[]');
    ms.forEach(m=>{
      const r = rs.find(r=>r.memberId===m.id&&r.month===month&&r.year===year);
      csv += `"${m.id}","${m.name}","${m.voice}","${cat.label}","${month}","${year}",${r?r.amount:cat.amount},"${r&&r.paid?'Paid':'Unpaid'}","${r&&r.paidDate?new Date(r.paidDate).toLocaleDateString('en-GB'):'-'}"\n`;
    });
  });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
  a.download = 'SNE_Payments_'+month+'_'+year+'.csv';
  a.click();
  toast('Payments exported!','success');
}

function exportDues(){ exportAllPay(); }

// ═══════════════════════════════════════════
// FINANCIAL SUMMARY
// ═══════════════════════════════════════════
function loadFinSummary(){
  const PAY_CONF = {
    dues:    { key:'sne_pay_dues',    label:'Monthly Dues',        color:'#1e3a8a', kpiId:'fsKpiDues'    },
    welfare: { key:'sne_pay_welfare', label:'Welfare',             color:'#15803d', kpiId:'fsKpiWelfare' },
    costume: { key:'sne_pay_costume', label:'Costume',             color:'#7c3aed', kpiId:'fsKpiCostume' },
    trip:    { key:'sne_pay_trip',    label:'Trip/Transportation', color:'#b45309', kpiId:'fsKpiTrip'    }
  };
  const K_EXP = 'sne_fin_expenses';
  const K_INC = 'sne_fin_income';

  function fmt(n){ return 'GHS '+(n||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2}); }
  function fmtD(d){ if(!d) return '—'; return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
  function fmtDT(d){ if(!d) return '—'; return new Date(d).toLocaleString('en-GB',{day:'numeric',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'}); }
  function moName(m){ return ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(m)]||m; }

  // ── Wire tabs ──
  document.querySelectorAll('[data-fstab]').forEach(tab=>{
    tab.onclick = ()=>{
      document.querySelectorAll('[data-fstab]').forEach(t=>t.classList.remove('active'));
      document.querySelectorAll('#pageFinSummary .adm-att-panel').forEach(p=>p.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.fstab)?.classList.add('active');
    };
  });

  // ── Gather all paid member payments ──
  let memberPayTotal = 0;
  const catTotals = {};
  const allPayRows = [];

  Object.entries(PAY_CONF).forEach(([k,c])=>{
    const rs = G(c.key).filter(r=>r.paid);
    const sum = rs.reduce((s,r)=>s+(r.amount||0),0);
    catTotals[k] = { label:c.label, sum, color:c.color, count:rs.length };
    memberPayTotal += sum;
    // Update category KPI card
    const kpiEl = document.getElementById(c.kpiId);
    if(kpiEl) kpiEl.textContent = fmt(sum);
    rs.forEach(r=>{
      let displayName = r.memberName;
      if(!displayName || displayName==='—'){
        const found = G(KM).find(m=>m.id===r.memberId);
        displayName = found ? found.name : (r.memberId||'—');
      }
      allPayRows.push({
        date:    r.paymentDate ? r.paymentDate+'T12:00:00' : (r.paidDate||''),
        name:    displayName,
        cat:     c.label,
        catKey:  k,
        color:   c.color,
        period:  moName(r.month)+' '+(r.year||''),
        amount:  r.amount||0,
        type:    'Member Payment',
        by:      r.recordedBy || 'Finance Director'
      });
    });
  });

  // ── Ticket sales ──
  const tickets = G(KT).filter(t=>t.status==='paid');
  const tickTotal = tickets.reduce((s,t)=>s+(t.amount||0),0);
  const kpiTickEl = document.getElementById('fsKpiTickets');
  if(kpiTickEl) kpiTickEl.textContent = fmt(tickTotal);
  tickets.forEach(t=>{
    allPayRows.push({
      date:   t.time||'',
      name:   t.name||'—',
      cat:    'Concert Ticket',
      catKey: 'tickets',
      color:  '#0891b2',
      period: t.concert||'—',
      amount: t.amount||0,
      type:   'Ticket Sale',
      by:     'Website / Admin'
    });
  });

  // ── Other income ──
  const otherIncs = G(K_INC);
  const otherTotal = otherIncs.reduce((s,r)=>s+(parseFloat(r.amount)||0),0);
  const kpiOtherEl = document.getElementById('fsKpiOther');
  if(kpiOtherEl) kpiOtherEl.textContent = fmt(otherTotal);
  otherIncs.forEach(r=>{
    allPayRows.push({
      date:   r.date||'',
      name:   r.from||'—',
      cat:    r.type||'Other Income',
      catKey: 'other',
      color:  '#64748b',
      period: '—',
      amount: parseFloat(r.amount)||0,
      type:   'Other Income',
      by:     r.recordedBy||'Finance Director'
    });
  });

  // ── Expenses ──
  const expenses = G(K_EXP);
  const expTotal  = expenses.reduce((s,e)=>s+(parseFloat(e.amount)||0),0);

  // ── Totals ──
  const totalIncome = memberPayTotal + tickTotal + otherTotal;
  const netBalance  = totalIncome - expTotal;

  // ── Banner ──
  const incEl  = document.getElementById('fsTotalIncome');
  const incSub = document.getElementById('fsTotalIncomeSub');
  const expEl  = document.getElementById('fsTotalExpenses');
  const balEl  = document.getElementById('fsNetBalance');
  if(incEl)  incEl.textContent  = fmt(totalIncome);
  if(incSub) incSub.textContent = `Members ${fmt(memberPayTotal)}  ·  Tickets ${fmt(tickTotal)}  ·  Other ${fmt(otherTotal)}`;
  if(expEl)  expEl.textContent  = fmt(expTotal);
  if(balEl){
    balEl.textContent = fmt(netBalance);
    balEl.style.color = netBalance < 0 ? '#fca5a5' : '#86efac';
  }

  // ── Income by Source bars ──
  const sources = [
    { label:'Member Payments',      sum:memberPayTotal, color:'#1e3a8a', sub:Object.values(catTotals).map(c=>`${c.label}: ${fmt(c.sum)}`).join('  ·  ') },
    { label:'Concert Ticket Sales', sum:tickTotal,      color:'#0891b2', sub:tickets.length+' orders' },
    { label:'Other Income',         sum:otherTotal,     color:'#15803d', sub:otherIncs.length+' entries' }
  ];
  const grand = totalIncome || 1;
  const incBreak = document.getElementById('fsIncomeBreakdown');
  if(incBreak) incBreak.innerHTML = sources.map(s=>`
    <div style="padding:13px 20px;border-bottom:1px solid var(--border-lt)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
        <span style="font-size:.86rem;font-weight:700;color:var(--t700)">${s.label}</span>
        <span style="font-family:'Cormorant Garamond',serif;font-size:1.1rem;font-weight:700;color:${s.color}">${fmt(s.sum)}</span>
      </div>
      <div style="height:7px;background:var(--border-lt);border-radius:50px;overflow:hidden;margin-bottom:4px">
        <div style="height:100%;width:${Math.round(s.sum/grand*100)}%;background:${s.color};border-radius:50px"></div>
      </div>
      <span style="font-size:.74rem;color:var(--t400)">${s.sub}</span>
    </div>`).join('');

  // ── Category breakdown ──
  const catBreak = document.getElementById('fsCategoryBreakdown');
  if(catBreak) catBreak.innerHTML = Object.values(catTotals).map(c=>`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 20px;border-bottom:1px solid var(--border-lt)">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${c.color};flex-shrink:0"></span>
        <div>
          <p style="font-size:.86rem;font-weight:700;color:var(--t700)">${c.label}</p>
          <p style="font-size:.74rem;color:var(--t400)">${c.count} payment${c.count!==1?'s':''}</p>
        </div>
      </div>
      <span style="font-family:'Cormorant Garamond',serif;font-size:1.1rem;font-weight:700;color:${c.color}">${fmt(c.sum)}</span>
    </div>`).join('');

  // ── Expenses table ──
  const expTotalLbl = document.getElementById('fsExpensesTotalLbl');
  const expBody     = document.getElementById('fsExpensesBody');
  if(expTotalLbl) expTotalLbl.textContent = fmt(expTotal);
  if(expBody){
    if(!expenses.length){
      expBody.innerHTML='<tr><td colspan="5" class="adm-empty">No expenses recorded yet. The Finance Director records these.</td></tr>';
    } else {
      const expCatCls={'Program / Event':'adm-pill-purple',Welfare:'adm-pill-green',Costume:'adm-pill-amber',Transport:'adm-pill-blue',Venue:'adm-pill-blue',Printing:'adm-pill-gray',Other:'adm-pill-gray',Dues:'adm-pill-blue','Program Tickets':'adm-pill-purple','Trip/Transportation':'adm-pill-amber'};
      const renderExp = (srch='') => {
        let rows = [...expenses].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
        if(srch) rows = rows.filter(e=>(e.note||'').toLowerCase().includes(srch)||(e.cat||'').toLowerCase().includes(srch));
        expBody.innerHTML = rows.length
          ? rows.map(e=>`<tr>
              <td>${fmtDT(e.date)}</td>
              <td><span class="adm-pill ${expCatCls[e.cat]||'adm-pill-gray'}">${e.cat||'—'}</span></td>
              <td>${e.note||'—'}</td>
              <td style="font-weight:700;color:#be123c">${fmt(parseFloat(e.amount)||0)}</td>
              <td style="font-size:.8rem;color:var(--t400)">${e.recordedBy||'Finance Director'}</td>
            </tr>`).join('')
          : '<tr><td colspan="5" class="adm-empty">No matches.</td></tr>';
      };
      renderExp();
      const expSrch = document.getElementById('fsExpSearch');
      if(expSrch) expSrch.oninput = ()=>renderExp(expSrch.value.toLowerCase());
    }
  }

  // ── Other income table ──
  const incTotalLbl = document.getElementById('fsOtherIncTotalLbl');
  const incBody     = document.getElementById('fsOtherIncBody');
  if(incTotalLbl) incTotalLbl.textContent = fmt(otherTotal);
  if(incBody){
    if(!otherIncs.length){
      incBody.innerHTML='<tr><td colspan="5" class="adm-empty">No other income recorded yet.</td></tr>';
    } else {
      const tcls={Donation:'adm-pill-green',Offering:'adm-pill-blue',Sponsorship:'adm-pill-purple',Fundraising:'adm-pill-amber',Other:'adm-pill-gray'};
      const renderOtherInc = (srch='') => {
        let rows = [...otherIncs].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
        if(srch) rows = rows.filter(r=>(r.from||'').toLowerCase().includes(srch)||(r.type||'').toLowerCase().includes(srch));
        incBody.innerHTML = rows.length
          ? rows.map(r=>`<tr>
              <td>${fmtDT(r.date)}</td>
              <td><span class="adm-pill ${tcls[r.type]||'adm-pill-gray'}">${r.type||'—'}</span></td>
              <td><strong>${r.from||'—'}</strong></td>
              <td style="font-weight:700;color:#166534">${fmt(parseFloat(r.amount)||0)}</td>
              <td style="font-size:.8rem;color:var(--t400)">${r.recordedBy||'Finance Director'}</td>
            </tr>`).join('')
          : '<tr><td colspan="5" class="adm-empty">No matches.</td></tr>';
      };
      renderOtherInc();
      const incSrch = document.getElementById('fsIncSearch');
      if(incSrch) incSrch.oninput = ()=>renderOtherInc(incSrch.value.toLowerCase());
    }
  }

  // ── Member payments table (Payments tab) ──
  allPayRows.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
  const payBody = document.getElementById('fsPayBody');
  const renderPayBody = (srch='') => {
    let rows = allPayRows.filter(r=>r.type==='Member Payment');
    if(srch) rows = rows.filter(r=>r.name.toLowerCase().includes(srch)||r.cat.toLowerCase().includes(srch));
    if(!payBody) return;
    payBody.innerHTML = rows.length
      ? rows.map(r=>`<tr>
          <td>${fmtD(r.date)}</td>
          <td><strong>${r.name}</strong></td>
          <td><span class="adm-pill" style="background:${r.color}22;color:${r.color};border:1px solid ${r.color}44">${r.cat}</span></td>
          <td style="font-size:.82rem;color:var(--t400)">${r.period}</td>
          <td style="font-weight:700;color:#166534">${fmt(r.amount)}</td>
          <td style="font-size:.8rem;color:var(--t400)">${r.by}</td>
        </tr>`).join('')
      : '<tr><td colspan="6" class="adm-empty">No member payments recorded yet.</td></tr>';
  };
  renderPayBody();
  const paySrch = document.getElementById('fsPaySearch');
  if(paySrch) paySrch.oninput = ()=>renderPayBody(paySrch.value.toLowerCase());

  // ── Full log (Full Log tab) ──
  const fullLogBody = document.getElementById('fsFullLog');
  const renderFullLog = () => {
    const srch = (document.getElementById('fsSearch')?.value||'').toLowerCase();
    const catF = document.getElementById('fsCatFilter')?.value||'';
    let rows = allPayRows;
    if(srch) rows = rows.filter(r=>r.name.toLowerCase().includes(srch)||r.cat.toLowerCase().includes(srch));
    if(catF) rows = rows.filter(r=>r.catKey===catF);
    if(!fullLogBody) return;
    fullLogBody.innerHTML = rows.length
      ? rows.map(r=>`<tr>
          <td>${fmtD(r.date)}</td>
          <td><strong>${r.name}</strong></td>
          <td><span class="adm-pill" style="background:${r.color}22;color:${r.color};border:1px solid ${r.color}44">${r.cat}</span></td>
          <td style="font-size:.82rem;color:var(--t400)">${r.period}</td>
          <td style="font-weight:700;color:#166534">${fmt(r.amount)}</td>
          <td><span class="adm-pill adm-pill-gray" style="font-size:.62rem">${r.type}</span></td>
          <td style="font-size:.8rem;color:var(--t400)">${r.by}</td>
        </tr>`).join('')
      : '<tr><td colspan="7" class="adm-empty">No transactions match your filter.</td></tr>';
  };
  const srchEl = document.getElementById('fsSearch');
  const catEl  = document.getElementById('fsCatFilter');
  if(srchEl) srchEl.oninput  = renderFullLog;
  if(catEl)  catEl.onchange  = renderFullLog;
  renderFullLog();

  // ── Export ──
  const expBtn = document.getElementById('exportFinSummaryBtn');
  if(expBtn) expBtn.onclick = () => {
    let csv = 'MEMBER PAYMENTS\nDate,Member Name,Category,Period,Amount (GHS),Recorded By\n';
    allPayRows.filter(r=>r.type==='Member Payment').forEach(r=>{
      csv+=`"${fmtD(r.date)}","${r.name}","${r.cat}","${r.period}",${r.amount},"${r.by}"\n`;
    });
    csv += '\nTICKET SALES\nDate,Customer,Concert,Amount (GHS)\n';
    tickets.forEach(t=>{ csv+=`"${fmtD(t.time)}","${t.name||''}","${t.concert||''}",${t.amount||0}\n`; });
    csv += '\nOTHER INCOME\nDate,Type,Received From,Amount (GHS),Recorded By\n';
    otherIncs.forEach(r=>{ csv+=`"${fmtDT(r.date)}","${r.type}","${r.from||''}",${parseFloat(r.amount)||0},"${r.recordedBy||''}"\n`; });
    csv += '\nEXPENSES\nDate,Category,Description,Amount (GHS),Recorded By\n';
    expenses.forEach(e=>{ csv+=`"${fmtDT(e.date)}","${e.cat}","${e.note||''}",${parseFloat(e.amount)||0},"${e.recordedBy||''}"\n`; });
    csv += `\nSUMMARY\nTotal Income,,,,${totalIncome.toFixed(2)},\nTotal Expenses,,,,${expTotal.toFixed(2)},\nNet Balance,,,,${netBalance.toFixed(2)},\n`;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download='SNE_FinancialSummary_'+new Date().toISOString().split('T')[0]+'.csv';
    a.click();
    toast('Financial summary exported!','success');
  };
}

  function fmt(n){ return 'GHS '+(n||0).toLocaleString('en-GH',{minimumFractionDigits:2,maximumFractionDigits:2}); }
  function fmtD(d){ if(!d) return '—'; return new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}); }
  function moName(m){ return ['','Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][parseInt(m)]||m; }

  // ── Gather all paid member payments ──
  let memberPayTotal = 0;
  const catTotals = {};
  const allPayRows = [];

  Object.entries(PAY_CONF).forEach(([k,c])=>{
    const rs = G(c.key).filter(r=>r.paid);
    const sum = rs.reduce((s,r)=>s+(r.amount||0),0);
    catTotals[k] = { label:c.label, sum, color:c.color, count:rs.length };
    memberPayTotal += sum;
    rs.forEach(r=>{
      // If memberName is missing (old admin-marked records), look it up from member list
      let displayName = r.memberName;
      if(!displayName || displayName==='—'){
        const found = G(KM).find(m=>m.id===r.memberId);
        displayName = found ? found.name : (r.memberId||'—');
      }
      allPayRows.push({
        date:    r.paymentDate ? r.paymentDate+'T12:00:00' : (r.paidDate||''),
        name:    displayName,
        cat:     c.label,
        catKey:  k,
        color:   c.color,
        period:  moName(r.month)+' '+(r.year||''),
        amount:  r.amount||0,
        type:    'Member Payment',
        by:      r.recordedBy || 'Finance Director'
      });
    });
  });

  // ── Ticket sales ──
  const tickets = G(KT).filter(t=>t.status==='paid');
  const tickTotal = tickets.reduce((s,t)=>s+(t.amount||0),0);
  tickets.forEach(t=>{
    allPayRows.push({
      date:   t.time||'',
      name:   t.name||'—',
      cat:    'Concert Ticket',
      catKey: 'tickets',
      color:  '#1e3a8a',
      period: t.concert||'—',
      amount: t.amount||0,
      type:   'Ticket Sale',
      by:     'Website / Admin'
    });
  });

  // ── Other income (from Finance) ──
  const otherIncs = G(K_INC);
  const otherTotal = otherIncs.reduce((s,r)=>s+(parseFloat(r.amount)||0),0);
  otherIncs.forEach(r=>{
    allPayRows.push({
      date:   r.date||'',
      name:   r.from||'—',
      cat:    r.type||'Other Income',
      catKey: 'other',
      color:  '#64748b',
      period: '—',
      amount: parseFloat(r.amount)||0,
      type:   'Other Income',
      by:     r.recordedBy||'Finance Director'
    });
  });

  // ── Expenses ──
  const expenses  = G(K_EXP);
  const expTotal  = expenses.reduce((s,e)=>s+(parseFloat(e.amount)||0),0);

  // ── Totals ──
  const totalIncome  = memberPayTotal + tickTotal + otherTotal;
  const netBalance   = totalIncome - expTotal;

  // ── Expenses table ──
  const expBody = document.getElementById('fsExpensesBody');
  const expTotalLbl = document.getElementById('fsExpensesTotalLbl');
  if(expTotalLbl) expTotalLbl.textContent = fmt(expTotal);
  if(expBody){
    if(!expenses.length){
      expBody.innerHTML = '<tr><td colspan="5" class="adm-empty">No expenses recorded yet. The Finance Director records these.</td></tr>';
    } else {
      const expCatColors = {'Program / Event':'adm-pill-purple',Welfare:'adm-pill-green',Costume:'adm-pill-amber',Transport:'adm-pill-blue',Venue:'adm-pill-blue',Printing:'adm-pill-gray',Other:'adm-pill-gray',Dues:'adm-pill-blue','Program Tickets':'adm-pill-purple','Trip/Transportation':'adm-pill-amber'};
      expBody.innerHTML = [...expenses].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).map(e=>`<tr>
        <td>${fmtDT(e.date)}</td>
        <td><span class="adm-pill ${expCatColors[e.cat]||'adm-pill-gray'}">${e.cat||'—'}</span></td>
        <td>${e.note||'—'}</td>
        <td style="font-weight:700;color:#be123c">${fmt(parseFloat(e.amount)||0)}</td>
        <td style="font-size:.8rem;color:var(--t400)">${e.recordedBy||'Finance Director'}</td>
      </tr>`).join('');
    }
  }

  // ── Other income table ──
  const incBody = document.getElementById('fsOtherIncBody');
  const incTotalLbl = document.getElementById('fsOtherIncTotalLbl');
  if(incTotalLbl) incTotalLbl.textContent = fmt(otherTotal);
  if(incBody){
    if(!otherIncs.length){
      incBody.innerHTML = '<tr><td colspan="5" class="adm-empty">No other income recorded yet. The Finance Director records these.</td></tr>';
    } else {
      const tcols = {Donation:'adm-pill-green',Offering:'adm-pill-blue',Sponsorship:'adm-pill-purple',Fundraising:'adm-pill-amber',Other:'adm-pill-gray'};
      incBody.innerHTML = [...otherIncs].sort((a,b)=>new Date(b.date||0)-new Date(a.date||0)).map(r=>`<tr>
        <td>${fmtDT(r.date)}</td>
        <td><span class="adm-pill ${tcols[r.type]||'adm-pill-gray'}">${r.type||'—'}</span></td>
        <td><strong>${r.from||'—'}</strong></td>
        <td style="font-weight:700;color:#166534">${fmt(parseFloat(r.amount)||0)}</td>
        <td style="font-size:.8rem;color:var(--t400)">${r.recordedBy||'Finance Director'}</td>
      </tr>`).join('');
    }
  }

  // ── Update banner ──
  const incEl  = document.getElementById('fsTotalIncome');
  const incSub = document.getElementById('fsTotalIncomeSub');
  const expEl  = document.getElementById('fsTotalExpenses');
  const balEl  = document.getElementById('fsNetBalance');
  if(incEl)  incEl.textContent  = fmt(totalIncome);
  if(incSub) incSub.textContent = `Members ${fmt(memberPayTotal)}  ·  Tickets ${fmt(tickTotal)}  ·  Other ${fmt(otherTotal)}`;
  if(expEl)  expEl.textContent  = fmt(expTotal);
  if(balEl){
    balEl.textContent = fmt(netBalance);
    balEl.style.color = netBalance < 0 ? '#fca5a5' : '#86efac';
  }

  // ── Income by source breakdown ──
  const sources = [
    { label:'Member Payments',      sum:memberPayTotal, color:'#1e3a8a', sub:Object.values(catTotals).map(c=>`${c.label}: ${fmt(c.sum)}`).join('  ·  ') },
    { label:'Concert Ticket Sales', sum:tickTotal,      color:'#7c3aed', sub:tickets.length+' orders' },
    { label:'Other Income',         sum:otherTotal,     color:'#15803d', sub:otherIncs.length+' entries' }
  ];
  const grand = totalIncome || 1;
  const incBreak = document.getElementById('fsIncomeBreakdown');
  if(incBreak) incBreak.innerHTML = sources.map(s=>`
    <div style="padding:14px 22px;border-bottom:1px solid var(--border-lt)">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:7px">
        <span style="font-size:.88rem;font-weight:700;color:var(--t700)">${s.label}</span>
        <span style="font-family:'Cormorant Garamond',serif;font-size:1.2rem;font-weight:700;color:${s.color}">${fmt(s.sum)}</span>
      </div>
      <div style="height:7px;background:var(--border-lt);border-radius:50px;overflow:hidden;margin-bottom:5px">
        <div style="height:100%;width:${Math.round(s.sum/grand*100)}%;background:${s.color};border-radius:50px;transition:width .8s ease"></div>
      </div>
      <span style="font-size:.74rem;color:var(--t400)">${s.sub}</span>
    </div>`).join('');

  // ── Category breakdown ──
  const catBreak = document.getElementById('fsCategoryBreakdown');
  if(catBreak) catBreak.innerHTML = Object.values(catTotals).map(c=>`
    <div style="display:flex;align-items:center;justify-content:space-between;padding:13px 22px;border-bottom:1px solid var(--border-lt)">
      <div style="display:flex;align-items:center;gap:10px">
        <span style="display:inline-block;width:11px;height:11px;border-radius:50%;background:${c.color};flex-shrink:0"></span>
        <div>
          <p style="font-size:.86rem;font-weight:700;color:var(--t700)">${c.label}</p>
          <p style="font-size:.74rem;color:var(--t400)">${c.count} payment${c.count!==1?'s':''} recorded</p>
        </div>
      </div>
      <span style="font-family:'Cormorant Garamond',serif;font-size:1.2rem;font-weight:700;color:${c.color}">${fmt(c.sum)}</span>
    </div>`).join('');

  // ── Full log ──
  allPayRows.sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));

  const renderLog = () => {
    const srch = (document.getElementById('fsSearch')?.value||'').toLowerCase();
    const catF = document.getElementById('fsCatFilter')?.value||'';
    let rows = allPayRows;
    if(srch) rows = rows.filter(r=>r.name.toLowerCase().includes(srch)||r.cat.toLowerCase().includes(srch));
    if(catF) rows = rows.filter(r=>r.catKey===catF);
    const tbody = document.getElementById('fsFullLog');
    if(!tbody) return;
    if(!rows.length){ tbody.innerHTML='<tr><td colspan="7" class="adm-empty">No transactions match your filter.</td></tr>'; return; }
    tbody.innerHTML = rows.map(r=>`<tr>
      <td>${fmtD(r.date)}</td>
      <td><strong>${r.name}</strong></td>
      <td><span class="adm-pill" style="background:${r.color}22;color:${r.color};border:1px solid ${r.color}44">${r.cat}</span></td>
      <td style="font-size:.82rem;color:var(--t400)">${r.period}</td>
      <td style="font-weight:700;color:#166534">${fmt(r.amount)}</td>
      <td><span class="adm-pill adm-pill-blue" style="font-size:.62rem">${r.type}</span></td>
      <td style="font-size:.8rem;color:var(--t400)">${r.by}</td>
    </tr>`).join('');
  };

  const srchEl = document.getElementById('fsSearch');
  const catEl  = document.getElementById('fsCatFilter');
  if(srchEl) srchEl.oninput    = renderLog;
  if(catEl)  catEl.onchange    = renderLog;
  renderLog();

  // Export
  const expBtn = document.getElementById('exportFinSummaryBtn');
  if(expBtn) expBtn.onclick = () => {
    let csv = 'Date,Member/Source,Category,Period,Amount (GHS),Type,Recorded By\n';
    allPayRows.forEach(r=>{ csv+=`"${fmtD(r.date)}","${r.name}","${r.cat}","${r.period}",${r.amount},"${r.type}","${r.by}"\n`; });
    csv += `\n"=== EXPENSES ===",,,,,\n`;
    csv += 'Date,Category,Description,Amount (GHS),Recorded By\n';
    expenses.forEach(e=>{ csv+=`"${fmtDT(e.date)}","${e.cat}","${e.note||''}",${parseFloat(e.amount)||0},"${e.recordedBy||''}"\n`; });
    csv += `\n"=== OTHER INCOME ===",,,,,\n`;
    csv += 'Date,Type,Received From,Amount (GHS),Recorded By\n';
    otherIncs.forEach(r=>{ csv+=`"${fmtDT(r.date)}","${r.type}","${r.from||''}",${parseFloat(r.amount)||0},"${r.recordedBy||''}"\n`; });
    csv += `\n"TOTAL INCOME",,,,${totalIncome.toFixed(2)},,\n`;
    csv += `"TOTAL EXPENSES",,,,${expTotal.toFixed(2)},,\n`;
    csv += `"NET BALANCE",,,,${netBalance.toFixed(2)},,\n`;
    const a=document.createElement('a');
    a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));
    a.download='SNE_FinancialSummary_'+new Date().toISOString().split('T')[0]+'.csv';
    a.click();
    toast('Financial summary exported!','success');
  };
}
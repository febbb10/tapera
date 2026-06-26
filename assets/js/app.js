/* ===== Theme tokens (kept in sync with CSS) ===== */
const COLORS = {
  teal: '#2dd4bf',
  gold: '#e8b84b',
  blue: '#3b82f6',
  green: '#34d399',
  red: '#f87171',
  grid: 'rgba(255,255,255,0.06)',
  text: '#9fb0c8'
};

/* ===== Real-time clock ===== */
function updateClock(){
  const el = document.getElementById('datetime');
  if(!el) return;
  const now = new Date();
  const opts = { day:'2-digit', month:'long', year:'numeric', hour:'2-digit', minute:'2-digit', second:'2-digit' };
  el.textContent = now.toLocaleString('id-ID', opts);
}
updateClock();
setInterval(updateClock, 1000);

/* ===== Navigation and UI feedback ===== */
const navItems = Array.from(document.querySelectorAll('.nav-item[data-section]'));
const navSections = Array.from(document.querySelectorAll('[data-nav-section]'));
let toastTimer;

function showToast(message){
  let toast = document.getElementById('appToast');
  if(!toast){
    toast = document.createElement('div');
    toast.id = 'appToast';
    toast.className = 'toast';
    document.body.appendChild(toast);
  }
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(()=>toast.classList.remove('show'), 2600);
}

function setActiveNav(sectionId){
  navItems.forEach(item=>{
    item.classList.toggle('active', item.dataset.section === sectionId);
  });
}

navItems.forEach(item=>{
  item.addEventListener('click', (e)=>{
    e.preventDefault();
    const sectionId = item.dataset.section;
    const target = document.getElementById(sectionId);
    if(!target) return;
    setActiveNav(sectionId);
    target.scrollIntoView({ behavior:'smooth', block:'start' });
    history.replaceState(null, '', '#' + sectionId);
  });
});

if(navSections.length && 'IntersectionObserver' in window){
  const observer = new IntersectionObserver((entries)=>{
    const visible = entries
      .filter(entry=>entry.isIntersecting)
      .sort((a,b)=>b.intersectionRatio - a.intersectionRatio)[0];
    if(visible) setActiveNav(visible.target.dataset.navSection);
  }, { rootMargin:'-18% 0px -62% 0px', threshold:[0.15, 0.35, 0.6] });
  navSections.forEach(section=>observer.observe(section));
}

window.addEventListener('load', ()=>{
  const initialId = location.hash.replace('#', '');
  const initialTarget = initialId ? document.getElementById(initialId) : null;
  if(initialTarget){
    setActiveNav(initialId);
    initialTarget.scrollIntoView({ block:'start' });
  }
});

document.getElementById('notificationBtn')?.addEventListener('click', ()=>{
  showToast('3 notifikasi: SLA kustodian, buffer likuiditas, dan laporan kinerja menunggu review.');
});

document.getElementById('profileBtn')?.addEventListener('click', ()=>{
  showToast('Profil Rangga A. - Fund Analyst aktif.');
});

/* ===== Editable total fund ===== */
const DEFAULT_TOTAL_DANA_T = 143.82;
const DEFAULT_PESERTA_AKTIF_JUTA = 8.74;
const DANA_SIAP_RATIO = 52.14 / DEFAULT_TOTAL_DANA_T;
const totalDanaInput = document.getElementById('totalDanaInput');
const stockInvestAmountInput = document.getElementById('stockInvest_amount');
const pesertaAktifInput = document.getElementById('pesertaAktifInput');
const simAPesertaInput = document.getElementById('simA_peserta');

function formatTrillion(value){
  return 'Rp ' + value.toLocaleString('id-ID',{maximumFractionDigits:2}) + ' T';
}

function getTotalDanaT(){
  const value = parseFloat(totalDanaInput?.value);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_TOTAL_DANA_T;
}

function getPesertaAktifJuta(){
  const value = parseFloat(pesertaAktifInput?.value);
  return Number.isFinite(value) && value >= 0 ? value : DEFAULT_PESERTA_AKTIF_JUTA;
}

function getDanaTersalurkanT(totalDana = getTotalDanaT(), pesertaAktif = getPesertaAktifJuta()){
  const pesertaFactor = DEFAULT_PESERTA_AKTIF_JUTA > 0 ? pesertaAktif / DEFAULT_PESERTA_AKTIF_JUTA : 0;
  const danaTersalurkan = totalDana * DANA_SIAP_RATIO * pesertaFactor;
  return Math.min(totalDana, Math.max(0, danaTersalurkan));
}

function syncTotalDanaUI(){
  const totalDana = getTotalDanaT();
  const danaSiap = getDanaTersalurkanT(totalDana);
  const danaTidakTersalurkan = Math.max(0, totalDana - danaSiap);
  const tidakTersalurkanPct = totalDana > 0 ? (danaTidakTersalurkan / totalDana) * 100 : 0;
  const formattedTotal = formatTrillion(totalDana);

  document.getElementById('kpiDanaSiap').textContent = formatTrillion(danaSiap);
  document.getElementById('kpiDanaTidakTersalurkan').textContent = formatTrillion(danaTidakTersalurkan);
  document.getElementById('kpiDanaTidakTersalurkanPct').textContent = tidakTersalurkanPct.toLocaleString('id-ID',{maximumFractionDigits:1}) + '%';
  document.getElementById('portfolioTotal').textContent = formattedTotal;
  document.getElementById('portfolioTotalSub').textContent = 'Total ' + formattedTotal;

  const simBDana = document.getElementById('simB_dana');
  if(simBDana && document.activeElement !== simBDana){
    simBDana.value = danaSiap.toFixed(2);
  }

  rerunVisibleTotalDanaSimulations();
}

function rerunVisibleTotalDanaSimulations(){
  if(document.getElementById('simA_output')?.classList.contains('show')) runSimA();
  if(document.getElementById('simB_output')?.classList.contains('show')) runSimB();
  if(document.getElementById('simD_output')?.classList.contains('show')) runSimD();
}

function setStoredTotalDana(){
  try{
    localStorage.setItem('taperaTotalDanaAmount', String(getTotalDanaT()));
  }catch(_err){
    return false;
  }
  return true;
}

function setStoredPesertaAktif(){
  try{
    localStorage.setItem('taperaPesertaAktifJuta', String(getPesertaAktifJuta()));
  }catch(_err){
    return false;
  }
  return true;
}

function syncInvestmentAmountFromTotalDana(){
  if(stockInvestAmountInput && document.activeElement !== stockInvestAmountInput){
    stockInvestAmountInput.value = totalDanaInput.value;
  }
}

function syncTotalDanaFromInvestment(){
  if(totalDanaInput && document.activeElement !== totalDanaInput){
    totalDanaInput.value = stockInvestAmountInput.value;
  }
  syncTotalDanaUI();
  if(document.getElementById('stockSim_output')?.classList.contains('show')){
    runStockSim();
  }
}

if(totalDanaInput){
  let storedTotalDana = NaN;
  try{
    storedTotalDana = parseFloat(localStorage.getItem('taperaTotalDanaAmount'));
  }catch(_err){
    storedTotalDana = NaN;
  }
  if(Number.isFinite(storedTotalDana) && storedTotalDana >= 0){
    totalDanaInput.value = storedTotalDana;
    if(stockInvestAmountInput) stockInvestAmountInput.value = storedTotalDana;
  }else if(stockInvestAmountInput && stockInvestAmountInput.value !== ''){
    totalDanaInput.value = stockInvestAmountInput.value;
  }
  totalDanaInput.addEventListener('input', ()=>{
    syncInvestmentAmountFromTotalDana();
    syncTotalDanaUI();
    if(document.getElementById('stockSim_output')?.classList.contains('show')){
      runStockSim();
    }
  });
  totalDanaInput.addEventListener('change', ()=>{
    if(totalDanaInput.value === '' || getTotalDanaT() < 0){
      totalDanaInput.value = DEFAULT_TOTAL_DANA_T;
    }
    syncInvestmentAmountFromTotalDana();
    syncTotalDanaUI();
    showToast(setStoredTotalDana() ? 'Total dana diperbarui.' : 'Total dana aktif untuk sesi ini.');
  });
  syncTotalDanaUI();
}

stockInvestAmountInput?.addEventListener('input', syncTotalDanaFromInvestment);
stockInvestAmountInput?.addEventListener('change', ()=>{
  if(stockInvestAmountInput.value === '' || parseFloat(stockInvestAmountInput.value) < 0){
    stockInvestAmountInput.value = 0;
  }
  syncTotalDanaFromInvestment();
  showToast(setStoredTotalDana() ? 'Total dana mengikuti jumlah investasi.' : 'Total dana aktif untuk sesi ini.');
});

function syncSimPesertaFromKpi(){
  if(simAPesertaInput && document.activeElement !== simAPesertaInput){
    simAPesertaInput.value = pesertaAktifInput.value;
  }
  syncTotalDanaUI();
}

function syncKpiPesertaFromSim(){
  if(pesertaAktifInput && document.activeElement !== pesertaAktifInput){
    pesertaAktifInput.value = simAPesertaInput.value;
  }
  syncTotalDanaUI();
}

if(pesertaAktifInput){
  let storedPesertaAktif = NaN;
  try{
    storedPesertaAktif = parseFloat(localStorage.getItem('taperaPesertaAktifJuta'));
  }catch(_err){
    storedPesertaAktif = NaN;
  }
  if(Number.isFinite(storedPesertaAktif) && storedPesertaAktif >= 0){
    pesertaAktifInput.value = storedPesertaAktif;
    if(simAPesertaInput) simAPesertaInput.value = storedPesertaAktif;
  }else if(simAPesertaInput && simAPesertaInput.value !== ''){
    pesertaAktifInput.value = simAPesertaInput.value;
  }
  pesertaAktifInput.addEventListener('input', syncSimPesertaFromKpi);
  pesertaAktifInput.addEventListener('change', ()=>{
    if(pesertaAktifInput.value === '' || getPesertaAktifJuta() < 0){
      pesertaAktifInput.value = DEFAULT_PESERTA_AKTIF_JUTA;
    }
    syncSimPesertaFromKpi();
    showToast(setStoredPesertaAktif() ? 'Peserta aktif diperbarui.' : 'Peserta aktif digunakan untuk sesi ini.');
  });
  syncSimPesertaFromKpi();
}

simAPesertaInput?.addEventListener('input', syncKpiPesertaFromSim);
simAPesertaInput?.addEventListener('change', ()=>{
  if(simAPesertaInput.value === '' || parseFloat(simAPesertaInput.value) < 0){
    simAPesertaInput.value = 0;
  }
  syncKpiPesertaFromSim();
  showToast(setStoredPesertaAktif() ? 'Peserta aktif mengikuti simulasi.' : 'Peserta aktif digunakan untuk sesi ini.');
});

/* ===== Live market panel (simulated Yahoo Finance feed) ===== */
const marketInstruments = [
  { ticker:'IHSG', full:'Indeks Harga Saham Gabungan', price:7412.5, change:0.62 },
  { ticker:'BI7DRR', full:'BI 7-Day Reverse Repo Rate', price:6.00, change:0.00 },
  { ticker:'IDR/USD', full:'Kurs Rupiah Terhadap Dolar', price:15870, change:-0.18 },
  { ticker:'ID10Y', full:'Obligasi Pemerintah 10 Tahun', price:6.85, change:-0.05 },
  { ticker:'SBN-RIT', full:'SBN Ritel Acuan', price:6.45, change:0.12 },
];

function renderMarketList(){
  const wrap = document.getElementById('marketList');
  wrap.innerHTML = marketInstruments.map(m=>{
    const up = m.change >= 0;
    return `<div class="market-row">
      <div class="market-name">
        <span class="market-ticker">${m.ticker}</span>
        <span class="market-full">${m.full}</span>
      </div>
      <div class="market-vals">
        <span class="market-price">${m.price.toLocaleString('id-ID',{maximumFractionDigits:2})}</span>
        <span class="market-change ${up?'up':'down'}"><i class="fa-solid fa-caret-${up?'up':'down'}"></i> ${up?'+':''}${m.change.toFixed(2)}%</span>
      </div>
    </div>`;
  }).join('');
}
renderMarketList();

function tickMarket(){
  marketInstruments.forEach(m=>{
    const drift = (Math.random()-0.5) * (m.price*0.0015);
    m.price = Math.max(0, m.price + drift);
    m.change = (Math.random()-0.45) * 1.2;
  });
  renderMarketList();
}
setInterval(tickMarket, 60000);
document.getElementById('refreshMarket').addEventListener('click', tickMarket);

/* ===== Portfolio donut ===== */
new Chart(document.getElementById('portfolioDonut'), {
  type:'doughnut',
  data:{
    labels:['Deposito','SBN','Sukuk','Instrumen Lainnya'],
    datasets:[{
      data:[35.2,30.1,20.3,14.4],
      backgroundColor:[COLORS.teal, COLORS.blue, COLORS.green, COLORS.gold],
      borderWidth:0,
      hoverOffset:6
    }]
  },
  options:{
    responsive:true,
    maintainAspectRatio:false,
    cutout:'72%',
    plugins:{
      legend:{ display:false },
      tooltip:{
        backgroundColor:'#101f38',
        titleColor:'#eef3fa',
        bodyColor:'#9fb0c8',
        padding:10,
        cornerRadius:8,
        callbacks:{ label:(c)=> ` ${c.label}: ${c.formattedValue}%` }
      }
    }
  }
});

/* ===== Mini performance chart ===== */
new Chart(document.getElementById('perfChart'), {
  type:'line',
  data:{
    labels:Array.from({length:30},(_,i)=>i+1),
    datasets:[{
      data:[100,100.3,100.6,100.5,100.9,101.2,101.0,101.5,101.8,101.7,102.1,102.4,102.3,102.7,103.0,102.9,103.3,103.6,103.5,103.9,104.2,104.1,104.5,104.8,104.7,105.1,105.4,105.3,105.6,105.72],
      borderColor:COLORS.teal,
      backgroundColor:'rgba(45,212,191,0.1)',
      fill:true,
      tension:0.4,
      pointRadius:0,
      borderWidth:2
    }]
  },
  options:{
    responsive:true,
    maintainAspectRatio:false,
    plugins:{ legend:{display:false}, tooltip:{enabled:false} },
    scales:{
      x:{ display:false },
      y:{ display:false }
    }
  }
});

/* ===== Simulation logic ===== */
function fmtT(v){ return formatTrillion(v); }
function fmtPct(v){ return v.toLocaleString('id-ID',{maximumFractionDigits:2}) + '%'; }

let simAChart;
function runSimA(){
  const peserta = parseFloat(document.getElementById('simA_peserta').value) || 0;
  const simpanan = parseFloat(document.getElementById('simA_simpanan').value) || 0;
  const growth = parseFloat(document.getElementById('simA_growth').value) || 0;
  const yieldRate = parseFloat(document.getElementById('simA_yield').value) || 0;

  const years = 5;
  let danaT = getTotalDanaT();
  let p = peserta;
  const series = [danaT];
  for(let y=1;y<=years;y++){
    p = p * (1 + growth/100);
    const kontribusiTahunan = (p * 1_000_000 * simpanan * 1000 * 12) / 1e12; // Rp T
    danaT = danaT * (1 + yieldRate/100) + kontribusiTahunan;
    series.push(danaT);
  }
  const danaSiap = getDanaTersalurkanT(danaT, p);

  document.getElementById('simA_total').textContent = fmtT(danaT);
  document.getElementById('simA_yield_out').textContent = fmtPct(yieldRate);
  document.getElementById('simA_siap').textContent = fmtT(danaSiap);

  const ctx = document.getElementById('simA_chart');
  if(simAChart) simAChart.destroy();
  simAChart = new Chart(ctx, {
    type:'line',
    data:{
      labels:['Saat ini','Th 1','Th 2','Th 3','Th 4','Th 5'],
      datasets:[{
        data:series,
        borderColor:COLORS.teal,
        backgroundColor:'rgba(45,212,191,0.12)',
        fill:true, tension:0.4, pointRadius:3, borderWidth:2
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:(c)=>' '+fmtT(c.parsed.y) } } },
      scales:{
        x:{ ticks:{color:COLORS.text, font:{size:10}}, grid:{display:false} },
        y:{ ticks:{color:COLORS.text, font:{size:10}, callback:(v)=>v+'T'}, grid:{color:COLORS.grid} }
      }
    }
  });

  document.getElementById('simA_output').classList.add('show');
}

function runSimB(){
  const dana = parseFloat(document.getElementById('simB_dana').value) || 0;
  const target = parseFloat(document.getElementById('simB_target').value) || 0;
  const harga = parseFloat(document.getElementById('simB_harga').value) || 1;
  const plafon = parseFloat(document.getElementById('simB_plafon').value) || 0;

  const danaDipakai = Math.min(dana, target);
  const pembiayaanPerUnitT = (harga * 1_000_000 * (plafon/100)) / 1e12; // Rp T per unit
  const jumlahRumah = pembiayaanPerUnitT > 0 ? Math.floor(danaDipakai / pembiayaanPerUnitT) : 0;
  const danaCadangan = dana - danaDipakai;
  const kebutuhanTambahan = Math.max(0, target - dana);

  document.getElementById('simB_unit').textContent = jumlahRumah.toLocaleString('id-ID') + ' Unit';
  document.getElementById('simB_cadangan').textContent = fmtT(danaCadangan);
  document.getElementById('simB_tambahan').textContent = fmtT(kebutuhanTambahan);

  document.getElementById('simB_output').classList.add('show');
}

function runSimC(){
  const biRate = parseFloat(document.getElementById('simC_birate').value) || 0;
  const deposito = parseFloat(document.getElementById('simC_deposito').value) || 0;
  const sbn = parseFloat(document.getElementById('simC_sbn').value) || 0;
  const sukuk = parseFloat(document.getElementById('simC_sukuk').value) || 0;

  const sensitivitasDeposito = 0.85;
  const sensitivitasSBN = -0.4;
  const sensitivitasSukuk = -0.3;

  const dampakReturn = biRate * (
    (deposito/100)*sensitivitasDeposito +
    (sbn/100)*sensitivitasSBN +
    (sukuk/100)*sensitivitasSukuk
  );
  const dampakLikuiditas = biRate > 0 ? (deposito/100) * biRate * 0.6 : (deposito/100) * biRate * 0.6;
  const dampakTarget = -dampakReturn * 4.5;

  document.getElementById('simC_return').textContent = (dampakReturn>=0?'+':'') + fmtPct(dampakReturn);
  document.getElementById('simC_likuiditas').textContent = (dampakLikuiditas>=0?'+':'') + fmtPct(dampakLikuiditas);
  document.getElementById('simC_target').textContent = (dampakTarget>=0?'+':'') + fmtT(dampakTarget);

  document.getElementById('simC_output').classList.add('show');
}

function runSimD(){
  const krisis = parseFloat(document.getElementById('simD_krisis').value) || 0;
  const def = parseFloat(document.getElementById('simD_default').value) || 0;
  const nab = parseFloat(document.getElementById('simD_nab').value) || 0;

  const totalDana = getTotalDanaT();
  const eksposurPasar = totalDana * 0.144; // instrumen lainnya/non fixed-income
  const eksposurObligasi = totalDana * 0.503; // SBN + Sukuk

  const kerugianPasar = eksposurPasar * (krisis/100);
  const kerugianDefault = eksposurObligasi * (def/100);
  const kerugianNAB = totalDana * (nab/100) * 0.352; // proporsi sensitif NAB (deposito-linked funds)
  const potensiKerugian = kerugianPasar + kerugianDefault + kerugianNAB;

  const varValue = potensiKerugian * 1.65; // VaR 95% multiplier ilustratif

  let mitigasi = 'Pertahankan rasio likuiditas minimum dan diversifikasi instrumen.';
  if(potensiKerugian > totalDana*0.05){
    mitigasi = 'Lakukan rebalancing ke instrumen rendah risiko & tingkatkan cadangan likuiditas.';
  }
  if(def > 3){
    mitigasi = 'Kurangi eksposur obligasi korporasi, alihkan ke SBN pemerintah.';
  }

  document.getElementById('simD_loss').textContent = fmtT(potensiKerugian);
  document.getElementById('simD_var').textContent = fmtT(varValue);
  document.getElementById('simD_mitigasi').textContent = mitigasi;

  document.getElementById('simD_output').classList.add('show');
}

document.querySelectorAll('.btn-run').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const target = btn.dataset.target;
    if(target==='A') runSimA();
    if(target==='B') runSimB();
    if(target==='C') runSimC();
    if(target==='D') runSimD();
  });
});

/* ===== Operational feature actions ===== */
document.getElementById('custodianSyncBtn')?.addEventListener('click', ()=>{
  const status = document.getElementById('custodianSyncStatus');
  if(status) status.textContent = 'Sinkronisasi selesai pada ' + new Date().toLocaleTimeString('id-ID', { hour:'2-digit', minute:'2-digit' }) + ' WIB.';
  showToast('Data bank kustodian berhasil disinkronkan.');
});

function getReportMessage(action){
  const totalDana = formatTrillion(getTotalDanaT());
  const messages = {
    portfolio:`Laporan Portofolio dibuat: total AUM ${totalDana} dengan diversifikasi deposito, SBN, sukuk, dan instrumen lainnya.`,
    performance:'Laporan Kinerja dibuat: return YTD 5,72%, volatilitas 1Y 2,14%, Sharpe Ratio 1,24.',
    export:'Ekspor data disiapkan dalam format CSV. Dataset mencakup KPI, pasar, simulasi, portofolio, dan kinerja.',
    notification:'Pengaturan notifikasi dibuka. Preferensi risiko dan frekuensi ringkasan bisa disimpan di bagian Pengaturan.'
  };
  return messages[action] || 'Aksi laporan diproses.';
}

document.querySelectorAll('[data-report-action]').forEach(btn=>{
  btn.addEventListener('click', ()=>{
    const action = btn.dataset.reportAction;
    const message = getReportMessage(action);
    const output = document.getElementById('reportOutput');
    if(output) output.innerHTML = `<span class="report-status">${message}</span>`;
    showToast(message);

    if(action === 'notification'){
      const settings = document.getElementById('pengaturan');
      if(settings){
        setActiveNav('pengaturan');
        settings.scrollIntoView({ behavior:'smooth', block:'start' });
      }
    }
  });
});

const settingsForm = document.getElementById('settingsForm');
const settingsStatus = document.getElementById('settingsStatus');

function readStoredSettings(){
  try{
    return JSON.parse(localStorage.getItem('taperaSettings')) || null;
  }catch(_err){
    return null;
  }
}

function saveSettings(settings){
  try{
    localStorage.setItem('taperaSettings', JSON.stringify(settings));
  }catch(_err){
    return false;
  }
  return true;
}

function applyStoredSettings(){
  const settings = readStoredSettings();
  if(!settings || !settingsForm) return;
  document.getElementById('settingYield').value = settings.yieldTarget;
  document.getElementById('settingVar').value = settings.varLimit;
  document.getElementById('settingFrequency').value = settings.frequency;
  document.getElementById('settingAlerts').checked = settings.alerts;
  if(settingsStatus){
    settingsStatus.textContent = `Target ${settings.yieldTarget}% | VaR ${settings.varLimit}% | Ringkasan ${settings.frequency}`;
  }
}

settingsForm?.addEventListener('submit', (e)=>{
  e.preventDefault();
  const settings = {
    yieldTarget: parseFloat(document.getElementById('settingYield').value) || 0,
    varLimit: parseFloat(document.getElementById('settingVar').value) || 0,
    frequency: document.getElementById('settingFrequency').value,
    alerts: document.getElementById('settingAlerts').checked
  };
  const saved = saveSettings(settings);
  if(settingsStatus){
    settingsStatus.textContent = `Target ${settings.yieldTarget}% | VaR ${settings.varLimit}% | Ringkasan ${settings.frequency}`;
  }
  showToast(saved ? 'Pengaturan berhasil disimpan.' : 'Pengaturan aktif untuk sesi ini.');
});

applyStoredSettings();

/* ===== Simulasi Investasi Saham (pemilihan saham gaya Yahoo Finance) ===== */
const stockUniverse = [
  { ticker:'BBRI.JK', name:'Bank Rakyat Indonesia Tbk', price:4850, change:0.83,  revenue:78.7, cost:48.3, profit:30.4 },
  { ticker:'BBCA.JK', name:'Bank Central Asia Tbk',     price:9925, change:0.51,  revenue:62.5, cost:32.1, profit:30.4 },
  { ticker:'BMRI.JK', name:'Bank Mandiri Tbk',          price:6175, change:-0.32, revenue:81.2, cost:53.6, profit:27.6 },
  { ticker:'BBNI.JK', name:'Bank Negara Indonesia Tbk', price:4760, change:0.42,  revenue:48.9, cost:34.0, profit:14.9 },
  { ticker:'TLKM.JK', name:'Telkom Indonesia Tbk',      price:3010, change:-0.66, revenue:149.2,cost:104.5,profit:24.6 },
  { ticker:'ASII.JK', name:'Astra International Tbk',   price:5025, change:0.20,  revenue:300.1,cost:255.8,profit:32.0 },
  { ticker:'UNVR.JK', name:'Unilever Indonesia Tbk',    price:3450, change:-0.14, revenue:38.6, cost:31.2, profit:5.4 },
  { ticker:'ANTM.JK', name:'Aneka Tambang Tbk',         price:2120, change:1.92,  revenue:45.8, cost:36.1, profit:8.2 },
];

const stockPicker = document.getElementById('stockPicker');
stockPicker.innerHTML = stockUniverse.map(s=>`<option value="${s.ticker}">${s.ticker} &mdash; ${s.name}</option>`).join('');

function fmtRpJuta(v){ return 'Rp ' + v.toLocaleString('id-ID',{maximumFractionDigits:0}) + ' Jt'; }
function fmtT2(v){ return 'Rp ' + v.toLocaleString('id-ID',{maximumFractionDigits:1}) + ' T'; }

let stockFundChart, stockSimChart;

function getSelectedStock(){
  return stockUniverse.find(s=>s.ticker === stockPicker.value) || stockUniverse[0];
}

function renderStockQuote(stock){
  const up = stock.change >= 0;
  document.getElementById('stockPrice').textContent = 'Rp ' + stock.price.toLocaleString('id-ID');
  const changeEl = document.getElementById('stockChange');
  changeEl.textContent = (up?'▲ +':'▼ ') + stock.change.toFixed(2) + '%';
  changeEl.className = 'stock-change ' + (up?'up':'down');
  changeEl.innerHTML = `<i class="fa-solid fa-caret-${up?'up':'down'}"></i> ${up?'+':''}${stock.change.toFixed(2)}%`;
  document.getElementById('stockMeta').textContent = stock.name + ' · ' + stock.ticker;
  document.getElementById('stockMeta').textContent = stock.name + ' - ' + stock.ticker;
}

function renderFundamentals(stock){
  const margin = (stock.profit / stock.revenue) * 100;
  const costRatio = (stock.cost / stock.revenue) * 100;
  document.getElementById('fundRevenue').textContent = fmtT2(stock.revenue);
  document.getElementById('fundRevenueGrowth').textContent = 'Pendapatan tahunan (TTM)';
  document.getElementById('fundCost').textContent = fmtT2(stock.cost);
  document.getElementById('fundCostRatio').textContent = 'Cost/Revenue: ' + costRatio.toFixed(1) + '%';
  document.getElementById('fundProfit').textContent = fmtT2(stock.profit);
  document.getElementById('fundMargin').textContent = 'Margin: ' + margin.toFixed(1) + '%';

  const ctx = document.getElementById('stockFundChart');
  if(stockFundChart) stockFundChart.destroy();
  stockFundChart = new Chart(ctx, {
    type:'bar',
    data:{
      labels:['Revenue','Cost','Profit'],
      datasets:[{
        data:[stock.revenue, stock.cost, stock.profit],
        backgroundColor:[COLORS.blue, COLORS.red, COLORS.teal],
        borderRadius:6,
        maxBarThickness:46
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:(c)=>' '+fmtT2(c.parsed.y) } } },
      scales:{
        x:{ ticks:{color:COLORS.text, font:{size:11}}, grid:{display:false} },
        y:{ ticks:{color:COLORS.text, font:{size:10}, callback:(v)=>v+'T'}, grid:{color:COLORS.grid} }
      }
    }
  });
}

function updateStockPanel(){
  const stock = getSelectedStock();
  renderStockQuote(stock);
  renderFundamentals(stock);
  document.getElementById('stockSim_output').classList.remove('show');
}

stockPicker.addEventListener('change', updateStockPanel);
updateStockPanel();

function runStockSim(){
  const stock = getSelectedStock();
  const amountJuta = parseFloat(document.getElementById('stockInvest_amount').value) || 0;
  const horizon = parseInt(document.getElementById('stockInvest_horizon').value) || 1;
  const growth = parseFloat(document.getElementById('stockInvest_growth').value) || 0;
  const riskFactor = parseFloat(document.getElementById('stockInvest_risk').value) || 1;

  const marginNow = stock.profit / stock.revenue;
  const series = [amountJuta];
  let value = amountJuta;
  for(let y=1;y<=horizon;y++){
    const annualReturn = (marginNow * growth/100) * riskFactor + (growth/100)*0.5;
    value = value * (1 + annualReturn);
    series.push(value);
  }
  const profit = value - amountJuta;
  const roi = (profit / amountJuta) * 100;

  document.getElementById('stockSim_value').textContent = fmtRpJuta(value);
  document.getElementById('stockSim_profit').textContent = fmtRpJuta(profit);
  document.getElementById('stockSim_roi').textContent = (roi>=0?'+':'') + roi.toFixed(2) + '%';

  const ctx = document.getElementById('stockSimChart');
  if(stockSimChart) stockSimChart.destroy();
  const labels = ['Saat ini']; for(let y=1;y<=horizon;y++) labels.push('Th '+y);
  stockSimChart = new Chart(ctx, {
    type:'line',
    data:{
      labels,
      datasets:[{
        data:series,
        borderColor:COLORS.gold,
        backgroundColor:'rgba(232,184,75,0.12)',
        fill:true, tension:0.4, pointRadius:3, borderWidth:2
      }]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      plugins:{ legend:{display:false}, tooltip:{ callbacks:{ label:(c)=>' '+fmtRpJuta(c.parsed.y) } } },
      scales:{
        x:{ ticks:{color:COLORS.text, font:{size:10}}, grid:{display:false} },
        y:{ ticks:{color:COLORS.text, font:{size:10}, callback:(v)=>v+'Jt'}, grid:{color:COLORS.grid} }
      }
    }
  });

  document.getElementById('stockSim_output').classList.add('show');
}

document.getElementById('runStockSim').addEventListener('click', runStockSim);

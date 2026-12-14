const machines = [
  { id: 'NO.1', type: 'washer', name: 'เครื่องซักผ้า 10 kg', status: 'available', basePrice: 40, baseMinutes: 40, timeLeft: 0 },
  { id: 'NO.2', type: 'washer', name: 'เครื่องซักผ้า 10 kg', status: 'busy', basePrice: 40, baseMinutes: 40, timeLeft: 18 },
  { id: 'NO.3', type: 'washer', name: 'เครื่องซักผ้า 14 kg', status: 'available', basePrice: 50, baseMinutes: 45, timeLeft: 0 },
  { id: 'NO.4', type: 'washer', name: 'เครื่องซักผ้า 14 kg', status: 'busy', basePrice: 50, baseMinutes: 45, timeLeft: 32 },
  { id: 'NO.5', type: 'washer', name: 'เครื่องซักผ้า 18 kg', status: 'available', basePrice: 70, baseMinutes: 50, timeLeft: 0 },
  { id: 'DRY.1', type: 'dryer', name: 'เครื่องอบผ้า 15 kg', status: 'available', basePrice: 40, baseMinutes: 30, timeLeft: 0 },
  { id: 'DRY.2', type: 'dryer', name: 'เครื่องอบผ้า 15 kg', status: 'busy', basePrice: 40, baseMinutes: 30, timeLeft: 12 },
  { id: 'DRY.3', type: 'dryer', name: 'เครื่องอบผ้า 20 kg', status: 'available', basePrice: 60, baseMinutes: 30, timeLeft: 0 },
];

const washerPrograms = [
  { id: 'normal', label: 'ซักปกติ', addPrice: 0, addMins: 0 },
  { id: 'deep', label: 'ซักสะอาดล้ำลึก', addPrice: 10, addMins: 10 },
  { id: 'quick', label: 'ซักด่วน', addPrice: 0, addMins: -10 },
  { id: 'delicate', label: 'ถนอมผ้า', addPrice: 10, addMins: 5 },
];

const dryerPrograms = [
  { id: 'dry_std', label: 'อบแห้งมาตรฐาน', addPrice: 0, addMins: 0 },
  { id: 'dry_heavy', label: 'อบผ้าหนา / ผ้านวม', addPrice: 10, addMins: 15 },
];

let currentFilter = 'all';
let selectedMachine = null;
let loadConfirmed = false;
let selectedProgram = null;
let tempSurcharge = 0;
let selectedTempName = 'เย็น / ต่ำ';
let extraMinutes = 0;

let activeJob = null; // { machineId, machineName, totalMinutes, remainingSeconds, notifyEnabled, completed }
let jobInterval = null;
let paymentInterval = null;
let html5QrScanner = null;

function navigateTo(viewId) {
  document.querySelectorAll('.page-view').forEach((el) => el.classList.remove('active'));
  const target = document.getElementById(viewId);
  if (target) target.classList.add('active');
  lucide.createIcons();
}

function updateSummaryCounts() {
  const washers = machines.filter((m) => m.type === 'washer');
  const dryers = machines.filter((m) => m.type === 'dryer');
  const availWashers = washers.filter((m) => m.status === 'available').length;
  const availDryers = dryers.filter((m) => m.status === 'available').length;

  document.getElementById('home-avail-washers').textContent = `${availWashers} / ${washers.length}`;
  document.getElementById('home-avail-dryers').textContent = `${availDryers} / ${dryers.length}`;
}

function setFilter(filterKey, btnEl) {
  currentFilter = filterKey;
  document.querySelectorAll('.filter-chip').forEach((btn) => {
    btn.classList.remove('bg-blue-600', 'text-white', 'shadow-sm');
    btn.classList.add('bg-white', 'text-slate-600', 'border', 'border-slate-200');
  });
  btnEl.classList.remove('bg-white', 'text-slate-600', 'border', 'border-slate-200');
  btnEl.classList.add('bg-blue-600', 'text-white', 'shadow-sm');
  renderMachineList();
}

function renderMachineList() {
  updateSummaryCounts();
  const listEl = document.getElementById('machine-list');
  listEl.innerHTML = '';

  const filtered = machines.filter((m) => {
    if (currentFilter === 'available') return m.status === 'available';
    if (currentFilter === 'washer') return m.type === 'washer';
    if (currentFilter === 'dryer') return m.type === 'dryer';
    return true;
  });

  filtered.forEach((m) => {
    const isAvail = m.status === 'available';
    const isWasher = m.type === 'washer';
    const progressPct = isAvail ? 0 : Math.min(100, Math.max(5, Math.round(((m.baseMinutes - m.timeLeft) / m.baseMinutes) * 100)));

    const card = document.createElement('div');
    card.className = `bg-white p-4 rounded-2xl border ${isAvail ? 'border-slate-200/80' : 'border-slate-100 bg-slate-50/80'} shadow-sm transition`;

    card.innerHTML = `
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-12 h-12 rounded-xl flex items-center justify-center ${isAvail ? (isWasher ? 'bg-blue-50 text-blue-600' : 'bg-amber-50 text-amber-600') : 'bg-slate-200/70 text-slate-400'}">
            <i data-lucide="${isWasher ? 'washing-machine' : 'wind'}" class="w-6 h-6"></i>
          </div>
          <div>
            <div class="flex items-center gap-2">
              <span class="font-bold text-slate-800 text-sm">${m.id}</span>
              <span class="text-[11px] px-2 py-0.5 rounded-full font-medium ${isAvail ? 'bg-emerald-100 text-emerald-700' : 'bg-rose-100 text-rose-600'}">
                ${isAvail ? '● ว่าง' : '● กำลังทำงาน'}
              </span>
            </div>
            <p class="text-xs text-slate-500 mt-0.5">${m.name} • เริ่มต้น ฿${m.basePrice}</p>
          </div>
        </div>
        ${isAvail
          ? `<button onclick="openSetupForMachine('${m.id}')" class="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium rounded-xl transition">ใช้งาน</button>`
          : `<span class="text-xs font-bold text-slate-700 whitespace-nowrap">เหลือ ${m.timeLeft} น.</span>`
        }
      </div>
      ${!isAvail ? `
        <div class="mt-3 pt-2.5 border-t border-slate-100">
          <div class="flex justify-between text-[11px] text-slate-400 mb-1">
            <span>กำลังทำงาน...</span>
            <span>${progressPct}%</span>
          </div>
          <div class="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div class="h-full bg-amber-500 rounded-full" style="width:${progressPct}%"></div>
          </div>
        </div>
      ` : ''}
    `;
    listEl.appendChild(card);
  });

  lucide.createIcons();
}

async function openScannerView() {
  navigateTo('view-scanner');
  const statusEl = document.getElementById('camera-status');
  statusEl.textContent = 'กำลังขอสิทธิ์เข้าถึงกล้อง...';

  if (typeof Html5Qrcode === 'undefined') {
    statusEl.textContent = 'ไม่พบไลบรารีกล้อง สามารถกดปุ่มจำลองด้านล่างเพื่อทดสอบได้ครับ';
    return;
  }

  try {
    if (!html5QrScanner) {
      html5QrScanner = new Html5Qrcode('qr-reader');
    }
    await html5QrScanner.start(
      { facingMode: 'environment' },
      { fps: 10, qrbox: { width: 180, height: 180 } },
      (decodedText) => {
        const matched = machines.find((m) => decodedText.toUpperCase().includes(m.id));
        handleScannedCode(matched ? matched.id : decodedText.trim());
      },
      () => {}
    );
    statusEl.textContent = 'พร้อมสแกน QR Code';
  } catch (err) {
    statusEl.textContent = 'ไม่สามารถเปิดกล้องได้บนอุปกรณ์นี้ กดปุ่มจำลองด้านล่างเพื่อทดสอบได้เลยครับ';
  }
}

async function stopScanner() {
  if (html5QrScanner && html5QrScanner.isScanning) {
    try {
      await html5QrScanner.stop();
    } catch (e) {}
  }
}

async function closeScannerAndGoHome() {
  await stopScanner();
  navigateTo('view-home');
}

async function handleScannedCode(codeText) {
  await stopScanner();
  const machine = machines.find((m) => m.id === codeText) || machines.find((m) => m.status === 'available');
  if (!machine) return;
  if (machine.status !== 'available') {
    alert(`เครื่อง ${machine.id} กำลังทำงานอยู่ครับ`);
    navigateTo('view-home');
    return;
  }
  openSetupForMachine(machine.id);
}

function openSetupForMachine(machineId) {
  const found = machines.find((m) => m.id === machineId);
  if (!found) return;

  selectedMachine = found;
  loadConfirmed = false;
  tempSurcharge = 0;
  selectedTempName = 'เย็น / ต่ำ';
  extraMinutes = 0;

  const programs = found.type === 'washer' ? washerPrograms : dryerPrograms;
  selectedProgram = programs[0];

  document.getElementById('setup-machine-id').textContent = found.id;
  document.getElementById('setup-machine-name').textContent = found.name;

  const btnLoad = document.getElementById('btn-confirm-load');
  btnLoad.className = 'w-28 h-28 mx-auto rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-sm shadow-lg shadow-blue-500/30 flex flex-col items-center justify-center gap-1 transition';
  document.getElementById('confirm-load-label').innerHTML = 'กดยืนยัน<br/>ใส่ผ้าแล้ว';
  document.getElementById('load-status-hint').textContent = 'กรุณากดปุ่มด้านบนเพื่อปลดล็อกการเลือกโปรแกรม';

  const panel = document.getElementById('program-panel');
  panel.classList.add('opacity-50', 'pointer-events-none');

  const progContainer = document.getElementById('program-options');
  progContainer.innerHTML = '';
  programs.forEach((p, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `prog-btn p-2.5 rounded-xl text-left border text-xs transition ${idx === 0 ? 'border-blue-600 bg-blue-50 text-blue-700 font-semibold' : 'border-slate-200 bg-white text-slate-600'}`;
    btn.innerHTML = `<div>${p.label}</div><div class="text-[10px] opacity-75">${p.addPrice > 0 ? `+฿${p.addPrice}` : 'ราคาฐาน'}</div>`;
    btn.onclick = () => {
      selectedProgram = p;
      document.querySelectorAll('.prog-btn').forEach((b) => {
        b.className = 'prog-btn p-2.5 rounded-xl text-left border text-xs transition border-slate-200 bg-white text-slate-600';
      });
      btn.className = 'prog-btn p-2.5 rounded-xl text-left border text-xs transition border-blue-600 bg-blue-50 text-blue-700 font-semibold';
      recalculateTotal();
    };
    progContainer.appendChild(btn);
  });

  document.querySelectorAll('.temp-btn').forEach((tb, idx) => {
    tb.className = idx === 0
      ? 'temp-btn py-2 rounded-xl text-xs font-medium border border-blue-600 bg-blue-50 text-blue-700'
      : 'temp-btn py-2 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-600';
  });

  document.getElementById('extra-mins-display').textContent = '+0 น.';
  recalculateTotal();
  updatePayButtonState();
  navigateTo('view-setup');
}

function toggleLoadConfirmed() {
  loadConfirmed = !loadConfirmed;
  const btnLoad = document.getElementById('btn-confirm-load');
  const panel = document.getElementById('program-panel');
  const hint = document.getElementById('load-status-hint');

  if (loadConfirmed) {
    btnLoad.className = 'w-28 h-28 mx-auto rounded-full bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white font-semibold text-sm shadow-lg shadow-emerald-500/30 flex flex-col items-center justify-center gap-1 transition';
    document.getElementById('confirm-load-label').innerHTML = 'ยืนยันแล้ว<br/>ปิดฝาเรียบร้อย';
    hint.textContent = 'ปลดล็อกการเลือกโปรแกรมแล้ว';
    panel.classList.remove('opacity-50', 'pointer-events-none');
  } else {
    btnLoad.className = 'w-28 h-28 mx-auto rounded-full bg-blue-600 hover:bg-blue-700 active:scale-95 text-white font-semibold text-sm shadow-lg shadow-blue-500/30 flex flex-col items-center justify-center gap-1 transition';
    document.getElementById('confirm-load-label').innerHTML = 'กดยืนยัน<br/>ใส่ผ้าแล้ว';
    hint.textContent = 'กรุณากดปุ่มด้านบนเพื่อปลดล็อกการเลือกโปรแกรม';
    panel.classList.add('opacity-50', 'pointer-events-none');
  }

  updatePayButtonState();
  lucide.createIcons();
}

function selectTemp(tempName, surcharge, btnEl) {
  selectedTempName = tempName;
  tempSurcharge = surcharge;
  document.querySelectorAll('.temp-btn').forEach((b) => {
    b.className = 'temp-btn py-2 rounded-xl text-xs font-medium border border-slate-200 bg-white text-slate-600';
  });
  btnEl.className = 'temp-btn py-2 rounded-xl text-xs font-medium border border-blue-600 bg-blue-50 text-blue-700';
  recalculateTotal();
}

function changeExtraMinutes(delta) {
  extraMinutes = Math.max(0, Math.min(60, extraMinutes + delta));
  document.getElementById('extra-mins-display').textContent = `+${extraMinutes} น.`;
  recalculateTotal();
}

function getCalculatedPrice() {
  if (!selectedMachine || !selectedProgram) return 0;
  const extraPrice = (extraMinutes / 10) * 10;
  return selectedMachine.basePrice + selectedProgram.addPrice + tempSurcharge + extraPrice;
}

function recalculateTotal() {
  document.getElementById('total-price-display').textContent = `฿${getCalculatedPrice()}`;
}

function updatePayButtonState() {
  const btnPay = document.getElementById('btn-go-payment');
  if (loadConfirmed) {
    btnPay.disabled = false;
    btnPay.className = 'px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold shadow-sm transition';
  } else {
    btnPay.disabled = true;
    btnPay.className = 'px-6 py-3 rounded-xl bg-slate-300 text-white text-sm font-semibold cursor-not-allowed transition';
  }
}

function goToPayment() {
  if (!loadConfirmed || !selectedMachine) return;
  const total = getCalculatedPrice();
  document.getElementById('qr-machine-label').textContent = `เครื่อง ${selectedMachine.id} • ${selectedProgram.label}`;
  document.getElementById('payment-amount').textContent = `฿${total}`;

  let secondsLeft = 180;
  clearInterval(paymentInterval);
  const renderTimer = () => {
    const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const secs = String(secondsLeft % 60).padStart(2, '0');
    document.getElementById('payment-timer').textContent = `${mins}:${secs}`;
  };
  renderTimer();

  paymentInterval = setInterval(() => {
    secondsLeft -= 1;
    if (secondsLeft <= 0) {
      clearInterval(paymentInterval);
      alert('หมดเวลาชำระเงิน กรุณาทำรายการใหม่ครับ');
      navigateTo('view-setup');
      return;
    }
    renderTimer();
  }, 1000);

  navigateTo('view-payment');
}

function completePayment() {
  clearInterval(paymentInterval);
  if (!selectedMachine) return;

  const totalMins = Math.max(10, selectedMachine.baseMinutes + (selectedProgram ? selectedProgram.addMins : 0) + extraMinutes);
  selectedMachine.status = 'busy';
  selectedMachine.timeLeft = totalMins;

  activeJob = {
    machineId: selectedMachine.id,
    machineName: selectedMachine.name,
    programLabel: selectedProgram ? selectedProgram.label : 'มาตรฐาน',
    totalMinutes: totalMins,
    remainingSeconds: totalMins * 60,
    notifyEnabled: true,
    completed: false,
  };

  startActiveJobTimer();
  renderMachineList();
  openStatusView();
}

function startActiveJobTimer() {
  clearInterval(jobInterval);
  jobInterval = setInterval(() => {
    if (!activeJob || activeJob.completed) return;
    activeJob.remainingSeconds -= 1;
    activeJob.remainingSeconds = Math.max(0, activeJob.remainingSeconds);

    const mObj = machines.find((m) => m.id === activeJob.machineId);
    if (mObj) {
      mObj.timeLeft = Math.ceil(activeJob.remainingSeconds / 60);
    }

    if (activeJob.remainingSeconds === 0) {
      finishActiveJob();
    } else if (document.getElementById('view-status').classList.contains('active')) {
      renderStatusView();
    }
  }, 1000);
}

function finishActiveJob() {
  if (!activeJob) return;
  activeJob.completed = true;
  clearInterval(jobInterval);

  const mObj = machines.find((m) => m.id === activeJob.machineId);
  if (mObj) {
    mObj.status = 'available';
    mObj.timeLeft = 0;
  }

  renderMachineList();
  renderStatusView();

  if (activeJob.notifyEnabled) {
    document.getElementById('notif-dot').classList.remove('hidden');
    document.getElementById('done-modal-desc').textContent = `เครื่อง ${activeJob.machineId} (${activeJob.machineName}) ทำงานเสร็จเรียบร้อยแล้วครับ`;
    document.getElementById('done-modal').classList.remove('hidden');
    lucide.createIcons();
  }
}

function dismissDoneModal() {
  document.getElementById('done-modal').classList.add('hidden');
}

function fastForwardJob() {
  if (!activeJob || activeJob.completed) return;
  activeJob.remainingSeconds = 0;
  finishActiveJob();
}

function toggleNotifySwitch() {
  if (!activeJob) return;
  activeJob.notifyEnabled = !activeJob.notifyEnabled;
  renderStatusView();
}

function openStatusView() {
  renderStatusView();
  navigateTo('view-status');
}

function renderStatusView() {
  const container = document.getElementById('active-job-content');
  if (!activeJob) {
    container.innerHTML = `
      <div class="bg-white rounded-2xl p-8 border border-slate-200 text-center mt-6">
        <i data-lucide="inbox" class="w-10 h-10 text-slate-400 mx-auto mb-2"></i>
        <p class="text-sm font-semibold text-slate-700">ยังไม่มีรายการที่กำลังทำงาน</p>
        <p class="text-xs text-slate-400 mt-1">สแกน QR Code ที่ตัวเครื่องเพื่อเริ่มซักหรืออบผ้าได้เลยครับ</p>
      </div>
    `;
    lucide.createIcons();
    return;
  }

  const mins = String(Math.floor(activeJob.remainingSeconds / 60)).padStart(2, '0');
  const secs = String(activeJob.remainingSeconds % 60).padStart(2, '0');

  container.innerHTML = `
    <div class="bg-white rounded-3xl p-6 border border-slate-200 text-center shadow-sm">
      <span class="text-xs font-semibold px-3 py-1 rounded-full ${activeJob.completed ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-50 text-blue-700'}">
        ${activeJob.completed ? 'เสร็จสิ้นแล้ว' : 'กำลังทำงาน'}
      </span>
      <h3 class="text-base font-bold text-slate-800 mt-3">${activeJob.machineId} • ${activeJob.machineName}</h3>
      <p class="text-xs text-slate-500">โปรแกรม: ${activeJob.programLabel}</p>

      <div class="my-6">
        <div class="text-4xl font-bold text-slate-900 tracking-wider">${mins}:${secs}</div>
        <div class="text-xs text-slate-400 mt-1">นาที : วินาที</div>
      </div>

      <div class="flex items-center justify-between bg-slate-50 p-3.5 rounded-2xl border border-slate-200/80 text-left">
        <div>
          <p class="text-xs font-semibold text-slate-700">แจ้งเตือนเมื่อผ้าเสร็จ</p>
          <p class="text-[11px] text-slate-400">${activeJob.notifyEnabled ? 'เปิดการแจ้งเตือนไว้' : 'ปิดการแจ้งเตือน'}</p>
        </div>
        <button onclick="toggleNotifySwitch()" class="px-3 py-1.5 rounded-xl text-xs font-semibold ${activeJob.notifyEnabled ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}">
          ${activeJob.notifyEnabled ? 'เปิดอยู่' : 'ปิดอยู่'}
        </button>
      </div>

      ${!activeJob.completed ? `
        <button onclick="fastForwardJob()" class="mt-4 w-full py-2.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-800 text-xs font-semibold transition">
          เร่งเวลาทดสอบแจ้งเตือนว่าซักเสร็จ
        </button>
      ` : ''}
    </div>
  `;
  lucide.createIcons();
}

document.addEventListener('DOMContentLoaded', () => {
  renderMachineList();
  lucide.createIcons();
});
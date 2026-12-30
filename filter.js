    const firSlider = document.getElementById('fir-slider');
    const firArchBadge = document.getElementById('fir-arch-badge');
    const firLeVal = document.getElementById('fir-le-val');
    const firLeBar = document.getElementById('fir-le-bar');
    const firTpVal = document.getElementById('fir-tp-val');
    const firTpBar = document.getElementById('fir-tp-bar');
    const firCps = document.getElementById('fir-cps');
    const firOverhead = document.getElementById('fir-overhead');
    const firGain = document.getElementById('fir-gain');
    const firRec = document.getElementById('fir-recommendation');

    const SERIAL_LE = 2801;
    const PARALLEL_LE = 15197;

    function updateFirExplorer(val) {
      const t = val / 100; // 0 = serial, 1 = parallel
      const le = Math.round(SERIAL_LE + (PARALLEL_LE - SERIAL_LE) * t);
      const samplesPer64 = 1 + (64 - 1) * t;
      const cyclesPerSample = 64 / samplesPer64;
      const overhead = le / SERIAL_LE;

      firLeVal.textContent = `${le.toLocaleString()} LEs`;
      firLeBar.style.width = `${(le / PARALLEL_LE) * 100}%`;
      firTpVal.textContent = `${samplesPer64.toFixed(1)} samples / 64 cyc`;
      firTpBar.style.width = `${(samplesPer64 / 64) * 100}%`;
      firCps.textContent = `${cyclesPerSample.toFixed(1)} cycle${cyclesPerSample > 1.1 ? 's' : ''}`;
      firOverhead.textContent = `${overhead.toFixed(2)}×`;
      firGain.textContent = `${samplesPer64.toFixed(1)}×`;

      if (t === 0) {
        firArchBadge.textContent = 'Serial FIR';
        firArchBadge.className = 'px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30';
        firRec.innerHTML = `<strong class="text-emerald-400">Area-Constrained Fit:</strong> The serial 64-tap FIR matches our Quartus synthesis result of <span class="font-mono text-white">2,801 LEs</span>, ideal for tight FPGA budgets where 1 sample per 64 cycles meets the signal rate.`;
      } else if (t === 1) {
        firArchBadge.textContent = 'Parallel FIR';
        firArchBadge.className = 'px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-sky-500/15 text-sky-400 border border-sky-500/30';
        firRec.innerHTML = `<strong class="text-sky-400">Maximum Throughput Fit:</strong> The parallel 64-tap architecture (<span class="font-mono text-white">15,197 LEs</span>) outputs a filtered sample every single clock cycle — a 64× speedup over the serial baseline at <span class="font-mono text-white">5.43×</span> area cost.`;
      } else {
        firArchBadge.textContent = 'Interpolated estimate';
        firArchBadge.className = 'px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-slate-700 text-slate-200 border border-slate-600';
        firRec.innerHTML = `<strong class="text-slate-200">Intermediate Design Point:</strong> Interpolated between our synthesized Serial (2,801 LE) and Parallel (15,197 LE) endpoints. Hardware folding lets you balance multiplier reuse against sample rate.`;
      }
    }

    firSlider.addEventListener('input', (e) => updateFirExplorer(Number(e.target.value)));
    document.getElementById('btn-fir-serial').addEventListener('click', () => {
      firSlider.value = 0;
      updateFirExplorer(0);
    });
    document.getElementById('btn-fir-parallel').addEventListener('click', () => {
      firSlider.value = 100;
      updateFirExplorer(100);
    });

    updateFirExplorer(100);

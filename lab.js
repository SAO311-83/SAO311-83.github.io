
    const NUM_PES = 136;
    
    let peValues = [];
    let isSimulating = false;

    const peGridEl = document.getElementById('pe-grid');
    const sparsityPctEl = document.getElementById('sparsity-pct');
    const serialLatEl = document.getElementById('metric-serial-lat');
    const zeroSkipLatEl = document.getElementById('metric-zeroskip-lat');
    const skippedOpsEl = document.getElementById('metric-skipped-ops');
    const speedupEl = document.getElementById('metric-speedup');
    const barSerialLabel = document.getElementById('bar-serial-label');
    const barZeroSkipLabel = document.getElementById('bar-zeroskip-label');
    const barZeroSkip = document.getElementById('bar-zeroskip');

    function initRefPreset() {
      peValues=[0,1,2,4,8,16,32,64,3,5,9,17,33,65,0,0,7].flatMap(v=>v.toString(2).padStart(8,'0').split('').map(Number));
      renderPeGrid();
      updateSimMetrics();
    }

    function renderPeGrid() {
      peGridEl.innerHTML = '';
      peValues.forEach((val, idx) => {
        const isZero = val === 0;
        const btn = document.createElement('button');
        btn.setAttribute("aria-label", "Input "+(1+Math.floor(idx/8))+", bit "+(7-idx%8)+", value "+val);
        btn.type = "button";
        btn.dataset.index = idx;
        btn.className = `pe-cell rounded border p-0 flex flex-col items-center justify-center font-mono select-none ${
          isZero
            ? 'bg-slate-900 border-slate-800 text-slate-600'
            : 'bg-sky-500/15 border-sky-500/40 text-sky-300'
        }`;
        btn.innerHTML = `
          <span class="text-[9px] text-slate-500 mb-0.5"></span>
          <span class="text-sm font-bold">${val}</span>
        `;
        btn.addEventListener('click', () => {
          if (isSimulating) return;
          peValues[idx] = peValues[idx] === 0 ? 1 : 0;
          renderPeGrid();
          peGridEl.children[idx].focus({preventScroll:true});
          updateSimMetrics();
        });
        peGridEl.appendChild(btn);
      });
    }


    function updateSimMetrics(){
      const n=peValues.reduce((a,b)=>a+b,0), skipped=136-n;
      sparsityPctEl.textContent=(100*skipped/136).toFixed(1)+'%';
      serialLatEl.textContent=barSerialLabel.textContent='136';
      zeroSkipLatEl.textContent=barZeroSkipLabel.textContent=n;
      skippedOpsEl.textContent=skipped;
      speedupEl.textContent=(100*skipped/136).toFixed(1)+'%';
      barZeroSkip.style.width=(100*n/136)+'%';
    }

    document.getElementById('btn-random-sparsity').addEventListener('click', () => {
      if (isSimulating) return;
      peValues = Array.from({ length: NUM_PES }, () => Math.random() < 0.4 ? 0 : 1);
      renderPeGrid();
      updateSimMetrics();
    });

    document.getElementById('btn-high-sparsity').addEventListener('click', () => {
      if (isSimulating) return;
      peValues = Array.from({ length: NUM_PES }, (_,i) => +(i%4===0));
      renderPeGrid();
      updateSimMetrics();
    });

    document.getElementById('btn-ref-preset').addEventListener('click', () => {
      if (isSimulating) return;
      initRefPreset();
    });

    document.getElementById('btn-run-sim').addEventListener('click', () => {
      if (isSimulating) return;
      isSimulating = true;
      const cells = Array.from(peGridEl.children);
      cells.forEach(c => c.classList.remove('pe-active', 'pe-skipped'));

      let i = 0;
      const step = () => {
        if (i > 0) {
          cells[i - 1].classList.remove('pe-active', 'pe-skipped');
        }
        if (i < cells.length) {
          const isZero = peValues[i] === 0;
          cells[i].classList.add(isZero ? 'pe-skipped' : 'pe-active');
          i++;
          setTimeout(step, isZero ? 15 : 65); // Zero-skip visibly moves faster
        } else {
          isSimulating = false;
        }
      };
      step();
    });

    initRefPreset();

    // =========================================================================
    // DEMO 2: 64-Tap FIR Filter Trade-off Explorer
    // =========================================================================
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

    // =========================================================================
    // DEMO 3: AI Accelerator PLP Pipeline Stepper
    // =========================================================================
    const plpData = [
      {
        short: 'FP16 Inputs',
        iface: 'AXI4-Stream Input',
        title: 'FP16 Activations',
        desc: 'Raw 16-bit floating-point activations arrive from DDR memory over AXI4-Stream into the PLP pre-processing block.',
        tensor: `[ 1.25,  0.00, -0.75,  2.50 ]\nType: FP16 (16-bit float)\nBus:  AXI4-Stream Input`
      },
      {
        short: 'INT8 Quant',
        iface: 'Datapath • Scale/Clamp',
        title: 'INT8 Quantization',
        desc: 'Converts FP16 activations into compact signed INT8 integers using AXI4-Lite programmable scale factors and zero-points.',
        tensor: `[  32,     0,   -19,    64 ]\nType: INT8 (8-bit signed)\nSaving: 2× bandwidth reduction`
      },
      {
        short: 'Reorder',
        iface: 'SRAM Ping-Pong Buffer',
        title: 'Tensor Reordering',
        desc: 'Reshapes and pads feature maps in hardware to match Eyeriss PE array dataflow requirements, avoiding costly CPU transpose loops.',
        tensor: `NCHW -> Eyeriss Tile [H, W, C]\nPad: Zero-padding applied\nTarget: Eyeriss input layout`
      },
      {
        short: 'Sparse Enc',
        iface: 'Compression Engine',
        title: 'Sparse Encoding',
        desc: 'Encodes zero activations into a compressed sparse format so downstream accelerator logic can skip redundant memory transfers.',
        tensor: `Vals: [ 32, -19, 64 ]\nMask: [  1,   0,  1,  1 ]\nRatio: 25% zeros skipped`
      },
      {
        short: 'Eyeriss Core',
        iface: 'SPATIAL PE ARRAY',
        title: 'Eyeriss AI Accelerator',
        desc: 'Executes quantized YOLOv8 convolutions on the spatial PE array and emits high-precision INT24 partial-sum accumulations.',
        tensor: `MAC(INT8 × INT8) -> INT24\nOut: [ 1024, -512, 2048, 0 ]\nPrecision: 24-bit integer`
      },
      {
        short: 'INT24→FP16',
        iface: 'Dequantization Unit',
        title: 'INT24 → FP16 Dequantization',
        desc: 'Scales accumulated INT24 outputs back to FP16 precision so non-linear activations and residual additions stay numerically accurate.',
        tensor: `[ 2.00, -1.00,  4.00,  0.00 ]\nType: FP16 restored\nRef:  AXI4-Lite scale register`
      },
      {
        short: 'LUT + ResAdd',
        iface: 'AXI4-Stream Output',
        title: 'LUT Activation & Residual Add',
        desc: 'Applies programmable lookup-table activation functions (e.g., SiLU/ReLU), performs residual skip addition, and optionally requantizes to INT8.',
        tensor: `SiLU(x), zero residual:\n[ 1.76, -0.27,  3.93,  0.00 ]\nReady: Next YOLOv8 layer`
      }
    ];

    const plpStagesEl = document.getElementById('plp-stages');
    const plpStepNum = document.getElementById('plp-step-num');
    const plpInterface = document.getElementById('plp-interface');
    const plpTitle = document.getElementById('plp-title');
    const plpDesc = document.getElementById('plp-desc');
    const plpTensor = document.getElementById('plp-tensor');

    function renderPlpStages(activeIdx = 0) {
      plpStagesEl.innerHTML = '';
      plpData.forEach((stage, idx) => {
        const isActive = idx === activeIdx;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `rounded-xl p-3 text-left border transition-all font-mono ${
          isActive
            ? 'bg-sky-500/20 border-sky-400 text-white shadow-lg shadow-sky-500/10'
            : 'bg-slate-900 border-slate-800 text-slate-400 hover:border-slate-600 hover:text-slate-200'
        }`;
        btn.innerHTML = `
          <div class="text-[10px] ${isActive ? 'text-sky-400' : 'text-slate-500'} mb-1">0${idx + 1}</div>
          <div class="text-xs font-semibold truncate">${stage.short}</div>
        `;
        btn.addEventListener('click', () => {
          renderPlpStages(idx);
          plpStepNum.textContent = `STAGE ${idx + 1} / ${plpData.length}`;
          plpInterface.textContent = stage.iface;
          plpTitle.textContent = stage.title;
          plpDesc.textContent = stage.desc;
          plpTensor.textContent = stage.tensor;
        });
        plpStagesEl.appendChild(btn);
      });
    }

    renderPlpStages(0);

    // =========================================================================
    // DEMO 4: MountainCar Q-Learning Simulator
    // =========================================================================
    (function initMountainCarDemo() {
      const X_MIN = -1.2, X_MAX = 0.6, V_MIN = -0.07, V_MAX = 0.07, GOAL_X = 0.5;
      const MAX_STEPS = 200;
      const DECAY_HORIZON = 1000;

      // State
      let gridSize = 40;
      let schedule = 'exponential';
      let alpha = 0.2;
      let gamma = 0.99;
      let eps0 = 1.0;
      let heatmapMode = 'value'; // 'value' | 'policy'

      let qTable = new Float32Array(gridSize * gridSize * 3);
      let episodeCount = 0;
      let currentEps = eps0;
      let returns = [];
      let goalHits = [];
      let bestReturn = -Infinity;

      // Live animation state
      let liveRaf = null;
      let livePlaying = false;
      let carX = -0.5, carV = 0, liveStep = 0, liveAction = 1;

      // DOM refs
      const envCanvas = document.getElementById('mc-env-canvas');
      const rewardCanvas = document.getElementById('mc-reward-canvas');
      const heatmapCanvas = document.getElementById('mc-heatmap-canvas');
      const statEp = document.getElementById('mc-stat-ep');
      const statEps = document.getElementById('mc-stat-eps');
      const statBest = document.getElementById('mc-stat-best');
      const statMean = document.getElementById('mc-stat-mean');
      const statGoal = document.getElementById('mc-stat-goal');
      const liveStepLabel = document.getElementById('mc-live-step');
      const watchLabel = document.getElementById('mc-watch-label');
      const heatmapToggleBtn = document.getElementById('mc-heatmap-toggle');

      function resetQTable() {
        stopLive();
        qTable = new Float32Array(gridSize * gridSize * 3);
        episodeCount = 0;
        currentEps = eps0;
        returns = [];
        goalHits = [];
        bestReturn = -Infinity;
        carX = -0.5;
        carV = 0;
        liveStep = 0;
        liveAction = 1;
        updateStats();
        drawEnv();
        drawRewardCurve();
        drawHeatmap();
        liveStepLabel.textContent = `Step: 0 / ${MAX_STEPS} • Action: Coast`;
      }

      function getStateIdx(x, v) {
        let xi = Math.floor(((x - X_MIN) / (X_MAX - X_MIN)) * gridSize);
        let vi = Math.floor(((v - V_MIN) / (V_MAX - V_MIN)) * gridSize);
        if (xi < 0) xi = 0; if (xi >= gridSize) xi = gridSize - 1;
        if (vi < 0) vi = 0; if (vi >= gridSize) vi = gridSize - 1;
        return (xi * gridSize + vi) * 3;
      }

      function bestAction(idx) {
        const q0 = qTable[idx], q1 = qTable[idx + 1], q2 = qTable[idx + 2];
        if (q0 >= q1 && q0 >= q2) return 0;
        if (q1 >= q0 && q1 >= q2) return 1;
        return 2;
      }

      function stepPhysics(x, v, action) {
        let nv = v + (action - 1) * 0.001 + Math.cos(3 * x) * (-0.0025);
        if (nv < V_MIN) nv = V_MIN;
        if (nv > V_MAX) nv = V_MAX;
        let nx = x + nv;
        if (nx < X_MIN) nx = X_MIN;
        if (nx > X_MAX) nx = X_MAX;
        if (nx === X_MIN && nv < 0) nv = 0;
        const done = nx >= GOAL_X;
        return { x: nx, v: nv, done, reward: -1 };
      }

      function computeEpsilon(ep) {
        const minEps = 0.02;
        if (schedule === 'constant') return eps0;
        const p = Math.min(1, ep / DECAY_HORIZON);
        if (schedule === 'linear') return Math.max(minEps, eps0 * (1 - p));
        if (schedule === 'cosine') return Math.max(minEps, minEps + (eps0 - minEps) * 0.5 * (1 + Math.cos(Math.PI * p)));
        // exponential
        return Math.max(minEps, eps0 * Math.pow(0.996, ep));
      }

      function trainBatch(numEpisodes) {
        stopLive();
        for (let e = 0; e < numEpisodes; e++) {
          let x = -0.6 + Math.random() * 0.2;
          let v = 0;
          let totalR = 0;
          let reached = false;
          currentEps = computeEpsilon(episodeCount);

          for (let s = 0; s < MAX_STEPS; s++) {
            const sIdx = getStateIdx(x, v);
            const action = Math.random() < currentEps ? Math.floor(Math.random() * 3) : bestAction(sIdx);
            const res = stepPhysics(x, v, action);
            totalR += res.reward;

            const nIdx = getStateIdx(res.x, res.v);
            const maxNextQ = res.done ? 0 : Math.max(qTable[nIdx], qTable[nIdx + 1], qTable[nIdx + 2]);
            qTable[sIdx + action] += alpha * (res.reward + gamma * maxNextQ - qTable[sIdx + action]);

            x = res.x;
            v = res.v;
            if (res.done) {
              reached = true;
              break;
            }
          }

          episodeCount++;
          returns.push(totalR);
          goalHits.push(reached ? 1 : 0);
          if (totalR > bestReturn) bestReturn = totalR;
        }
        updateStats();
        drawRewardCurve();
        drawHeatmap();
        drawEnv();
      }

      function updateStats() {
        statEp.textContent = episodeCount.toLocaleString();
        statEps.textContent = currentEps.toFixed(3);
        if (returns.length === 0) {
          statBest.textContent = '—';
          statMean.textContent = '—';
          statGoal.textContent = '0%';
          return;
        }
        statBest.textContent = bestReturn.toFixed(0);
        const recent = returns.slice(-50);
        const mean = recent.reduce((a, b) => a + b, 0) / recent.length;
        statMean.textContent = mean.toFixed(1);
        const recentGoals = goalHits.slice(-50);
        const goalPct = (recentGoals.reduce((a, b) => a + b, 0) / recentGoals.length) * 100;
        statGoal.textContent = `${goalPct.toFixed(0)}%`;
      }

      function resizeCanvas(canvas) {
        const dpr = window.devicePixelRatio || 1;
        const rect = canvas.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return null;
        canvas.width = Math.round(rect.width * dpr);
        canvas.height = Math.round(rect.height * dpr);
        const ctx = canvas.getContext('2d');
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        return { ctx, w: rect.width, h: rect.height };
      }

      function drawEnv() {
        const c = resizeCanvas(envCanvas);
        if (!c) return;
        const { ctx, w, h } = c;
        ctx.clearRect(0, 0, w, h);

        const padX = 28, padTop = 26, padBot = 24;
        const toPxX = x => padX + ((x - X_MIN) / (X_MAX - X_MIN)) * (w - padX * 2);
        const toPxY = y => (h - padBot) - ((y + 1.05) / 2.15) * (h - padTop - padBot);

        // Background grid lines
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.08)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const gy = padTop + (i / 4) * (h - padTop - padBot);
          ctx.beginPath();
          ctx.moveTo(padX, gy);
          ctx.lineTo(w - padX, gy);
          ctx.stroke();
        }

        // Filled mountain terrain
        ctx.beginPath();
        ctx.moveTo(toPxX(X_MIN), h);
        for (let i = 0; i <= 120; i++) {
          const x = X_MIN + (i / 120) * (X_MAX - X_MIN);
          ctx.lineTo(toPxX(x), toPxY(Math.sin(3 * x)));
        }
        ctx.lineTo(toPxX(X_MAX), h);
        ctx.closePath();
        const grad = ctx.createLinearGradient(0, padTop, 0, h);
        grad.addColorStop(0, 'rgba(30, 41, 59, 0.95)');
        grad.addColorStop(1, 'rgba(15, 23, 42, 0.98)');
        ctx.fillStyle = grad;
        ctx.fill();

        // Track surface line
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const x = X_MIN + (i / 120) * (X_MAX - X_MIN);
          const px = toPxX(x), py = toPxY(Math.sin(3 * x));
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Goal Flag at x = 0.5
        const fx = toPxX(GOAL_X), fy = toPxY(Math.sin(3 * GOAL_X));
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(fx, fy);
        ctx.lineTo(fx, fy - 34);
        ctx.stroke();

        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(fx, fy - 34);
        ctx.lineTo(fx + 18, fy - 26);
        ctx.lineTo(fx, fy - 18);
        ctx.closePath();
        ctx.fill();

        // Car body rotated to slope
        const cx = toPxX(carX), cy = toPxY(Math.sin(3 * carX));
        const slope = Math.cos(3 * carX) * 3;
        const angle = -Math.atan(slope * ((h - padTop - padBot) / (w - padX * 2)) * 0.45);

        ctx.save();
        ctx.translate(cx, cy - 10);
        ctx.rotate(angle);

        // Thrust indicator
        if (liveAction === 0) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
          ctx.beginPath();
          ctx.moveTo(18, -2);
          ctx.lineTo(30, 0);
          ctx.lineTo(18, 4);
          ctx.closePath();
          ctx.fill();
        } else if (liveAction === 2) {
          ctx.fillStyle = 'rgba(16, 185, 129, 0.9)';
          ctx.beginPath();
          ctx.moveTo(-18, -2);
          ctx.lineTo(-30, 0);
          ctx.lineTo(-18, 4);
          ctx.closePath();
          ctx.fill();
        }

        // Car chassis
        ctx.fillStyle = carX >= GOAL_X ? '#10b981' : '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(-16, -9, 32, 14, 5);
        ctx.fill();

        // Cabin
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.roundRect(-8, -14, 16, 7, 3);
        ctx.fill();

        // Wheels
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.arc(-9, 7, 4.5, 0, Math.PI * 2);
        ctx.arc(9, 7, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-9, 7, 1.8, 0, Math.PI * 2);
        ctx.arc(9, 7, 1.8, 0, Math.PI * 2);
        ctx.fill();

        ctx.restore();
      }

      function drawRewardCurve() {
        const c = resizeCanvas(rewardCanvas);
        if (!c) return;
        const { ctx, w, h } = c;
        ctx.clearRect(0, 0, w, h);

        const padL = 32, padR = 10, padT = 12, padB = 18;
        const pw = w - padL - padR, ph = h - padT - padB;

        // Grid & y-axis labels
        ctx.font = '10px JetBrains Mono, monospace';
        ctx.fillStyle = '#64748b';
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.12)';
        ctx.lineWidth = 1;
        [-80, -140, -200].forEach(val => {
          const y = padT + ((-80 - val) / 120) * ph;
          ctx.beginPath();
          ctx.moveTo(padL, y);
          ctx.lineTo(w - padR, y);
          ctx.stroke();
          ctx.fillText(val.toString(), 4, y + 3);
        });

        if (returns.length < 2) {
          ctx.fillStyle = '#475569';
          ctx.textAlign = 'center';
          ctx.fillText('Train episodes to plot return curve', padL + pw / 2, padT + ph / 2);
          ctx.textAlign = 'left';
          return;
        }

        const n = returns.length;
        const step = Math.max(1, Math.floor(n / 180));
        const yOf = r => padT + Math.min(1, Math.max(0, (-80 - r) / 120)) * ph;

        // Raw returns (subtle)
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < n; i += step) {
          const x = padL + (i / (n - 1)) * pw;
          const y = yOf(returns[i]);
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Moving average (emerald)
        ctx.strokeStyle = '#10b981';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const win = 25;
        let sum = 0;
        for (let i = 0; i < n; i++) {
          sum += returns[i];
          if (i >= win) sum -= returns[i - win];
          if (i % step === 0 || i === n - 1) {
            const avg = sum / Math.min(win, i + 1);
            const x = padL + (i / (n - 1)) * pw;
            const y = yOf(avg);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
      }

      function drawHeatmap() {
        const c = resizeCanvas(heatmapCanvas);
        if (!c) return;
        const { ctx, w, h } = c;
        ctx.clearRect(0, 0, w, h);

        let minQ = Infinity, maxQ = -Infinity;
        for (let i = 0; i < gridSize * gridSize; i++) {
          const idx = i * 3;
          const m = Math.max(qTable[idx], qTable[idx + 1], qTable[idx + 2]);
          if (m < minQ) minQ = m;
          if (m > maxQ) maxQ = m;
        }
        const span = Math.max(1e-5, maxQ - minQ);
        const cw = w / gridSize, ch = h / gridSize;

        for (let xi = 0; xi < gridSize; xi++) {
          for (let vi = 0; vi < gridSize; vi++) {
            const idx = (xi * gridSize + vi) * 3;
            if (heatmapMode === 'policy') {
              const a = bestAction(idx);
              ctx.fillStyle = a === 0 ? '#38bdf8' : a === 1 ? '#334155' : '#10b981';
            } else {
              const m = Math.max(qTable[idx], qTable[idx + 1], qTable[idx + 2]);
              const norm = (m - minQ) / span;
              const r = Math.round(15 + norm * 16);
              const g = Math.round(23 + norm * 185);
              const b = Math.round(42 + (1 - norm * 0.35) * 160);
              ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
            }
            ctx.fillRect(xi * cw, h - (vi + 1) * ch, Math.ceil(cw), Math.ceil(ch));
          }
        }
      }

      function stopLive() {
        livePlaying = false;
        if (liveRaf) {
          cancelAnimationFrame(liveRaf);
          liveRaf = null;
        }
        watchLabel.textContent = 'Watch Live Episode';
      }

      function runLiveEpisode() {
        if (livePlaying) {
          stopLive();
          return;
        }
        livePlaying = true;
        watchLabel.textContent = 'Stop Live Episode';
        carX = -0.5;
        carV = 0;
        liveStep = 0;
        liveAction = 1;

        function tick() {
          if (!livePlaying) return;
          const sIdx = getStateIdx(carX, carV);
          liveAction = bestAction(sIdx);
          const res = stepPhysics(carX, carV, liveAction);
          carX = res.x;
          carV = res.v;
          liveStep++;

          const actName = liveAction === 0 ? 'Left' : liveAction === 1 ? 'Coast' : 'Right';
          liveStepLabel.textContent = `Step: ${liveStep} / ${MAX_STEPS} • Action: ${actName}`;
          drawEnv();

          if (res.done || liveStep >= MAX_STEPS) {
            liveStepLabel.textContent = res.done
              ? `Goal reached in ${liveStep} steps! ✓`
              : `Reached ${MAX_STEPS} steps without goal`;
            stopLive();
            return;
          }
          liveRaf = requestAnimationFrame(tick);
        }
        liveRaf = requestAnimationFrame(tick);
      }

      // Bind Controls
      document.getElementById('mc-btn-train').addEventListener('click', () => trainBatch(500));
      document.getElementById('mc-btn-watch').addEventListener('click', runLiveEpisode);
      document.getElementById('mc-btn-reset').addEventListener('click', resetQTable);

      document.querySelectorAll('.mc-grid-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          gridSize = Number(btn.dataset.grid);
          document.querySelectorAll('.mc-grid-btn').forEach(b => {
            b.className = 'mc-grid-btn px-2 py-2 rounded-lg font-mono text-xs border transition-all bg-slate-850 border-slate-700 text-slate-400 hover:text-white';
          });
          btn.className = 'mc-grid-btn px-2 py-2 rounded-lg font-mono text-xs border transition-all bg-emerald-500/20 border-emerald-400 text-emerald-300 font-bold';
          resetQTable();
        });
      });

      document.getElementById('mc-schedule').addEventListener('change', (e) => {
        schedule = e.target.value;
        currentEps = computeEpsilon(episodeCount);
        updateStats();
      });

      document.getElementById('mc-alpha').addEventListener('input', (e) => {
        alpha = Number(e.target.value);
        document.getElementById('mc-alpha-val').textContent = alpha.toFixed(2);
      });

      document.getElementById('mc-gamma').addEventListener('input', (e) => {
        gamma = Number(e.target.value);
        document.getElementById('mc-gamma-val').textContent = gamma.toFixed(3);
      });

      document.getElementById('mc-eps0').addEventListener('input', (e) => {
        eps0 = Number(e.target.value);
        document.getElementById('mc-eps0-val').textContent = eps0.toFixed(2);
        currentEps = computeEpsilon(episodeCount);
        updateStats();
      });

      heatmapToggleBtn.addEventListener('click', () => {
        heatmapMode = heatmapMode === 'value' ? 'policy' : 'value';
        heatmapToggleBtn.textContent = heatmapMode === 'value' ? 'Mode: Max Q(s,a)' : 'Mode: Greedy Policy';
        drawHeatmap();
      });

      window.addEventListener('resize', () => {
        drawEnv();
        drawRewardCurve();
        drawHeatmap();
      });

      // Initial render
      resetQTable();
    })();
  
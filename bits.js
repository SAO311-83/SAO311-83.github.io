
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


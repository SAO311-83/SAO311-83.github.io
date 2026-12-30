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


// ── 4. Min Reinforcement ──
// --- 4. MIN. REINFORCEMENT CALCULATION (NEW IMPLEMENTATION) ---
        
        // 4.0-a: 콘크리트 강도 양방향 실시간 환산 (MPa ↔ psi)
        // 1 MPa = 145.038 psi  /  1 psi = 0.006895 MPa
        function syncFck(system, member) {
            const MPa_TO_PSI = 145.038;
            const PSI_TO_MPa = 1 / 145.038;
            let srcEl, tgtEl;

            if (system === 'metric') {
                srcEl = document.getElementById(`${member}Fck-metric`);
                tgtEl = document.getElementById(`${member}Fck-imperial`);
                if (!srcEl || !tgtEl) return;
                const mpa = parseFloat(srcEl.value) || 0;
                // KS: MPa → ACI: psi
                tgtEl.value = mpa > 0 ? (mpa * MPa_TO_PSI).toFixed(0) : '';
            } else {
                srcEl = document.getElementById(`${member}Fck-imperial`);
                tgtEl = document.getElementById(`${member}Fck-metric`);
                if (!srcEl || !tgtEl) return;
                const psi = parseFloat(srcEl.value.replace(/,/g,'')) || 0;
                // ACI: psi → KS: MPa
                tgtEl.value = psi > 0 ? (psi * PSI_TO_MPa).toFixed(2) : '';
            }

            // 이후 계산 트리거
            if (member === 'beam') calculateBeamReinf();
            else if (member === 'col') calculateColumnReinf();
        }

        // 4.0-b: 철근강도 양방향 dropdown 연동 (MPa ↔ ksi - 정확한 환산값)
        // 400 MPa ↔ 58.0 ksi / 500 MPa ↔ 72.5 ksi / 600 MPa ↔ 87.0 ksi
        // 60 ksi ↔ 413.7 MPa / 80 ksi ↔ 551.6 MPa
        // → 드롭다운은 이산값이므로 가장 가까운 값으로 매핑

        // 4.0: Initialization
        // ── Fy 옵션 데이터 ──
        // KS 선택 목록: 400, 413.7, 500, 551.6, 600 MPa
        // ACI 선택 목록: 58.02, 60, 72.52, 80, 87.02 ksi
        // 1 MPa = 0.145038 ksi  /  1 ksi = 6.89476 MPa
        const FY_KS_OPTIONS = [
            { val: "400",   label: "400 MPa",   ksi: "58.02" },
            { val: "413.7", label: "413.7 MPa", ksi: "60.00" },
            { val: "500",   label: "500 MPa",   ksi: "72.52" },
            { val: "551.6", label: "551.6 MPa", ksi: "80.00" },
            { val: "600",   label: "600 MPa",   ksi: "87.02" },
        ];
        const FY_ACI_OPTIONS = [
            { val: "58.02", label: "58.02 ksi", mpa: "400"   },
            { val: "60",    label: "60 ksi",    mpa: "413.7" },
            { val: "72.52", label: "72.52 ksi", mpa: "500"   },
            { val: "80",    label: "80 ksi",    mpa: "551.6" },
            { val: "87.02", label: "87.02 ksi", mpa: "600"   },
        ];

        function renderMinReinfOptions() {
            const ksHTML  = FY_KS_OPTIONS.map(d  => `<option value="${d.val}">${d.label}</option>`).join('');
            const aciHTML = FY_ACI_OPTIONS.map(d => `<option value="${d.val}">${d.label}</option>`).join('');

            // KS 주선택 selects
            ['slabFy-metric','beamFy-metric','wallFy-metric'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.innerHTML = ksHTML; el.value = "400"; }
            });
            // ACI 주선택 selects
            ['slabFy-imperial','beamFy-imperial','wallFy-imperial'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.innerHTML = aciHTML; el.value = "58.02"; }
            });
            // KS 연동 selects (ACI 카드 안에 있는 KS 연동)
            ['slabFy-metric-linked','beamFy-metric-linked','wallFy-metric-linked'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.innerHTML = ksHTML; el.value = "400"; }
            });
            // ACI 연동 selects (KS 카드 안에 있는 ACI 연동)
            ['slabFy-imperial-linked','beamFy-imperial-linked','wallFy-imperial-linked'].forEach(id => {
                const el = document.getElementById(id);
                if (el) { el.innerHTML = aciHTML; el.value = "58.02"; }
            });

            // 초기 동기화
            ['slab','beam','wall'].forEach(m => syncFyBoth('metric', m));
        }
        
        // 4.1: Fy 양방향 실시간 연동
        // system: 'metric'         → KS 카드의 주선택 select가 변경됨
        //         'imperial'       → ACI 카드의 주선택 select가 변경됨
        //         'metric-linked'  → ACI 카드 안의 KS 연동 select가 변경됨
        //         'imperial-linked'→ KS 카드 안의 ACI 연동 select가 변경됨
        function syncFyBoth(system, member) {
            const _g = id => document.getElementById(id);
            const ksMain    = _g(`${member}Fy-metric`);
            const ksLinked  = _g(`${member}Fy-metric-linked`);
            const aciMain   = _g(`${member}Fy-imperial`);
            const aciLinked = _g(`${member}Fy-imperial-linked`);

            let mpaVal, ksiVal;

            if (system === 'metric') {
                // KS 주선택 변경 → MPa 확정
                mpaVal = ksMain ? ksMain.value : null;
                if (!mpaVal) return;
                // 해당 MPa의 ksi 찾기
                const found = FY_KS_OPTIONS.find(d => d.val === mpaVal);
                ksiVal = found ? found.ksi : null;
            } else if (system === 'imperial') {
                // ACI 주선택 변경 → ksi 확정
                ksiVal = aciMain ? aciMain.value : null;
                if (!ksiVal) return;
                const found = FY_ACI_OPTIONS.find(d => d.val === ksiVal);
                mpaVal = found ? found.mpa : null;
            } else if (system === 'metric-linked') {
                // ACI 카드의 KS 연동 select 변경 → MPa 확정
                mpaVal = ksLinked ? ksLinked.value : null;
                if (!mpaVal) return;
                const found = FY_KS_OPTIONS.find(d => d.val === mpaVal);
                ksiVal = found ? found.ksi : null;
            } else if (system === 'imperial-linked') {
                // KS 카드의 ACI 연동 select 변경 → ksi 확정
                ksiVal = aciLinked ? aciLinked.value : null;
                if (!ksiVal) return;
                const found = FY_ACI_OPTIONS.find(d => d.val === ksiVal);
                mpaVal = found ? found.mpa : null;
            }

            if (!mpaVal || !ksiVal) return;

            // 무한루프 방지: 현재값과 같으면 변경 안 함
            const setIfDiff = (el, val) => { if (el && el.value !== val) el.value = val; };

            // 4개 select 모두 동기화
            setIfDiff(ksMain,    mpaVal);
            setIfDiff(ksLinked,  mpaVal);
            setIfDiff(aciMain,   ksiVal);
            setIfDiff(aciLinked, ksiVal);
        }

        // 하위 호환
        function syncFyLive(system, member) { syncFyBoth(system, member); }
        function syncFy(system) {
            const currentView = activeMinReinfView;
            if (currentView) syncFyBoth(system, currentView);
        }
        function initFyConv(member) { syncFyBoth('metric', member); }

        // 4.2: Generic Bi-directional Unit Synchronization
        function syncInput(system, baseId, targetId, conversionFactor) {
            let sourceElement = document.getElementById(`${baseId}-${system}`);
            let targetSystem = system === 'metric' ? 'imperial' : 'metric';
            let targetElement = document.getElementById(`${targetId}-${targetSystem}`);
            
            if (!sourceElement || !targetElement) return;

            const sourceValue = cleanParseFloat(sourceElement.value);

            if (sourceValue <= 0) {
                 targetElement.value = '';
                 return;
            }

            let convertedValue;
            let precision = 2; // Default precision for dimensions

            // Logic for Metric (mm, MPa) <-> Imperial (in, ksi, psi)
            if (conversionFactor === IN_TO_MM) {
                // Metric (mm) -> Imperial (in) or vice versa
                convertedValue = system === 'metric' ? sourceValue * MM_TO_IN : sourceValue * IN_TO_MM;
                precision = 2;
            } else if (conversionFactor === KSI_TO_MPA) {
                // Metric (MPa) -> Imperial (ksi) or vice versa
                // Note: This is mainly for fck/f'c, Fy is handled by syncFy
                convertedValue = system === 'metric' ? sourceValue * MPA_TO_KSI : sourceValue * KSI_TO_MPA;
                precision = 0; // For psi/MPa, keep it cleaner
                if (targetId === 'beamFck' && targetSystem === 'imperial') {
                    // Convert ksi to psi for F'c input display (ksi * 1000)
                    convertedValue *= 1000;
                    precision = 0;
                }
            }
            
            targetElement.value = formatNumber(convertedValue, precision);

            // Trigger the current view's calculation
            const currentView = activeMinReinfView;
            if (currentView === 'slab') calculateSlabReinf();
            else if (currentView === 'beam') calculateBeamReinf();
            else if (currentView === 'column') calculateColumnReinf();
            else if (currentView === 'wall') calculateWallReinf();
        }


        // 4.3: SLAB & FOUNDATION CALCULATION (S/T Rebar)
        function calculateSlabReinf() {
            const h_mm = cleanParseFloat(document.getElementById('slabThickness-metric').value);
            const Fy_mpa = cleanParseFloat(document.getElementById('slabFy-metric').value);
            
            if (h_mm <= 0 || Fy_mpa <= 0) return;

            // KS/ACI Standard S/T Reinf Formula: rho_min = 0.0018 * 400 / Fy_mpa (but >= 0.0014)
            // ACI 318-19, Table 24.4.3.2 - Fy 420 (60ksi) -> 0.0018, Fy 550 (80ksi) -> 0.0014
            let rho_min = (0.0018 * 400) / Fy_mpa;
            rho_min = Math.max(0.0014, rho_min); // Limit minimum ratio to 0.0014
            
            const b_mm = 1000; // 1m strip width
            const As_min_mm2_m = rho_min * b_mm * h_mm;

            // Imperial Calculation (for display)
            const h_in = h_mm * MM_TO_IN;
            const b_in = 12; // 1ft strip width
            // ACI fy: slabFy-imperial select의 실제 ksi 값 사용
            const slabFyImpEl = document.getElementById('slabFy-imperial');
            const Fy_ksi = slabFyImpEl ? (cleanParseFloat(slabFyImpEl.value) || Fy_mpa * MPA_TO_KSI) : Fy_mpa * MPA_TO_KSI;

            // ACI uses 0.0018 (Gr.60) or 0.0014 (Gr.80)
            let rho_min_imperial = (0.0018 * 60) / Fy_ksi;
            rho_min_imperial = Math.max(0.0014, rho_min_imperial); // Limit minimum ratio to 0.0014

            const As_min_in2_ft = rho_min_imperial * b_in * h_in;


            // Update Metric Results
            document.getElementById('slabRhoMin-metric').textContent = rho_min.toFixed(4);
            document.getElementById('slabArea-metric').textContent = formatNumber(As_min_mm2_m, 0);
            
            let htmlMetric = '';
            REBAR_DATA_METRIC.forEach(bar => {
                const S_calc = (bar.area_mm2 * b_mm) / As_min_mm2_m;
                htmlMetric += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span style="font-weight:700; color:var(--val-pos);">${S_calc.toFixed(0)} mm</span>
                    </div>
                `;
            });
            document.getElementById('slabSpacing-metric').innerHTML = htmlMetric;

            // Update Imperial Results
            document.getElementById('slabRhoMin-imperial').textContent = rho_min_imperial.toFixed(4);
            document.getElementById('slabArea-imperial').textContent = formatNumber(As_min_in2_ft, 3);

            let htmlImperial = '';
            REBAR_DATA_IMPERIAL.forEach(bar => {
                const S_calc = (bar.area_in2 * b_in) / As_min_in2_ft;
                htmlImperial += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span style="font-weight:700; color:var(--val-pos);">${S_calc.toFixed(2)} in</span>
                    </div>
                `;
            });
            document.getElementById('slabSpacing-imperial').innerHTML = htmlImperial;
        }


        // 4.4: BEAM CALCULATION (Min Tensile Rebar)
        function calculateBeamReinf() {
            // Metric Inputs
            const fck_mpa = cleanParseFloat(document.getElementById('beamFck-metric').value);
            const fy_mpa = cleanParseFloat(document.getElementById('beamFy-metric').value);
            const bw_mm = cleanParseFloat(document.getElementById('beamBw-metric').value);
            const d_mm = cleanParseFloat(document.getElementById('beamD-metric').value);

            if (fck_mpa <= 0 || fy_mpa <= 0 || bw_mm <= 0 || d_mm <= 0) return;

            // KS/Metric Calculation (A_s,min)
            // Formula 1: 0.25 * sqrt(fck) / fy * bw * d
            const term1_metric = (0.25 * Math.sqrt(fck_mpa) / fy_mpa) * bw_mm * d_mm;
            // Formula 2: 1.4 / fy * bw * d
            const term2_metric = (1.4 / fy_mpa) * bw_mm * d_mm;
            
            const As_min_metric = Math.max(term1_metric, term2_metric);

            // Imperial Inputs (Note: fck is in psi in Imperial input, fy is in ksi)
            const fpc_psi = cleanParseFloat(document.getElementById('beamFck-imperial').value);
            const fy_ksi = cleanParseFloat(document.getElementById('beamFy-imperial').value);
            const bw_in = cleanParseFloat(document.getElementById('beamBw-imperial').value);
            const d_in = cleanParseFloat(document.getElementById('beamD-imperial').value);

            // ACI/Imperial Calculation (A_s,min)
            // Formula 1: 3 * sqrt(f'c) / fy * bw * d (f'c in psi, fy in psi) -> (3 * sqrt(f'c) / (fy*1000)) * bw * d
            const term1_imperial = (3 * Math.sqrt(fpc_psi) / (fy_ksi * 1000)) * bw_in * d_in;
            // Formula 2: 200 / fy * bw * d (fy in psi) -> (200 / (fy*1000)) * bw * d
            const term2_imperial = (200 / (fy_ksi * 1000)) * bw_in * d_in;

            const As_min_imperial = Math.max(term1_imperial, term2_imperial);


            // Update Metric Results
            document.getElementById('beamAsMin-metric').textContent = formatNumber(As_min_metric, 0);
            
            let htmlMetric = '';
            REBAR_DATA_METRIC.forEach(bar => {
                const count = Math.ceil(As_min_metric / bar.area_mm2);
                htmlMetric += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span class="font-bold text-green-300">${count} 개</span>
                    </div>
                `;
            });
            document.getElementById('beamRebarCount-metric').innerHTML = htmlMetric;

            // Update Imperial Results
            document.getElementById('beamAsMin-imperial').textContent = formatNumber(As_min_imperial, 3);

            let htmlImperial = '';
            REBAR_DATA_IMPERIAL.forEach(bar => {
                const count = Math.ceil(As_min_imperial / bar.area_in2);
                htmlImperial += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span class="font-bold text-green-300">${count} bars</span>
                    </div>
                `;
            });
            document.getElementById('beamRebarCount-imperial').innerHTML = htmlImperial;
        }

        // 4.5: COLUMN CALCULATION (Min Longitudinal Rebar)
        function calculateColumnReinf() {
            // Metric Inputs
            const B_mm = cleanParseFloat(document.getElementById('colWidth-metric').value);
            const H_mm = cleanParseFloat(document.getElementById('colHeight-metric').value);
            
            if (B_mm <= 0 || H_mm <= 0) return;

            // Metric Calculation (rho_g = 0.01)
            const Ag_metric = B_mm * H_mm;
            const As_min_metric = 0.01 * Ag_metric;

            // Imperial Inputs
            const B_in = cleanParseFloat(document.getElementById('colWidth-imperial').value);
            const H_in = cleanParseFloat(document.getElementById('colHeight-imperial').value);

            // Imperial Calculation (rho_g = 0.01)
            const Ag_imperial = B_in * H_in;
            const As_min_imperial = 0.01 * Ag_imperial;


            // Update Metric Results
            document.getElementById('colArea-metric').textContent = formatNumber(Ag_metric, 0);
            document.getElementById('colAsMin-metric').textContent = formatNumber(As_min_metric, 0);
            
            let htmlMetric = '';
            REBAR_DATA_METRIC.forEach(bar => {
                const count = Math.ceil(As_min_metric / bar.area_mm2);
                htmlMetric += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span class="font-bold text-green-300">${count} 개</span>
                    </div>
                `;
            });
            document.getElementById('colRebarCount-metric').innerHTML = htmlMetric;

            // Update Imperial Results
            document.getElementById('colArea-imperial').textContent = formatNumber(Ag_imperial, 2);
            document.getElementById('colAsMin-imperial').textContent = formatNumber(As_min_imperial, 3);

            let htmlImperial = '';
            REBAR_DATA_IMPERIAL.forEach(bar => {
                const count = Math.ceil(As_min_imperial / bar.area_in2);
                htmlImperial += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span class="font-bold text-green-300">${count} bars</span>
                    </div>
                `;
            });
            document.getElementById('colRebarCount-imperial').innerHTML = htmlImperial;
        }

        // 4.6: WALL CALCULATION (Min Vertical/Horizontal Rebar)
        function calculateWallReinf() {
            // Metric Inputs
            const h_mm = cleanParseFloat(document.getElementById('wallThickness-metric').value);
            const Fy_mpa = cleanParseFloat(document.getElementById('wallFy-metric').value);
            
            if (h_mm <= 0 || Fy_mpa <= 0) return;
            
            // Standard KS/ACI Wall Ratios (simplified based on Fy)
            let rho_l_metric; // Vertical
            let rho_t_metric; // Horizontal
            
            if (Fy_mpa <= 400) {
                // Fy 400 MPa: Vertical 0.0015, Horizontal 0.0025 (KS/ACI minimum for high steel)
                rho_l_metric = 0.0015;
                rho_t_metric = 0.0025;
            } else if (Fy_mpa <= 500) {
                // Fy 500 MPa: Vertical 0.0012, Horizontal 0.0020
                rho_l_metric = 0.0012;
                rho_t_metric = 0.0020;
            } else { // Fy 600 MPa
                // Fy 600 MPa: Vertical 0.0012, Horizontal 0.0020
                rho_l_metric = 0.0012;
                rho_t_metric = 0.0020;
            }

            const b_mm = 1000; // 1m strip width
            const As_l_metric = rho_l_metric * b_mm * h_mm;
            const As_t_metric = rho_t_metric * b_mm * h_mm;
            
            // Imperial Calculation (for display)
            const h_in = h_mm * MM_TO_IN;
            const b_in = 12; // 1ft strip width
            const Fy_ksi = Fy_mpa * MPA_TO_KSI;

            let rho_l_imperial; 
            let rho_t_imperial; 

            if (Fy_ksi <= 60) {
                rho_l_imperial = 0.0015;
                rho_t_imperial = 0.0025;
            } else {
                rho_l_imperial = 0.0012;
                rho_t_imperial = 0.0020;
            }

            const As_l_imperial = rho_l_imperial * b_in * h_in;
            const As_t_imperial = rho_t_imperial * b_in * h_in;


            // Update Metric Results
            document.getElementById('wallAsL-metric').textContent = formatNumber(As_l_metric, 0);
            document.getElementById('wallAsT-metric').textContent = formatNumber(As_t_metric, 0);
            
            let htmlMetric = '';
            REBAR_DATA_METRIC.forEach(bar => {
                const S_l = (bar.area_mm2 * b_mm) / As_l_metric;
                const S_t = (bar.area_mm2 * b_mm) / As_t_metric;
                htmlMetric += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span class="font-bold text-green-300">V: ${S_l.toFixed(0)} mm / H: ${S_t.toFixed(0)} mm</span>
                    </div>
                `;
            });
            document.getElementById('wallSpacing-metric').innerHTML = htmlMetric;

            // Update Imperial Results
            document.getElementById('wallAsL-imperial').textContent = formatNumber(As_l_imperial, 3);
            document.getElementById('wallAsT-imperial').textContent = formatNumber(As_t_imperial, 3);

            let htmlImperial = '';
            REBAR_DATA_IMPERIAL.forEach(bar => {
                const S_l = (bar.area_in2 * b_in) / As_l_imperial;
                const S_t = (bar.area_in2 * b_in) / As_t_imperial;
                htmlImperial += `
                    <div style="background:var(--bg-inset); border-radius:6px; padding:6px 10px; display:flex; justify-content:space-between; align-items:center;">
                        <span style="color:var(--ac-main); font-size:12px;">${bar.name}:</span>
                        <span class="font-bold text-green-300">V: ${S_l.toFixed(2)} in / H: ${S_t.toFixed(2)} in</span>
                    </div>
                `;
            });
            document.getElementById('wallSpacing-imperial').innerHTML = htmlImperial;
        }
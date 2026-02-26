// ── 3. Rebar Area ──
// --- 3. REBAR AREA CALCULATION ---
        // (Existing code for Rebar Area... no changes needed)

        function renderRebarOptions() {
            let options = '<option value="" disabled selected>Select Diameter</option>';
            REBAR_DATA.forEach(bar => {
                options += `<option value="${bar.diameter}">D${bar.diameter} (${bar.area} mm²)</option>`;
            });
            ELEMENTS.barDiameterSelect.innerHTML = options;
            ELEMENTS.barDiameterSelect.value = 16; // Default selection
        }

        // 3.1: Area to Spacing
        function calculateRebarSpacing() {
            const As_req = cleanParseFloat(ELEMENTS.areaInput.value); 
            let html = '';

            if (As_req <= 0) {
                html = '<p style="color:var(--tx-muted);">Enter a valid steel area (As).</p>';
            } else {
                html += '<div class="grid grid-cols-2 gap-2">';
                REBAR_DATA.forEach(bar => {
                    const As_bar = bar.area; 
                    const S_calc = (As_bar * 1000) / As_req;
                    
                    html += `
                        <div style="background:var(--bg-inset); border-radius:6px; padding:8px;">
                            <p style="color:var(--ac-main); font-size:12px;">D${bar.diameter}</p>
                            <p style="font-size:15px; font-weight:700; color:var(--val-pos);">${S_calc.toFixed(0)} mm</p>
                        </div>
                    `;
                });
                html += '</div>';
            }
            ELEMENTS.rebarAreaResults.innerHTML = html;
        }

        // 3.2: Spacing to Area
        function calculateRebarArea() {
            const D = cleanParseFloat(ELEMENTS.barDiameterSelect.value);
            const S = cleanParseFloat(ELEMENTS.spacingInput.value);
            const As_bar = REBAR_AREA_MAP[D];

            if (D <= 0 || S <= 0 || !As_bar) {
                ELEMENTS.calculatedArea.textContent = '0.00';
                return;
            }

            const As_calc = (As_bar / S) * 1000;
            ELEMENTS.calculatedArea.textContent = As_calc.toFixed(2);
        }
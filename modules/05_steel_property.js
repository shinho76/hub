// ── 5. Steel Property ──
// --- 5. STEEL PROPERTY ---
        // (Existing code for Steel Property... no changes needed)

        function renderSteelShapeOptions() {
            let options = '<option value="" disabled selected>Select Diameter</option>';
            for (const shape in STEEL_PROPERTIES) {
                options += `<option value="${shape}">${shape} (${STEEL_PROPERTIES[shape].Wt} lb/ft)</option>`;
            }
            ELEMENTS.steelShapeSelect.innerHTML = options;
            ELEMENTS.steelShapeSelect.value = "W14X90"; 
        }

        function displaySteelProperty() {
            const shape = ELEMENTS.steelShapeSelect.value;
            const props = STEEL_PROPERTIES[shape];
            let html = '';

            if (props) {
                html = `
                    <div class="grid grid-cols-2 gap-4">
                        <p style="color:var(--tx-secondary);">Weight (W):</p><p class="font-bold text-cyan-200">${props.Wt} lb/ft</p>
                        <p style="color:var(--tx-secondary);">Area (A):</p><p class="font-bold text-cyan-200">${props.A} in²</p>
                        <p style="color:var(--tx-secondary);">Moment of Inertia (Iₓ):</p><p class="font-bold text-cyan-200">${props.Ix} in⁴</p>
                        <p style="color:var(--tx-secondary);">Section Modulus (Zₓ):</p><p class="font-bold text-cyan-200">${props.Zx} in³</p>
                        <p style="color:var(--tx-secondary);">Moment of Inertia (Iᵧ):</p><p class="font-bold text-cyan-200">${props.Iy} in⁴</p>
                        <p style="color:var(--tx-secondary);">Section Modulus (Zᵧ):</p><p class="font-bold text-cyan-200">${props.Zy} in³</p>
                    </div>
                    <p class="mt-4 text-xs text-gray-500 italic">Data is mock-up for demonstration only.</p>
                `;
            } else {
                html = '<p style="text-align:center; color:var(--tx-muted); font-style:italic;">Select a shape above.</p>';
            }
            ELEMENTS.steelPropertyResults.innerHTML = html;
        }
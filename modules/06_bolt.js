// ── 6. Bolt Strength ──
// --- 6. BOLT STRENGTH ---
        const BOLT_SPECS = {
            'F8T':  { name: 'KS B 1010 F8T',  Fnt: 630, Fnv_n: 372, Fnv_x: 457, common: false },
            'A325M':{ name: 'A325M (F1852TC)', Fnt: 620, Fnv_n: 372, Fnv_x: 457, common: true  },
            'F10T': { name: 'KS B 1010 F10T', Fnt: 750, Fnv_n: 450, Fnv_x: 563, common: true  },
            'A490M':{ name: 'A490M (F2280TC)', Fnt: 825, Fnv_n: 495, Fnv_x: 620, common: false },
            'F13T': { name: 'KS B 1010 F13T', Fnt: 975, Fnv_n: 585, Fnv_x: 731, common: false }
        };
        const BOLT_SIZES = [16, 20, 22, 24, 27, 30];

        function renderBoltTable(type) {
            const cont = document.getElementById('bolt-table-container');
            if (!cont) return;
            const typeLabel = type === 'shear-n' ? 'Shear (Threads Included)' : type === 'shear-x' ? 'Shear (Threads Excluded)' : 'Tensile Strength';
            let html = `<p class="text-cyan-400 font-bold text-xs mb-3 uppercase">${typeLabel} (kN)</p>`;
            html += `<table class="w-full text-sm border-collapse"><thead><tr><th class="bg-gray-800 text-gray-400 p-2 border border-gray-700">SIZE</th>`;
            Object.keys(BOLT_SPECS).forEach(k => {
                html += `<th class="bg-gray-800 p-2 border border-gray-700 ${BOLT_SPECS[k].common ? 'text-red-400' : 'text-gray-400'}">${k}</th>`;
            });
            html += `</tr></thead><tbody>`;
            BOLT_SIZES.forEach(d => {
                html += `<tr><td class="p-2 border border-gray-700 font-bold text-gray-400 text-center">M${d}</td>`;
                const Ab = Math.PI * d * d / 4;
                Object.keys(BOLT_SPECS).forEach(k => {
                    const s = BOLT_SPECS[k];
                    const Fn = type === 'shear-n' ? s.Fnv_n : type === 'shear-x' ? s.Fnv_x : s.Fnt;
                    const val = Math.round(0.75 * Fn * Ab / 1000);
                    html += `<td class="p-2 border border-gray-700 text-center cursor-pointer hover:bg-cyan-900 transition ${s.common ? 'text-red-400 font-bold' : 'text-gray-300'}" onclick="showBoltCalc('${type}','${k}',${d})">${val}</td>`;
                });
                html += `</tr>`;
            });
            html += `</tbody></table><p class="text-gray-600 text-xs mt-2">* Click any value for detailed calculation.</p>`;
            cont.innerHTML = html;
        }

        function showBoltCalc(type, key, d) {
            const s = BOLT_SPECS[key];
            const Ab = (Math.PI * d * d / 4);
            const Fn = type === 'shear-n' ? s.Fnv_n : type === 'shear-x' ? s.Fnv_x : s.Fnt;
            const phiRn = (0.75 * Fn * Ab / 1000).toFixed(1);
            const det = document.getElementById('bolt-calc-details');
            const cnt = document.getElementById('bolt-calc-content');
            if (!det || !cnt) return;
            det.classList.remove('hidden');
            cnt.innerHTML = `
                <div class="grid md:grid-cols-2 gap-6">
                    <div>
                        <p class="text-white font-bold mb-2">[Input Parameters]</p>
                        <p>- Bolt Spec: <span style="color:var(--ac-main);">${s.name}</span></p>
                        <p>- Diameter (db): <span style="color:var(--ac-main);">${d} mm</span></p>
                        <p>- Condition: <span style="color:var(--ac-main);">${type === 'shear-n' ? 'Thread In' : type === 'shear-x' ? 'Thread Ex' : 'Tension'}</span></p>
                        <p>- Nominal Stress Fn: <span style="color:var(--ac-main);">${Fn} MPa</span> (Table J3.2)</p>
                    </div>
                    <div>
                        <p class="text-white font-bold mb-2">[AISC Calculation]</p>
                        <p>1. Ab = π × ${d}² / 4 = <span style="color:var(--val-pos);">${Ab.toFixed(1)} mm²</span></p>
                        <p>2. φRn = 0.75 × ${Fn} × ${Ab.toFixed(1)} / 1000</p>
                        <p class="text-2xl font-black text-red-400 mt-2">= ${phiRn} kN ≈ ${Math.round(phiRn)} kN</p>
                    </div>
                </div>`;
        }
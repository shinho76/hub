// ── 8. Structural Report ──
// --- 8. STRUCTURAL CALCULATION REPORT ---
        const SR_BARS = {
            "D10": {a: 71.33, w: 0.560}, "D13": {a: 126.7, w: 0.995},
            "D16": {a: 198.6, w: 1.560}, "D19": {a: 286.5, w: 2.250},
            "D22": {a: 387.1, w: 3.040}, "D25": {a: 506.7, w: 3.980}
        };

        function runStructReport() {
            const h = parseFloat(document.getElementById('sr-h').value);
            const fy = parseFloat(document.getElementById('sr-fy').value);

            // Rho_min
            let rho, rho_txt;
            if (fy <= 400) {
                rho = 0.0020;
                rho_txt = `fy (${fy} MPa) ≤ 400 MPa → ρ_min = 0.0020`;
            } else {
                const val = 0.0020 * (400 / fy);
                rho = Math.max(val, 0.0014);
                rho_txt = `ρ_min = 0.0020 × (400/${fy}) = ${val.toFixed(6)} ≥ 0.0014 → ρ_min = ${rho.toFixed(5)}`;
            }
            document.getElementById('sr-rho-logic').textContent = rho_txt;

            // As required
            const as_req = rho * 1000 * h;
            document.getElementById('sr-as-logic').textContent = `As,req = ${rho.toFixed(5)} × 1000 × ${h} = ${as_req.toFixed(2)} mm²/m`;

            // Spacing limit
            const s_max = Math.min(5 * h, 450);
            document.getElementById('sr-spacing-logic').textContent = `s_max = min(5×${h}, 450) = ${s_max} mm`;

            // Table
            let rows = '';
            for (const [name, b] of Object.entries(SR_BARS)) {
                let s1 = Math.min(Math.floor((b.a / as_req * 1000) / 10) * 10, s_max);
                let s2 = Math.min(Math.floor((b.a / (as_req / 2) * 1000) / 10) * 10, s_max);
                rows += `<tr class="hover:bg-gray-700 cursor-pointer transition">
                    <td class="p-3 border border-gray-700 font-bold text-cyan-300">${name}</td>
                    <td class="p-3 border border-gray-700 text-gray-300">${b.a}</td>
                    <td class="p-3 border border-gray-700 text-green-400 hover:bg-cyan-900" onclick="srUpdateDetail('${name}',${s1},'Single',event)">@${s1} mm</td>
                    <td class="p-3 border border-gray-700 text-green-400 hover:bg-cyan-900" onclick="srUpdateDetail('${name}',${s2},'Double',event)">@${s2} mm</td>
                </tr>`;
            }
            document.getElementById('sr-spec-table').innerHTML = rows;
            document.getElementById('sr-results').style.display = 'block';

            // Default selection
            const d13s = Math.min(Math.floor((SR_BARS.D13.a / as_req * 1000) / 10) * 10, s_max);
            srUpdateDetail('D13', d13s, 'Single', null);
        }

        function srUpdateDetail(size, spacing, mode, evt) {
            const h = parseFloat(document.getElementById('sr-h').value);
            const area = parseFloat(document.getElementById('sr-area').value);
            const pR = parseFloat(document.getElementById('sr-prebar').value);
            const pC = parseFloat(document.getElementById('sr-pconc').value);

            if (evt) {
                document.querySelectorAll('#sr-spec-table td').forEach(td => td.style.background = '');
                evt.target.style.background = '#1e3a5f';
            }

            const v_c = area * h / 1000;
            const layers = mode === 'Single' ? 1 : 2;
            const w_r = ((1000 / spacing) * SR_BARS[size].w * layers * area * 2) / 1000;
            const cost_c = v_c * pC;
            const cost_r = w_r * pR;

            document.getElementById('sr-v-conc').textContent = v_c.toFixed(2);
            document.getElementById('sr-w-rebar').textContent = w_r.toFixed(3);
            document.getElementById('sr-c-conc').textContent = '$ ' + cost_c.toLocaleString();
            document.getElementById('sr-c-rebar').textContent = '$ ' + cost_r.toLocaleString();
            document.getElementById('sr-total-cost').textContent = '$ ' + (cost_c + cost_r).toLocaleString();
            document.getElementById('sr-diag-info').textContent = `Selection: ${size}@${spacing} (${mode} layer, both ways)`;

            srDraw(h, spacing, mode);
        }

        function srDraw(h, s, mode) {
            const cvs = document.getElementById('sr-canvas');
            if (!cvs) return;
            const ctx = cvs.getContext('2d');
            ctx.clearRect(0, 0, cvs.width, cvs.height);
            const sc = 120 / Math.max(h, 400);
            const dh = h * sc;
            const sy = (220 - dh) / 2;
            ctx.fillStyle = '#2a2a2a'; ctx.fillRect(50, sy, 280, dh);
            ctx.strokeStyle = '#00bcd4'; ctx.lineWidth = 2; ctx.strokeRect(50, sy, 280, dh);
            ctx.fillStyle = '#ef4444';
            const dots = (y) => { for (let x = 65; x < 325; x += s * sc) { ctx.beginPath(); ctx.arc(x, y, 4, 0, Math.PI * 2); ctx.fill(); } };
            if (mode === 'Single') dots(sy + dh - 15);
            else { dots(sy + 15); dots(sy + dh - 15); }
            ctx.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--tx-primary').trim() || '#e0e0e0'; ctx.font = 'bold 11px Arial';
            ctx.fillText('h = ' + h + 'mm', 335, sy + dh / 2 + 4);
        }
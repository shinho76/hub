// ── 7. Weld Strength ──
// --- 7. WELDING STRENGTH ---
        const WELD_LEGS = [4, 5, 6, 7, 8, 9, 10, 12];
        const WELD_FEXX = 490; // MPa

        function renderWeldTable() {
            let html = '';
            WELD_LEGS.forEach(s => {
                const te = 0.707 * s;
                const L = 10;
                const phiRn = 0.75 * 0.60 * WELD_FEXX * te * L / 1000;
                html += `<tr class="hover:bg-gray-800 transition">
                    <td class="p-3 border border-gray-700 font-bold text-gray-200">${s} mm</td>
                    <td class="p-3 border border-gray-700 text-gray-400">${te.toFixed(2)} mm</td>
                    <td class="p-3 border border-gray-700 text-gray-400">${L} mm</td>
                    <td class="p-3 border border-gray-700 text-green-400 font-bold">${phiRn.toFixed(2)} kN</td>
                </tr>`;
            });
            const tbody = document.getElementById('weld-table-body');
            if (tbody) tbody.innerHTML = html;
        }

        function calculateWeldStrength() {
            const s = cleanParseFloat(document.getElementById('weld-leg').value);
            const L = cleanParseFloat(document.getElementById('weld-len').value);
            const el = document.getElementById('weld-result');
            if (!el) return;
            if (s <= 0 || L <= 0) { el.textContent = '0.00'; return; }
            const te = 0.707 * s;
            el.textContent = (0.75 * 0.60 * WELD_FEXX * te * L / 1000).toFixed(2);
        }
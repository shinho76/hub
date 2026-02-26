// ── 10. Snow Drift (ASCE 7-10) ──
// ════════════════════════════════════════════════════════
        //  10. SNOW DRIFT  (ASCE 7-10 §7.7 / §7.8)
        // ════════════════════════════════════════════════════════

        let sdInited = false;
        function sdInit() {
            if (!sdInited) { sdInited = true; }
            sdCalc();
        }

        // psf ↔ kPa conversion helpers
        function sdConvPsf(v) {
            const kpa = (parseFloat(v)||0) * 0.04788;
            document.getElementById('sd-conv-kpa').value = kpa ? kpa.toFixed(3) : '';
        }
        function sdConvKpa(v) {
            const psf = (parseFloat(v)||0) / 0.04788;
            document.getElementById('sd-conv-psf').value = psf ? psf.toFixed(2) : '';
        }

        function sdVal(id) { return parseFloat(document.getElementById(id).value) || 0; }

        function sdCalc() {
            const pg = sdVal('sd-pg');   // ground snow load (psf)
            const ps = sdVal('sd-ps');   // flat roof snow load (psf)
            const lu = sdVal('sd-lu');   // upper roof length (ft)
            const ll = sdVal('sd-ll');   // lower roof length (ft)
            const hr = sdVal('sd-hr');   // height difference (ft)

            if (!pg || !ps || !lu || !ll || !hr) return;

            // ── Step 1: Snow density γ (pcf) – ASCE 7-10 Eq 7.7-1
            const gamma = Math.min(0.13 * pg + 14, 30);

            // ── Step 2: Balanced snow depth hb
            const hb = ps / gamma;

            // ── Step 3: Clear height hc
            const hc = hr - hb;

            // ── Step 4: Check applicability – hc/hb ≥ 0.2
            const ratio = (hb > 0) ? hc / hb : 0;
            const applicable = ratio >= 0.2;

            // Show check box
            const checkBox = document.getElementById('sd-check-box');
            checkBox.style.display = 'block';
            document.getElementById('sd-check-icon').textContent = applicable ? '✅' : '⛔';
            document.getElementById('sd-check-msg').textContent = applicable
                ? `Snow drift 적용 (h_c/h_b = ${ratio.toFixed(2)} ≥ 0.2) — 적설 드리프트 검토 필요`
                : `Snow drift 불필요 (h_c/h_b = ${ratio.toFixed(2)} < 0.2) — ASCE 7-10 §7.7`;
            document.getElementById('sd-check-msg').style.color = applicable ? 'var(--val-pos)' : 'var(--tx-muted)';

            // Intermediate values table
            const intRows = [
                ['적설 밀도 γ',      'γ',       gamma.toFixed(2), 'pcf',  (gamma*0.1571).toFixed(3), 'kN/m³'],
                ['균형 적설 높이',   'h<sub>b</sub>', hb.toFixed(3),   'ft',   (hb*0.3048).toFixed(3),    'm'],
                ['유효 높이',        'h<sub>c</sub>', hc.toFixed(3),   'ft',   (hc*0.3048).toFixed(3),    'm'],
                ['h<sub>c</sub>/h<sub>b</sub> 비율', 'h_c/h_b', ratio.toFixed(3), '', '', ''],
            ];
            const intTbody = document.getElementById('sd-intermediate-tbody');
            intTbody.innerHTML = intRows.map((r,i) => `
                <tr style="background:${i%2?'var(--bg-card)':'var(--bg-surface)'}">
                    <td style="padding:6px 14px; color:var(--tx-secondary); font-size:12px;">${r[0]}</td>
                    <td style="padding:6px 10px; color:var(--ac-main); font-weight:700; font-size:12px;">${r[1]}</td>
                    <td style="padding:6px 14px; text-align:right; font-weight:700; color:var(--tx-primary); font-size:12px;">${r[2]} <span style="color:var(--tx-muted); font-size:10px;">${r[3]}</span></td>
                    <td style="padding:6px 14px; text-align:right; font-weight:700; color:var(--val-pos); font-size:12px;">${r[4] ? r[4]+' <span style="color:var(--tx-muted);font-size:10px;">'+r[5]+'</span>' : ''}</td>
                </tr>`).join('');

            if (!applicable) {
                document.getElementById('sd-results-box').style.display = 'none';
                sdDrawDiagram(null);
                return;
            }

            // ── Step 5: Drift heights (ASCE 7-10 Fig 7-9)
            const hdLeeward  = 0.43 * Math.pow(lu, 1/3) * Math.pow(pg + 10, 0.25) - 1.5;
            const hdWindward = 0.75 * (0.43 * Math.pow(ll, 1/3) * Math.pow(pg + 10, 0.25) - 1.5);

            // Governing = larger of the two (must be > 0)
            const hdGov_raw = Math.max(hdLeeward, hdWindward);
            if (hdGov_raw <= 0) {
                document.getElementById('sd-results-box').style.display = 'none';
                return;
            }

            // ── Step 6: Compute for each direction independently
            function driftResult(hd_raw, label) {
                if (hd_raw <= 0) return null;
                let hd = hd_raw;
                let capped = false;
                if (hd > hc) { hd = hc; capped = true; }
                const w_raw = (hd_raw <= hc) ? 4 * hd : 4 * hd_raw * hd_raw / hc;
                const w = Math.min(w_raw, 8 * hc);          // never exceed 8hc
                const pd   = hd * gamma;                     // surcharge (psf)
                const pmax = pd + ps;                        // total (psf)
                return { hd, hd_raw, w, pd, pmax, capped };
            }

            const lee = driftResult(hdLeeward,  'Leeward');
            const win = driftResult(hdWindward, 'Windward');

            // Governing direction
            const govIsLee = (lee && (!win || lee.hd >= win.hd));
            const gov = govIsLee ? lee : win;

            // Fill leeward table
            function fillDriftTbody(tbodyId, res, hdRaw) {
                const tb = document.getElementById(tbodyId);
                if (!res) { tb.innerHTML = '<tr><td colspan="3" style="padding:8px 12px; color:var(--tx-muted); font-size:12px;">해당 없음 (≤ 0)</td></tr>'; return; }
                const rows = [
                    ['드리프트 높이 (산출)', 'h<sub>d,calc</sub>', hdRaw.toFixed(3)+' ft'],
                    ['적용 드리프트 높이',   'h<sub>d</sub>',      res.hd.toFixed(3)+' ft' + (res.capped ? ' ← h_c 제한' : '')],
                    ['드리프트 폭',          'w',                  res.w.toFixed(2)+' ft  /  '+(res.w*0.3048).toFixed(2)+' m'],
                    ['추가 드리프트 하중',   'p<sub>d</sub>',      res.pd.toFixed(2)+' psf  /  '+(res.pd*0.04788).toFixed(3)+' kPa'],
                    ['최대 설계 하중',       'p<sub>max</sub>',    res.pmax.toFixed(2)+' psf  /  '+(res.pmax*0.04788).toFixed(3)+' kPa'],
                ];
                tb.innerHTML = rows.map((r,i)=>`
                    <tr style="background:${i%2?'var(--bg-card)':'var(--bg-surface)'}">
                        <td style="padding:6px 10px; color:var(--tx-secondary); font-size:11px;">${r[0]}</td>
                        <td style="padding:6px 8px; color:var(--ac-main); font-weight:700; font-size:11px; white-space:nowrap;">${r[1]}</td>
                        <td style="padding:6px 10px; font-weight:700; color:var(--tx-primary); font-size:11px;">${r[2]}</td>
                    </tr>`).join('');
            }
            fillDriftTbody('sd-leeward-tbody',  lee, hdLeeward);
            fillDriftTbody('sd-windward-tbody', win, hdWindward);

            // Governing summary
            document.getElementById('sd-gov-hd').textContent   = gov.hd.toFixed(2);
            document.getElementById('sd-gov-w').textContent    = gov.w.toFixed(2);
            document.getElementById('sd-gov-pmax').textContent = gov.pmax.toFixed(2);

            document.getElementById('sd-results-box').style.display = 'block';

            // Auto-fill unit converter
            document.getElementById('sd-conv-psf').value = gov.pmax.toFixed(2);
            sdConvPsf(gov.pmax);

            // Draw diagram
            sdDrawDiagram({ ps, hb, hc, hr, lu, ll, lee, win, gov, govIsLee, gamma });
        }

        // ── Canvas Diagram ──────────────────────────────────────
        function sdDrawDiagram(d) {
            const canvas = document.getElementById('sd-canvas');
            const ctx    = canvas.getContext('2d');
            const CW = canvas.width, CH = canvas.height;
            ctx.clearRect(0, 0, CW, CH);

            const dark  = document.documentElement.getAttribute('data-theme') !== 'light';
            const bg    = dark ? '#1a1d27' : '#eef2ff';
            const grid  = dark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)';
            const wall  = dark ? '#5a637a' : '#94a3b8';
            const roof  = dark ? '#4ade80' : '#16a34a';
            const snow  = dark ? 'rgba(147,210,255,0.35)' : 'rgba(147,210,255,0.55)';
            const snowS = dark ? '#93d2ff' : '#3b82f6';
            const leeC  = dark ? '#26c6da' : '#0284c7';
            const winC  = dark ? '#4ade80' : '#16a34a';
            const txtC  = dark ? '#9ba3c0' : '#475569';
            const whtC  = dark ? '#e8eaf6' : '#1e293b';
            const dimC  = dark ? '#fbbf24' : '#b45309';

            // bg + grid
            ctx.fillStyle = bg; ctx.fillRect(0,0,CW,CH);
            for (let x=20;x<CW;x+=20){ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,CH);ctx.stroke();}
            for (let y=20;y<CH;y+=20){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(CW,y);ctx.stroke();}

            if (!d) {
                ctx.fillStyle=txtC; ctx.font='14px Inter,Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
                ctx.fillText('입력값을 입력하면 다이어그램이 생성됩니다', CW/2, CH/2);
                return;
            }

            // Layout proportions
            const PAD  = 44;
            const totalFt = d.lu + d.ll + 2;   // rough total horizontal extent
            const scale = (CW - PAD*2) / totalFt;
            const scaleV = (CH - PAD*2 - 20) / (d.hr * 1.7);

            const groundY = CH - PAD;
            const lowerRoofY  = groundY - (d.hr === 0 ? 80 : 0);  // same as upper if hr=0
            const upperRoofY  = groundY - d.hr * scaleV;
            const wallX       = PAD + d.ll * scale;   // wall between lower and upper

            // ── Roof lines ──
            ctx.strokeStyle = roof; ctx.lineWidth = 3;
            // Lower roof
            ctx.beginPath(); ctx.moveTo(PAD, lowerRoofY); ctx.lineTo(wallX, lowerRoofY); ctx.stroke();
            // Upper roof
            ctx.beginPath(); ctx.moveTo(wallX, upperRoofY); ctx.lineTo(CW - PAD, upperRoofY); ctx.stroke();
            // Wall
            ctx.beginPath(); ctx.moveTo(wallX, groundY); ctx.lineTo(wallX, upperRoofY); ctx.stroke();
            // Ground
            ctx.strokeStyle = wall; ctx.lineWidth = 2;
            ctx.beginPath(); ctx.moveTo(PAD, groundY); ctx.lineTo(CW - PAD, groundY); ctx.stroke();

            // ── Balanced snow on lower roof (hatched fill) ──
            const hbS = Math.min(d.hb * scaleV, lowerRoofY - upperRoofY - 4);
            ctx.fillStyle = snow; ctx.strokeStyle = snowS; ctx.lineWidth = 1;
            ctx.fillRect(PAD, lowerRoofY - hbS, d.ll * scale, hbS);
            ctx.strokeRect(PAD, lowerRoofY - hbS, d.ll * scale, hbS);
            // Balanced snow label
            ctx.fillStyle = snowS; ctx.font = 'bold 10px Inter,Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
            ctx.fillText(`p_s=${d.ps} psf`, PAD + d.ll*scale*0.5, lowerRoofY - hbS/2);

            // ── Leeward drift ──
            if (d.lee) {
                const wS  = Math.min(d.lee.w * scale, d.lu * scale);
                const hdS = d.lee.hd * scaleV;
                ctx.fillStyle = dark ? 'rgba(38,198,218,0.25)' : 'rgba(2,132,199,0.20)';
                ctx.beginPath();
                ctx.moveTo(wallX, upperRoofY - hdS);
                ctx.lineTo(wallX + wS, upperRoofY);
                ctx.lineTo(wallX, upperRoofY);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = leeC; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(wallX, upperRoofY - hdS);
                ctx.lineTo(wallX + wS, upperRoofY);
                ctx.stroke();
                // Labels
                ctx.fillStyle = leeC; ctx.font = 'bold 10px Inter,Arial'; ctx.textAlign = 'left'; ctx.textBaseline='bottom';
                ctx.fillText(`Leeward: hd=${d.lee.hd.toFixed(2)}ft`, wallX + 4, upperRoofY - hdS - 2);
                ctx.textBaseline='top';
                ctx.fillText(`w=${d.lee.w.toFixed(1)}ft`, wallX + 4, upperRoofY + 3);
                // p_max annotation
                ctx.font = 'bold 11px Inter,Arial'; ctx.fillStyle = dark?'#fff':'#0f172a'; ctx.textAlign='left'; ctx.textBaseline='middle';
                ctx.fillText(`p_max=${d.lee.pmax.toFixed(1)} psf`, wallX + 4, upperRoofY - hdS*0.5);
            }

            // ── Windward drift (on lower roof, near wall) ──
            if (d.win) {
                const wS  = Math.min(d.win.w * scale, d.ll * scale);
                const hdS = d.win.hd * scaleV;
                ctx.fillStyle = dark ? 'rgba(74,222,128,0.20)' : 'rgba(22,163,74,0.15)';
                ctx.beginPath();
                ctx.moveTo(wallX, lowerRoofY - hdS - hbS);
                ctx.lineTo(wallX - wS, lowerRoofY - hbS);
                ctx.lineTo(wallX, lowerRoofY - hbS);
                ctx.closePath(); ctx.fill();
                ctx.strokeStyle = winC; ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(wallX, lowerRoofY - hdS - hbS);
                ctx.lineTo(wallX - wS, lowerRoofY - hbS);
                ctx.stroke();
                // Labels
                ctx.fillStyle = winC; ctx.font = 'bold 10px Inter,Arial'; ctx.textAlign = 'right'; ctx.textBaseline='bottom';
                ctx.fillText(`Windward: hd=${d.win.hd.toFixed(2)}ft`, wallX - 4, lowerRoofY - hdS - hbS - 2);
                ctx.textBaseline='top';
                ctx.fillText(`w=${d.win.w.toFixed(1)}ft`, wallX - 4, lowerRoofY - hbS + 3);
                ctx.font = 'bold 11px Inter,Arial'; ctx.fillStyle = dark?'#fff':'#0f172a'; ctx.textAlign='right'; ctx.textBaseline='middle';
                ctx.fillText(`p_max=${d.win.pmax.toFixed(1)} psf`, wallX - 4, lowerRoofY - hdS*0.5 - hbS);
            }

            // ── Dimension annotations ──
            // hr dimension (vertical, right side)
            const dimX = CW - PAD + 14;
            ctx.strokeStyle = dimC; ctx.lineWidth = 1;
            ctx.beginPath(); ctx.moveTo(dimX, upperRoofY); ctx.lineTo(dimX, lowerRoofY); ctx.stroke();
            [upperRoofY, lowerRoofY].forEach(y => {
                ctx.beginPath(); ctx.moveTo(dimX-4,y); ctx.lineTo(dimX+4,y); ctx.stroke();
            });
            ctx.fillStyle = dimC; ctx.font = 'bold 10px Inter,Arial'; ctx.textAlign = 'left'; ctx.textBaseline='middle';
            ctx.fillText(`h_r=${d.hr}ft`, dimX+6, (upperRoofY+lowerRoofY)/2);

            // lu label
            ctx.fillStyle = dimC; ctx.font = '10px Inter,Arial'; ctx.textAlign='center'; ctx.textBaseline='top';
            ctx.fillText(`lu=${d.lu}ft`, wallX + d.lu*scale*0.5, upperRoofY + 4);
            // ll label
            ctx.fillText(`ll=${d.ll}ft`, PAD + d.ll*scale*0.5, lowerRoofY + 4);

            // Legend
            ctx.font = 'bold 11px Inter,Arial'; ctx.textAlign='left'; ctx.textBaseline='top';
            ctx.fillStyle=leeC; ctx.fillText('■ Leeward', PAD, 6);
            ctx.fillStyle=winC; ctx.fillText('■ Windward', PAD+90, 6);
            ctx.fillStyle=snowS; ctx.fillText('■ Balanced snow (p_s)', PAD+190, 6);
            if (d.govIsLee !== undefined) {
                ctx.fillStyle = whtC; ctx.fillText(`★ Governing: ${d.govIsLee?'Leeward':'Windward'}  p_max = ${d.gov.pmax.toFixed(1)} psf`, PAD, CH-PAD+18);
            }
        }
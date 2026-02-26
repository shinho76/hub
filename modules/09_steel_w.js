// ── 9. W-Shape Database ──
// ════════════════════════════════════════════════════════
        //  9. W-SHAPE DATABASE  (AISC v16.0 · 289 Sections)
        // ════════════════════════════════════════════════════════

        // SW_DATA: window._SW_DATA가 fetch 완료되면 채워짐
        // swGetData()로 항상 최신 배열을 참조
        function swGetData() {
            return window._SW_DATA || [];
        }

        let swLoaded = false;

        function swInit() {
            const data = swGetData();

            // 데이터가 아직 안 왔으면 최대 10초 재시도
            if (!data.length) {
                if (!window._swRetryCount) window._swRetryCount = 0;
                if (window._swRetryCount < 20) {
                    window._swRetryCount++;
                    const sel = document.getElementById('sw-select');
                    if (sel) {
                        sel.innerHTML = '<option value="">⏳ 데이터 로딩 중... 잠시 후 다시 선택해주세요</option>';
                    }
                    setTimeout(swInit, 500);
                } else {
                    const sel = document.getElementById('sw-select');
                    if (sel) sel.innerHTML = '<option value="">❌ 데이터 로드 실패 — 페이지를 새로고침 해주세요</option>';
                }
                return;
            }

            window._swRetryCount = 0;

            // 이미 옵션이 채워져 있으면 재주입 안 함
            const sel = document.getElementById('sw-select');
            if (!sel) return;
            if (sel.options.length > 1) {
                swLoaded = true;
                return;
            }

            // 드롭다운 옵션 채우기
            sel.innerHTML = '<option value="">— 형강을 선택하세요 (W형강 289개) —</option>';
            data.forEach(s => {
                const o = document.createElement('option');
                o.value = s.label_in;
                o.textContent = `${s.label_in}  /  ${s.label_mm || ''}`;
                sel.appendChild(o);
            });
            swLoaded = true;
        }

        function swSearch(q) {
            const box = document.getElementById('sw-results');
            const up  = q.toUpperCase().replace(/\s/g, '');
            if (!up) { box.style.display = 'none'; return; }

            const data = swGetData();
            if (!data.length) {
                box.innerHTML = '<div style="padding:10px 14px; color:var(--tx-muted); font-size:13px;">⏳ 데이터 로딩 중...</div>';
                box.style.display = 'block';
                return;
            }

            const hits = data.filter(s =>
                s.label_in.toUpperCase().includes(up) ||
                (s.label_mm || '').toUpperCase().includes(up)
            );
            if (!hits.length) { box.innerHTML = '<div style="padding:10px 14px; color:var(--tx-muted); font-size:13px;">검색 결과 없음</div>'; box.style.display = 'block'; return; }

            box.innerHTML = hits.slice(0, 20).map(s => `
                <div onclick="swLoadFromSearch('${s.label_in}')"
                     style="padding:8px 14px; cursor:pointer; font-size:13px; font-weight:600;
                            border-bottom:1px solid var(--bd-subtle); color:var(--tx-primary);"
                     onmouseover="this.style.background='var(--bg-hover)'"
                     onmouseout="this.style.background=''">
                    <span style="color:var(--ac-main);">${s.label_in}</span>
                    <span style="color:var(--tx-muted); margin-left:8px; font-weight:400;">${s.label_mm || ''}</span>
                    <span style="color:var(--tx-muted); margin-left:8px; font-size:11px;">${s.W_lbft || ''} lb/ft · ${s.W_kgm || ''} kg/m</span>
                </div>
            `).join('');
            if (hits.length > 20) box.innerHTML += `<div style="padding:6px 14px; font-size:11px; color:var(--tx-muted);">+${hits.length-20}개 더 있음 — 검색어를 더 입력하세요</div>`;
            box.style.display = 'block';
        }

        function swLoadFromSearch(label) {
            document.getElementById('sw-search').value = label;
            document.getElementById('sw-results').style.display = 'none';
            document.getElementById('sw-select').value = label;
            swLoad(label);
        }

        function swLoad(label) {
            if (!label) return;
            const data = swGetData();
            const s = data.find(x => x.label_in === label);
            if (!s) return;

            // Badge
            const badge = document.getElementById('sw-badge');
            badge.style.display = 'block';
            document.getElementById('sw-badge-in').textContent = s.label_in;
            document.getElementById('sw-badge-mm').textContent = s.label_mm || '';
            document.getElementById('sw-badge-wt').textContent =
                (s.W_lbft ? s.W_lbft + ' lb/ft' : '') +
                (s.W_kgm  ? '  ·  ' + s.W_kgm + ' kg/m' : '');

            document.getElementById('sw-empty').style.display = 'none';
            document.getElementById('sw-main').style.display  = 'block';

            swFillDimTable(s);
            swFillStrongTable(s);
            swFillWeakTable(s);
            swFillTorsTable(s);
            swFillSlenTable(s);
            swDrawCanvas(s);
        }

        // ── Table helpers ──────────────────────────────────────
        function swFmt(v, dec) {
            if (v == null) return '—';
            if (dec === 0) return Math.round(v).toLocaleString('en-US');
            return Number(v).toLocaleString('en-US', {minimumFractionDigits:dec, maximumFractionDigits:dec});
        }

        function swMakeRow(name, sym, inVal, inUnit, siVal, siUnit, dec) {
            const ir = (inVal != null) ? `${swFmt(inVal, dec)} <span style="color:var(--tx-muted);font-size:10px;">${inUnit}</span>` : '—';
            const sr = (siVal != null) ? `${swFmt(siVal, dec)} <span style="color:var(--tx-muted);font-size:10px;">${siUnit}</span>` : '—';
            return `<tr>
                <td style="padding:7px 12px; border-bottom:1px solid var(--bd-subtle); color:var(--tx-secondary); font-size:12px;">${name}</td>
                <td style="padding:7px 8px; border-bottom:1px solid var(--bd-subtle); text-align:center; font-weight:700; color:var(--ac-main); font-size:12px; white-space:nowrap;">${sym}</td>
                <td style="padding:7px 12px; border-bottom:1px solid var(--bd-subtle); text-align:right; font-weight:700; color:var(--tx-primary); font-size:12px;">${ir}</td>
                <td style="padding:7px 12px; border-bottom:1px solid var(--bd-subtle); text-align:right; font-weight:700; color:var(--val-pos); font-size:12px;">${sr}</td>
            </tr>`;
        }

        function swSingleRow(name, sym, val) {
            return `<tr>
                <td style="padding:7px 12px; border-bottom:1px solid var(--bd-subtle); color:var(--tx-secondary); font-size:12px;">${name}</td>
                <td style="padding:7px 8px; border-bottom:1px solid var(--bd-subtle); text-align:center; font-weight:700; color:var(--ac-main); font-size:12px;">${sym}</td>
                <td style="padding:7px 12px; border-bottom:1px solid var(--bd-subtle); text-align:right; font-weight:700; color:var(--tx-primary); font-size:12px;" colspan="2">
                    ${val != null ? swFmt(val, 2) : '—'}
                </td>
            </tr>`;
        }

        // ── Dimension Table ────────────────────────────────────
        function swFillDimTable(s) {
            document.getElementById('sw-dim-body').innerHTML = [
                swMakeRow('단면적 (Cross-sect. Area)',     'A',      s.A,      'in²',  s.A_mm,    'mm²',  1),
                swMakeRow('전체 깊이 (Total Depth)',       'd',      s.d,      'in',   s.d_mm,    'mm',   3),
                swMakeRow('플랜지 폭 (Flange Width)',      'b<sub>f</sub>',   s.bf,     'in',   s.bf_mm,   'mm',   3),
                swMakeRow('복부 두께 (Web Thickness)',     't<sub>w</sub>',   s.tw,     'in',   s.tw_mm,   'mm',   3),
                swMakeRow('½ 복부 두께 (Half Web)',        't<sub>w</sub>/2', s.twh,    'in',   s.twh_mm,  'mm',   4),
                swMakeRow('플랜지 두께 (Flange Thick.)',  't<sub>f</sub>',   s.tf,     'in',   s.tf_mm,   'mm',   3),
                swMakeRow('필렛 k (설계값)',               'k<sub>des</sub>', s.kdes,   'in',   s.kdes_mm, 'mm',   3),
                swMakeRow('필렛 k (실측값)',               'k<sub>det</sub>', s.kdet,   'in',   s.kdet_mm, 'mm',   4),
                swMakeRow('볼트 게이지 k₁',               'k<sub>1</sub>',   s.k1,     'in',   s.k1_mm,   'mm',   4),
                swMakeRow('순 복부 높이 (Clear Web)',      'T',      s.T,      'in',   s.T_mm,    'mm',   1),
                swMakeRow('Workable Gage (내측)',          'WG<sub>i</sub>', s.WGi,  'in',   s.WGi_mm,  'mm',   3),
                swMakeRow('Workable Gage (외측)',          'WG<sub>o</sub>', s.WGo,  'in',   s.WGo_mm,  'mm',   3),
            ].join('');
        }

        // ── Strong Axis ────────────────────────────────────────
        function swFillStrongTable(s) {
            document.getElementById('sw-strong-body').innerHTML = [
                swMakeRow('단면 2차 모멘트',    'I<sub>x</sub>', s.Ix,  'in⁴',  s.Ix_mm, '×10⁶mm⁴', 0),
                swMakeRow('소성 단면 계수',     'Z<sub>x</sub>', s.Zx,  'in³',  s.Zx_mm, '×10³mm³',  0),
                swMakeRow('탄성 단면 계수',     'S<sub>x</sub>', s.Sx,  'in³',  s.Sx_mm, '×10³mm³',  0),
                swMakeRow('단면 회전 반경',     'r<sub>x</sub>', s.rx,  'in',   s.rx_mm, 'mm',        2),
            ].join('');
        }

        // ── Weak Axis ──────────────────────────────────────────
        function swFillWeakTable(s) {
            document.getElementById('sw-weak-body').innerHTML = [
                swMakeRow('단면 2차 모멘트',    'I<sub>y</sub>', s.Iy,  'in⁴',  s.Iy_mm, '×10⁶mm⁴', 0),
                swMakeRow('소성 단면 계수',     'Z<sub>y</sub>', s.Zy,  'in³',  s.Zy_mm, '×10³mm³',  0),
                swMakeRow('탄성 단면 계수',     'S<sub>y</sub>', s.Sy,  'in³',  s.Sy_mm, '×10³mm³',  0),
                swMakeRow('단면 회전 반경',     'r<sub>y</sub>', s.ry,  'in',   s.ry_mm, 'mm',        2),
            ].join('');
        }

        // ── Torsion + LTB ──────────────────────────────────────
        function swFillTorsTable(s) {
            document.getElementById('sw-tors-body').innerHTML = [
                swMakeRow('비틀림 상수',          'J',               s.J,   'in⁴',  s.J_mm,   '×10³mm⁴', 1),
                swMakeRow('뒤틀림 상수',           'C<sub>w</sub>',   s.Cw,  'in⁶',  s.Cw_mm,  '×10⁹mm⁶', 0),
                swMakeRow('정규화 뒤틀림 함수',    'W<sub>no</sub>',  s.Wno, 'in²',  null,      '—',        2),
                swMakeRow('등가 반경 (LTB)',        'r<sub>ts</sub>',  s.rts, 'in',   s.rts_mm, 'mm',        2),
                swMakeRow('플랜지 중심간 거리',     'h<sub>o</sub>',   s.ho,  'in',   s.ho_mm,  'mm',        1),
            ].join('');
        }

        // ── Slenderness ────────────────────────────────────────
        function swFillSlenTable(s) {
            document.getElementById('sw-slen-body').innerHTML = [
                swSingleRow('플랜지 세장비 (Flange)', 'b<sub>f</sub> / 2t<sub>f</sub>', s.bf2tf),
                swSingleRow('복부 세장비 (Web)',       'h / t<sub>w</sub>',              s.htw),
            ].join('');
        }

        // ── Canvas 단면도 ──────────────────────────────────────
        function swDrawCanvas(s) {
            const canvas = document.getElementById('sw-canvas');
            const ctx    = canvas.getContext('2d');
            const CW = canvas.width, CH = canvas.height;
            ctx.clearRect(0, 0, CW, CH);

            const dark   = document.documentElement.getAttribute('data-theme') !== 'light';
            const bg     = dark ? '#1a1d27' : '#eef2ff';
            const steel  = dark ? '#26c6da' : '#0284c7';
            const fill   = dark ? 'rgba(38,198,218,0.13)' : 'rgba(2,132,199,0.09)';
            const axis   = dark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.10)';
            const dimC   = dark ? '#fbbf24' : '#b45309';
            const txtC   = dark ? '#9ba3c0' : '#4a5580';
            const white  = dark ? '#e8eaf6' : '#1a1f36';

            // bg
            ctx.fillStyle = bg; ctx.fillRect(0,0,CW,CH);

            const d=s.d||1, bf=s.bf||1, tw=s.tw||0.05, tf=s.tf||0.05;
            const PAD = 48;
            const scX = (CW - PAD*2) / bf;
            const scY = (CH - PAD*2) / d;
            const sc  = Math.min(scX, scY) * 0.80;

            const cx=CW/2, cy=CH/2;
            const dS=d*sc, bfS=bf*sc, twS=tw*sc, tfS=tf*sc;
            const top=cy-dS/2, bot=cy+dS/2;
            const L=cx-bfS/2, R=cx+bfS/2, wL=cx-twS/2, wR=cx+twS/2;

            // ── Draw section ──
            ctx.fillStyle = fill; ctx.strokeStyle = steel; ctx.lineWidth = 1.8;

            // Top flange
            swRect(ctx, L, top, bfS, tfS);
            // Bot flange
            swRect(ctx, L, bot-tfS, bfS, tfS);
            // Web
            swRect(ctx, wL, top+tfS, twS, dS-2*tfS);

            // ── Fillet roundings (visual) at web-flange junction ──
            const kr = Math.min((s.kdes||0)*sc - tfS, twS*0.8, 8);
            if (kr > 1) {
                ctx.fillStyle = fill; ctx.strokeStyle = steel; ctx.lineWidth = 1;
                // 4 fillets
                [[wL, top+tfS, 1, 1],[wR, top+tfS, -1, 1],
                 [wL, bot-tfS, 1,-1],[wR, bot-tfS, -1,-1]].forEach(([fx,fy,sx2,sy2])=>{
                    ctx.beginPath();
                    ctx.moveTo(fx, fy);
                    ctx.quadraticCurveTo(fx+sx2*kr*0.5, fy+sy2*kr*0.5, fx+sx2*kr, fy+sy2*kr);
                    ctx.lineTo(fx, fy+sy2*kr);
                    ctx.closePath();
                    ctx.fill();
                });
            }

            // ── Center axes ──
            ctx.setLineDash([5,4]); ctx.strokeStyle=axis; ctx.lineWidth=1;
            ctx.beginPath(); ctx.moveTo(cx, PAD*0.3); ctx.lineTo(cx, CH-PAD*0.3); ctx.stroke();
            ctx.beginPath(); ctx.moveTo(PAD*0.3, cy); ctx.lineTo(CW-PAD*0.3, cy); ctx.stroke();
            ctx.setLineDash([]);

            // ── Dimension annotations ──
            ctx.font = 'bold 10px Inter,Arial';

            // Depth d  (right side, vertical arrow)
            swDimV(ctx, R+8, top, bot, `d = ${d}"`, dimC, 'right');
            // Flange width bf (top, horizontal)
            swDimH(ctx, L, R, top-10, `b\u2091 = ${bf}"`, dimC, 'top');
            // Half web tw/2 label inside web
            if (twS > 18) {
                ctx.fillStyle=txtC; ctx.font='9px Inter,Arial'; ctx.textAlign='center'; ctx.textBaseline='middle';
                ctx.fillText(`t\u1D57 = ${tw}"`, cx, cy);
            }
            // tf label (left of top flange)
            ctx.fillStyle=dimC; ctx.font='bold 9px Inter,Arial'; ctx.textAlign='right'; ctx.textBaseline='middle';
            ctx.fillText(`t\u2071 = ${tf}"`, L-3, top+tfS/2);

            // T (clear web = top-of-bottom-flange to bottom-of-top-flange) left side
            if (s.T) swDimV(ctx, L-8, top+tfS, bot-tfS, `T = ${s.T}"`, txtC, 'left');

            // Workable gage on bottom flange
            if (s.WGi && bfS > 60) {
                const wg = s.WGi * sc / 2; // half each side
                ctx.strokeStyle = dimC; ctx.lineWidth=1; ctx.setLineDash([3,3]);
                ctx.beginPath(); ctx.moveTo(cx-wg, bot-tfS*0.5); ctx.lineTo(cx+wg, bot-tfS*0.5); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle=dimC; ctx.font='8px Inter,Arial'; ctx.textAlign='center'; ctx.textBaseline='bottom';
                ctx.fillText(`WG=${s.WGi}"`, cx, bot-tfS*0.5-1);
            }

            // k dimension (fillet)
            if (s.kdes) {
                const kS = s.kdes * sc;
                ctx.strokeStyle='rgba(251,191,36,0.5)'; ctx.lineWidth=1; ctx.setLineDash([2,3]);
                ctx.beginPath(); ctx.moveTo(wL, top); ctx.lineTo(wL, top+kS); ctx.stroke();
                ctx.setLineDash([]);
                ctx.fillStyle=dimC; ctx.font='8px Inter,Arial'; ctx.textAlign='left'; ctx.textBaseline='middle';
                ctx.fillText(`k=${s.kdes}"`, wR+3, top+kS/2);
            }

            // ── Shape label ──
            ctx.fillStyle=white; ctx.font='bold 12px Inter,Arial'; ctx.textAlign='center'; ctx.textBaseline='top';
            ctx.fillText(s.label_in, cx, 4);
            ctx.font='10px Inter,Arial'; ctx.fillStyle=txtC;
            ctx.fillText(s.label_mm||'', cx, 18);
            // Weight
            ctx.font='9px Inter,Arial';
            ctx.fillText(`${s.W_lbft||''} lb/ft · ${s.W_kgm||''} kg/m`, cx, 30);
            // Area label
            ctx.fillText(`A = ${s.A||''} in² = ${s.A_mm ? (s.A_mm/100).toFixed(0)+'cm²' : ''}`, cx, CH-10);
        }

        function swRect(ctx, x, y, w, h) {
            ctx.beginPath(); ctx.rect(x,y,w,h); ctx.fill(); ctx.stroke();
        }

        function swDimV(ctx, x, y1, y2, label, color, side) {
            ctx.strokeStyle=color; ctx.lineWidth=1;
            ctx.beginPath(); ctx.moveTo(x,y1); ctx.lineTo(x,y2); ctx.stroke();
            [y1,y2].forEach(y=>{ ctx.beginPath(); ctx.moveTo(x-4,y); ctx.lineTo(x+4,y); ctx.stroke(); });
            ctx.fillStyle=color; ctx.font='bold 9px Inter,Arial';
            ctx.textBaseline='middle';
            ctx.textAlign = (side==='right') ? 'left' : 'right';
            ctx.fillText(label, x + (side==='right' ? 6 : -6), (y1+y2)/2);
        }

        function swDimH(ctx, x1, x2, y, label, color, side) {
            ctx.strokeStyle=color; ctx.lineWidth=1;
            ctx.beginPath(); ctx.moveTo(x1,y); ctx.lineTo(x2,y); ctx.stroke();
            [x1,x2].forEach(x=>{ ctx.beginPath(); ctx.moveTo(x,y-4); ctx.lineTo(x,y+4); ctx.stroke(); });
            ctx.fillStyle=color; ctx.font='bold 9px Inter,Arial'; ctx.textAlign='center';
            ctx.textBaseline = (side==='top') ? 'bottom' : 'top';
            ctx.fillText(label, (x1+x2)/2, y + (side==='top' ? -4 : 4));
        }
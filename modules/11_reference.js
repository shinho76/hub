// ── 11. Reference Table ──
// --- 6. REFERENCE TABLE RENDERING ---
        // (Existing code for Reference Table... no changes needed)

        function renderReferenceTable() {
            let currentCategory = null;
            let html = `
                <div class="overflow-x-auto">
                    <table class="ref-table w-full text-sm">
                        <thead>
                            <tr>
                                <th class="w-1/4">CATEGORY</th>
                                <th class="w-1/4">TO CONVERT</th>
                                <th class="w-1/4">TO</th>
                                <th class="w-1/4">MULTIPLY BY</th>
                            </tr>
                        </thead>
                        <tbody>
            `;
            
            REFERENCE_CONVERSION_DATA.forEach(row => {
                const categoryDisplay = row.category ? row.category.toUpperCase() : '';
                
                if (row.category) {
                    currentCategory = row.category;
                }
                
                html += `
                    <tr>
                        <td style="${row.category ? 'font-weight:600; color:var(--ac-main);' : 'color:var(--tx-muted); font-style:italic;'}">${categoryDisplay}</td>
                        <td style="color:var(--tx-primary);">${row.convertFrom.replace(/\$/g, '')}</td>
                        <td style="color:var(--tx-primary);">${row.convertTo.replace(/\$/g, '')}</td>
                        <td class="font-mono text-right text-green-400">${row.factor.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 5 })}</td>
                    </tr>
                `;
            });

            html += `
                        </tbody>
                    </table>
                </div>
            `;

            ELEMENTS.referenceTableContainer.innerHTML = html;
        }


        // ===== DARK / LIGHT MODE TOGGLE =====
        // CSS 변수 기반 — data-theme attribute만 토글하면 됨
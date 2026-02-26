// ── 1. Unit Conversion ──
// --- 1. UNIT CONVERSION (SYNCHRONOUS) ---
        // (Existing code for Unit Conversion... no changes needed)
        // mm² → mm<sup>2</sup> 표기 변환 헬퍼
        function formatUnitLabel(label) {
            return label
                .replace(/mm²/g, 'mm<sup>2</sup>')
                .replace(/cm²/g, 'cm<sup>2</sup>')
                .replace(/m²/g, 'm<sup>2</sup>')
                .replace(/ft²/g, 'ft<sup>2</sup>')
                .replace(/in²/g, 'in<sup>2</sup>')
                .replace(/mm2/g, 'mm<sup>2</sup>')
                .replace(/in2/g, 'in<sup>2</sup>')
                .replace(/ft2/g, 'ft<sup>2</sup>')
                .replace(/kN\/m²/g, 'kN/m<sup>2</sup>')
                .replace(/kip\/ft²/g, 'kip/ft<sup>2</sup>')
                .replace(/N\/m²/g, 'N/m<sup>2</sup>');
        }

        function renderUnitConversion() {
            // 총 7열 고정 그리드
            // 1행: LENGTH(1) + AREA(1) + FORCE(1) + STRESSES(1) + MOMENTS(1) + UNIFORM LINEAR(1) + UNIFORM AREA(1) = 7열
            // AREA는 1열, 모든 카테고리 동일한 1열씩 배치
            const outerWrap = document.getElementById('unit-conversion-list');
            let html = '<div style="display:grid; grid-template-columns:repeat(7,minmax(0,1fr)); gap:10px;">';
            
            UNIT_CONVERSION_GROUPS.forEach((group, groupIndex) => {
                const groupId = `unit-group-${groupIndex}`;
                
                let initialBaseValue = (group.category === 'AREA' || group.category === 'LENGTH') ? 1 : 100;

                html += `<div id="${groupId}" class="uc-category">`;
                html += `<div class="uc-category-title">${group.category}</div>`;
                html += `<div style="display:flex; flex-direction:column; gap:6px;">`;

                for (const unitCode in group.units) {
                    const unitData = group.units[unitCode];
                    const isInputable = unitData.inputable !== false;
                    const precision = unitData.precision !== undefined ? unitData.precision : 4;
                    let initialValue = '';
                    if (!unitData.virtual) {
                        initialValue = (initialBaseValue * unitData.factor).toFixed(precision);
                    }

                    if (unitCode === 'ft-in') {
                        const { feet, inches } = convertMetersToFeetInches(initialBaseValue);
                        html += `
                        <div class="uc-cell">
                            <label>${formatUnitLabel(unitData.label)}</label>
                            <div style="display:flex; gap:4px;">
                                <div style="flex:1;">
                                    <input type="text" id="ft-in-ft" value="${feet}"
                                        oninput="syncConvertUnits('${groupId}','ft-in')"
                                        style="text-align:center;" inputmode="numeric" placeholder="ft">
                                    <div style="font-size:10px; color:var(--tx-muted); text-align:center; margin-top:1px;">ft</div>
                                </div>
                                <div style="flex:1;">
                                    <input type="text" id="ft-in-in" value="${inches.toFixed(precision)}"
                                        oninput="syncConvertUnits('${groupId}','ft-in')"
                                        style="text-align:center;" inputmode="numeric" placeholder="in">
                                    <div style="font-size:10px; color:var(--tx-muted); text-align:center; margin-top:1px;">in</div>
                                </div>
                            </div>
                        </div>`;
                    } else if (isInputable) {
                        html += `
                        <div class="uc-cell">
                            <label for="${groupId}-${unitCode}">${formatUnitLabel(unitData.label)}</label>
                            <input type="text" id="${groupId}-${unitCode}" value="${initialValue}"
                                oninput="syncConvertUnits('${groupId}','${unitCode}')"
                                style="text-align:center;" inputmode="numeric">
                        </div>`;
                    } else {
                        html += `
                        <div class="uc-cell">
                            <label>${formatUnitLabel(unitData.label)}</label>
                            <div id="${groupId}-${unitCode}" class="uc-readonly">${initialValue}</div>
                        </div>`;
                    }
                }
                html += `</div></div>`;
            });

            outerWrap.innerHTML = html + '</div>';
        }

        /**
         * Calculates and synchronizes all unit fields within a category based on the single changed input.
         */
        function syncConvertUnits(groupId, inputUnitCode) {
            const group = UNIT_CONVERSION_GROUPS.find((g, index) => `unit-group-${index}` === groupId);
            if (!group) return;

            // 1. Calculate the value in the base unit (baseValue)
            let baseValue = 0;

            if (inputUnitCode === 'ft-in') {
                const ftElement = document.getElementById(`ft-in-ft`);
                const inElement = document.getElementById(`ft-in-in`);
                
                const feet = cleanParseFloat(ftElement.value);
                const inches = cleanParseFloat(inElement.value);
                
                baseValue = convertFeetInchesToMeters(feet, inches);

            } else {
                const inputElement = document.getElementById(`${groupId}-${inputUnitCode}`);
                const inputValue = cleanParseFloat(inputElement.value);

                if (inputValue > 0) {
                    const inputFactor = group.units[inputUnitCode].factor;
                    baseValue = inputValue / inputFactor;
                }
            }
            
            // 2. Convert the base value to all other units and update the fields
            for (const unitCode in group.units) {
                const unitData = group.units[unitCode];
                const targetElementId = `${groupId}-${unitCode}`;
                const precision = unitData.precision !== undefined ? unitData.precision : 4;
                
                if (unitCode === inputUnitCode && inputUnitCode !== 'ft-in') {
                    continue;
                }
                
                if (unitData.virtual) {
                    if (unitCode === 'ft-in') {
                        const { feet, inches } = convertMetersToFeetInches(baseValue);
                        
                        if (inputUnitCode !== 'ft-in') {
                            document.getElementById('ft-in-ft').value = feet.toFixed(0);
                            document.getElementById('ft-in-in').value = inches.toFixed(precision);
                        }
                    }
                } else {
                    const targetElement = document.getElementById(targetElementId);
                    const targetFactor = group.units[unitCode].factor;
                    const newValue = baseValue * targetFactor;
                    
                    const valueToDisplay = (baseValue === 0) ? 
                        (unitData.inputable ? '' : '0.0000') : 
                        newValue.toFixed(precision);

                    if (unitData.inputable) {
                        targetElement.value = valueToDisplay;
                    } else {
                        targetElement.textContent = valueToDisplay;
                    }
                }
            }
        }
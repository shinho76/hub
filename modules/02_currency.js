// ── 2. Currency Exchange ──
// --- 2. CURRENCY EXCHANGE (REAL-TIME FETCH ADDED) ---
        // (Existing code for Currency Exchange... no changes needed)

        function renderCurrencyCards() {
            let html = '';
            // Iterate over the keys in the defined order and skip USD/KRW (which are inputs)
            for (const code in CURRENCY_RATES) {
                if (code === 'USD' || code === 'KRW') continue; // Skip input currencies
                
                const data = CURRENCY_RATES[code];
                html += `
                    <div class="currency-card">
                        <p style="font-size:11px; font-weight:500; color:var(--tx-secondary); margin-bottom:4px;">${code} - ${data.name}</p>
                        <!-- Initial content will be set by calculateCurrency() -->
                        <p id="rate-${code}" style="font-size:1.35rem; font-weight:700; color:var(--tx-primary);">${data.symbol} 0.00</p>
                    </div>
                `;
            }
            ELEMENTS.currencyResults.innerHTML = html;
        }

        /**
         * Calculates currency based on the input field that triggered the change.
         * @param {string} baseCode - The currency code (USD or KRW) that was just edited.
         */
        function calculateCurrency(baseCode) {
            let usdAmount = 0;
            
            // 1. Determine the base USD amount from the changed input
            if (baseCode === 'USD') {
                const inputValue = cleanParseFloat(ELEMENTS.currencyInputUSD.value);
                usdAmount = inputValue;
            } else if (baseCode === 'KRW') {
                const inputValue = cleanParseFloat(ELEMENTS.currencyInputKRW.value);
                const krwRate = CURRENCY_RATES['KRW'].rate;
                // Only proceed if a valid, non-mock rate is present (default is 1300)
                if (krwRate > 0) {
                    usdAmount = inputValue / krwRate; // Convert KRW input to USD base
                } else {
                    return; // Avoid division by zero or invalid calculations
                }
            } else {
                usdAmount = cleanParseFloat(ELEMENTS.currencyInputUSD.value);
                baseCode = 'USD';
            }

            // 2. Update all currency displays, including the other input field
            for (const code in CURRENCY_RATES) {
                const data = CURRENCY_RATES[code];
                const convertedValue = usdAmount * data.rate;
                const precision = data.decimal !== undefined ? data.decimal : 2;
                
                if (code === 'USD' && baseCode !== 'USD') {
                    ELEMENTS.currencyInputUSD.value = formatNumber(convertedValue, precision);
                } 
                else if (code === 'KRW' && baseCode !== 'KRW') {
                    ELEMENTS.currencyInputKRW.value = formatNumber(convertedValue, precision);
                } 
                else if (code !== 'USD' && code !== 'KRW') { 
                    const element = document.getElementById(`rate-${code}`);
                    if (element) {
                        element.textContent = data.symbol + ' ' + formatNumber(convertedValue, precision);
                    }
                }
            }
        }

        /**
         * Fetches real-time exchange rates using the Gemini API and Google Search grounding.
         */
        async function fetchExchangeRate() {
            const loadingDiv = document.getElementById('currency-loading');
            const citationDiv = document.getElementById('currency-citation');
            
            if (loadingDiv) loadingDiv.style.display = 'block';
            if (citationDiv) citationDiv.innerHTML = '';

            // Disable inputs during fetch
            ELEMENTS.currencyInputUSD.disabled = true;
            ELEMENTS.currencyInputKRW.disabled = true;

            const systemPrompt = "You are a precise data extraction tool for financial markets. Your task is to find the official, real-time exchange rate of the US Dollar (USD) to the South Korean Won (KRW). You MUST use Google Search grounding. Respond ONLY with the numerical value of 1 USD expressed in KRW. Do not include any currency symbols, text, or extraneous information. Only the number, which is typically a four-digit number around 1,400 to 1,500.";
            const userQuery = "Real-time exchange rate: 1 USD to KRW (한국 원화)";

            const payload = {
                contents: [{ parts: [{ text: userQuery }] }],
                tools: [{ "google_search": {} }], 
                systemInstruction: { parts: [{ text: systemPrompt }] },
            };

            try {
                const apiKey = ""; // API Key injected by environment
                const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-preview-09-2025:generateContent?key=${apiKey}`;

                const response = await fetchWithBackoff(apiUrl, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const result = await response.json();
                const text = result.candidates?.[0]?.content?.parts?.[0]?.text;
                
                if (text) {
                    // Extract number safely (handling commas like 1,475.00)
                    const cleanedText = text.replace(/,/g, '');
                    // Match a number that looks like a rate (digits, optional dot, digits)
                    const match = cleanedText.match(/(\d+(\.\d+)?)/);
                    let numericRate = 0;
                    
                    if (match) {
                        numericRate = parseFloat(match[0]);
                    }
                    
                    // Safety check: Rate should be reasonable for KRW (e.g. > 1000) to avoid '475' error
                    if (!isNaN(numericRate) && numericRate > 1000 && numericRate < 3000) {
                        // Update the global rate object
                        if (CURRENCY_RATES['KRW']) {
                            CURRENCY_RATES['KRW'].rate = numericRate;
                        }
                        
                        // Extract citation if available
                        const groundingMetadata = result.candidates?.[0]?.groundingMetadata;
                        let sources = [];
                        if (groundingMetadata && groundingMetadata.groundingAttributions) {
                            sources = groundingMetadata.groundingAttributions
                                .map(attr => ({ uri: attr.web?.uri, title: attr.web?.title }))
                                .filter(s => s.uri);
                        }

                        if (citationDiv && sources.length > 0) {
                            let citationHtml = '<p style="font-size:11px; color:var(--ac-main); margin-top:6px;">Source: ';
                            sources.forEach((source, index) => {
                                citationHtml += `<a href="${source.uri}" target="_blank" style="text-decoration:underline; color:var(--ac-main);">${source.title || 'Link'}</a>${index < sources.length - 1 ? ', ' : ''}`;
                            });
                            citationHtml += '</p>';
                            citationDiv.innerHTML = citationHtml;
                        }

                    } else {
                        console.warn("Fetched rate seems invalid:", numericRate, text);
                        // Fallback to a more realistic recent average if fetch fails sanity check
                        if (CURRENCY_RATES['KRW']) CURRENCY_RATES['KRW'].rate = 1470.00;
                    }
                }

            } catch (error) {
                console.error("Error fetching real-time exchange rates:", error);
                // Fallback on error
                if (CURRENCY_RATES['KRW']) CURRENCY_RATES['KRW'].rate = 1470.00;
            } finally {
                if (loadingDiv) loadingDiv.style.display = 'none';
                ELEMENTS.currencyInputUSD.disabled = false;
                ELEMENTS.currencyInputKRW.disabled = false;
                // Refresh UI with the (potentially updated) rate
                calculateCurrency('USD'); 
            }
        }
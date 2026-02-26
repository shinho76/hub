// ── Shared Constants & Data Definitions ──
// --- CONSTANTS & HELPER FUNCTIONS ---
        const METER_TO_INCH = 39.3700787; // 1 m = 39.3700787 in
        const INCH_TO_METER = 1 / METER_TO_INCH;
        const INCHES_PER_FOOT = 12;

        // Conversion factors
        const MPA_TO_KSI = 1 / 6.89476; // 1 MPa to ksi
        const KSI_TO_MPA = 6.89476; // 1 ksi to MPa
        const MM_TO_IN = 1 / 25.4; // 1 mm to in
        const IN_TO_MM = 25.4; // 1 in to mm
        const MM2_PER_M_TO_IN2_PER_FT = 0.000488243; // 1 mm²/m to in²/ft
        const IN2_PER_FT_TO_MM2_PER_M = 1 / MM2_PER_M_TO_IN2_PER_FT; // 1 in²/ft to mm²/m
        const KG_PER_CM2_TO_PSI = 14.2233; // 1 kgf/cm² to psi (approx, not used in this app but good to note)
        const KN_TO_KIP = 0.2248; // 1 kN to kip

        /**
         * Converts meters to total feet and remaining inches.
         */
        function convertMetersToFeetInches(meters) {
            if (isNaN(meters) || meters < 0) return { feet: 0, inches: 0 };
            const totalInches = meters * METER_TO_INCH;
            const feet = Math.floor(totalInches / INCHES_PER_FOOT);
            const inches = totalInches % INCHES_PER_FOOT;
            return { feet, inches };
        }

        /**
         * Converts feet and inches to meters.
         */
        function convertFeetInchesToMeters(feet, inches) {
            // Safely parse values, defaulting to 0 for non-numeric input
            const safeFeet = cleanParseFloat(feet);
            const safeInches = cleanParseFloat(inches);
            const totalInches = (safeFeet * INCHES_PER_FOOT) + safeInches;
            return totalInches * INCH_TO_METER;
        }

        /**
         * Cleans input string by removing commas, then parses to float.
         * @param {string} value The input string value.
         * @returns {number} Cleaned and parsed float, or 0 if invalid.
         */
        function cleanParseFloat(value) {
            if (typeof value === 'number') return value;
            const cleaned = value.toString().replace(/,/g, '');
            const parsed = parseFloat(cleaned);
            // Allow negative inputs only for specific cases (like temperature), but for structural inputs default to non-negative
            return (isNaN(parsed) || parsed < 0) ? 0 : parsed;
        }

        /**
         * Formats a number with comma separators.
         * @param {number} num The number to format.
         * @param {number} precision Decimal places.
         * @returns {string} Formatted string.
         */
        function formatNumber(num, precision) {
            // Use maximumFractionDigits: precision to prevent trailing zeros when input is exact integer
            return num.toLocaleString('en-US', { minimumFractionDigits: precision, maximumFractionDigits: precision });
        }

        /**
         * Exponential backoff for API calls.
         */
        async function fetchWithBackoff(url, options, maxRetries = 5) {
            for (let i = 0; i < maxRetries; i++) {
                try {
                    const response = await fetch(url, options);
                    if (response.status === 429 && i < maxRetries - 1) {
                        const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
                        await new Promise(resolve => setTimeout(resolve, delay));
                        continue;
                    }
                    if (!response.ok) {
                        throw new Error(`HTTP error! status: ${response.status}`);
                    }
                    return response;
                } catch (error) {
                    console.error(`Attempt ${i + 1} failed:`, error);
                    if (i === maxRetries - 1) throw error;
                    const delay = Math.pow(2, i) * 1000 + Math.random() * 1000;
                    await new Promise(resolve => setTimeout(resolve, delay));
                }
            }
        }
        // --- END OF CONSTANTS & HELPER FUNCTIONS ---


        // --- DATA DEFINITIONS ---

        // 1. UNIT CONVERSION FACTORS (No Change)
        const UNIT_CONVERSION_GROUPS = [
            // 1. LENGTH
            {
                category: "LENGTH",
                baseUnit: "m", 
                units: {
                    "m": { factor: 1, label: "m (meter)", precision: 4, inputable: true },
                    "cm": { factor: 100, label: "cm (centimeter)", precision: 2, inputable: true },
                    "mm": { factor: 1000, label: "mm (millimeter)", precision: 0, inputable: true },
                    "ft": { factor: 3.28084, label: "ft (feet)", precision: 4, inputable: false }, 
                    "in": { factor: 39.3701, label: "in (inch)", precision: 4, inputable: false }, 
                    "ft-in": { label: "ft / in (feet-inch)", virtual: true, inputable: true, precision: 4 }
                }
            },
            // 2. AREA
            {
                category: "AREA",
                baseUnit: "m²", 
                units: {
                    "m²": { factor: 1, label: "m² (sq meter)", precision: 4, inputable: true },
                    "cm²": { factor: 10000, label: "cm² (sq centimeter)", precision: 0, inputable: true }, 
                    "mm²": { factor: 1000000, label: "mm² (sq millimeter)", precision: 0, inputable: true }, 
                    "ft²": { factor: 10.7639, label: "ft² (sq foot)", precision: 4, inputable: true }, 
                    "in²": { factor: 1550.003, label: "in² (sq inch)", precision: 4, inputable: true }, 
                }
            },
            // 3. FORCE  순서: kN → N → kip → lb
            {
                category: "FORCE",
                baseUnit: "KN", 
                units: {
                    "KN":        { factor: 1,       label: "kN",  precision: 4, inputable: true },
                    "N":         { factor: 1000,    label: "N",   precision: 1, inputable: true },
                    "kip force": { factor: 0.2248,  label: "kip", precision: 4, inputable: true },
                    "lb force":  { factor: 224.83,  label: "lb",  precision: 2, inputable: true },
                }
            },
            // 4. STRESSES
            {
                category: "STRESSES",
                baseUnit: "MPa", 
                units: {
                    "MPa": { factor: 1, label: "MPa (N/mm2)", precision: 4, inputable: true },
                    "ksi": { factor: 0.1450, label: "ksi", precision: 4, inputable: true }, 
                    "psi": { factor: 145.0, label: "psi", precision: 2, inputable: true } 
                }
            },
            // 5. MOMENTS
            {
                category: "MOMENTS",
                baseUnit: "kN-m", 
                units: {
                    "kN-m": { factor: 1, label: "kN-m", precision: 4, inputable: true },
                    "ft-kip": { factor: 0.7376, label: "ft-kip", precision: 4, inputable: true } 
                }
            },
            // 6. UNIFORM LOADING (Linear)
            {
                category: "UNIFORM LOADING (Linear)",
                baseUnit: "kN/m", 
                units: {
                    "kN/m":   { factor: 1,         label: "kN/m",   precision: 4, inputable: true },
                    "kip/ft": { factor: 0.06852,   label: "kip/ft", precision: 5, inputable: true },
                    "kip/in": { factor: 0.005710,  label: "kip/in", precision: 6, inputable: true },
                    "lb/ft":  { factor: 68.52,     label: "lb/ft",  precision: 3, inputable: true },
                    "lb/in":  { factor: 5.710,     label: "lb/in",  precision: 4, inputable: true },
                }
            },
            // 7. UNIFORM LOADING (Area)
            {
                category: "UNIFORM LOADING (Area)",
                baseUnit: "kN/m²", 
                units: {
                    "kN/m²":    { factor: 1,       label: "kN/m²",    precision: 4, inputable: true },
                    "kip/ft²":  { factor: 0.02089, label: "kip/ft²",  precision: 5, inputable: true },
                    "psf":      { factor: 20.885,  label: "psf",       precision: 2, inputable: true },
                    "lb/in²":   { factor: 0.1450,  label: "lb/in² (psi)", precision: 4, inputable: true },
                    "N/m²":     { factor: 1000,    label: "N/m² (Pa)", precision: 0, inputable: true },
                }
            }
        ];


        // 2. CURRENCY EXCHANGE (Initial Mock Rates vs USD) - Rates will be updated by fetchExchangeRate()
        // 1 USD = X Currency
        const CURRENCY_RATES = {
            // Dual Input Currencies (Initial values for display before fetch)
            "USD": { name: "US Dollar", rate: 1.00, symbol: "$", decimal: 2 }, 
            "KRW": { name: "South Korean Won", rate: 1300.00, symbol: "₩", decimal: 0 }, // Fetched
            // Major Currencies (Reordered: Euro first, then travel/neighboring countries)
            "EUR": { name: "Euro", rate: 0.92, symbol: "€", decimal: 2 }, // Fetched
            "JPY": { name: "Japanese Yen", rate: 145.50, symbol: "¥", decimal: 0 }, // Fetched
            "CNY": { name: "Chinese Yuan", rate: 7.15, symbol: "¥", decimal: 2 }, // Fetched
            "GBP": { name: "British Pound", rate: 0.81, symbol: "£", decimal: 2 },
            "CAD": { name: "Canadian Dollar", rate: 1.35, symbol: "C$", decimal: 2 },
            // Popular Travel Currencies (Static Mock Rates)
            "THB": { name: "Thai Baht", rate: 35.00, symbol: "฿", decimal: 2 },
            "VND": { name: "Vietnamese Dong", rate: 24500.00, symbol: "₫", decimal: 0 },
            "SGD": { name: "Singapore Dollar", rate: 1.34, symbol: "S$", decimal: 2 },
            "HKD": { name: "Hong Kong Dollar", rate: 7.82, symbol: "HK$", decimal: 2 },
            "MXN": { name: "Mexican Peso", rate: 18.00, symbol: "Mex$", decimal: 2 },
            "INR": { name: "Indian Rupee", rate: 83.00, symbol: "₹", decimal: 2 },
            "IDR": { name: "Indonesian Rupiah", rate: 15500.00, symbol: "Rp", decimal: 0 },
            "TRY": { name: "Turkish Lira", rate: 29.50, symbol: "₺", decimal: 2 },
            "BRL": { name: "Brazilian Real", rate: 5.10, symbol: "R$", decimal: 2 },
            "ZAR": { name: "South African Rand", rate: 19.50, symbol: "R", decimal: 2 },
            "CHF": { name: "Swiss Franc", rate: 0.90, symbol: "Fr", decimal: 2 },
            "AUD": { name: "Australian Dollar", rate: 1.50, symbol: "A$", decimal: 2 },
            "SEK": { name: "Swedish Krona", rate: 10.50, symbol: "kr", decimal: 2 },
            "NZD": { name: "New Zealand Dollar", rate: 1.62, symbol: "NZ$", decimal: 2 },
        };

        // 3. REBAR DATA (Old, used for Section 3 only)
        const REBAR_DATA = [
            { diameter: 10, area: 78.5 },
            { diameter: 13, area: 132.7 },
            { diameter: 16, area: 201.1 },
            { diameter: 19, area: 283.5 },
            { diameter: 22, area: 380.1 },
            { diameter: 25, area: 490.9 },
        ];
        // Convert to map for quick lookup
        const REBAR_AREA_MAP = REBAR_DATA.reduce((acc, bar) => {
            acc[bar.diameter] = bar.area;
            return acc;
        }, {});

        // 4. MIN. REINFORCEMENT DATA (NEW: Used for Section 4)
        const FY_MAPPINGS = {
            // KS (Metric: MPa) -> ACI (Imperial: ksi)
            "400": 58.01,
            "500": 72.52, 
            "600": 87.02, 
            // ACI (Imperial: ksi) -> KS (Metric: MPa)
            "60": 413.7, 
            "80": 551.6, 
        };
        
        const REBAR_DATA_METRIC = [
            { name: "D10", area_mm2: 71.3 }, // Using slightly more precise/common values for D-Bar
            { name: "D13", area_mm2: 126.7 },
            { name: "D16", area_mm2: 198.6 },
            { name: "D19", area_mm2: 284.9 },
            { name: "D22", area_mm2: 387.1 },
            { name: "D25", area_mm2: 506.7 },
        ];

        const REBAR_DATA_IMPERIAL = [
            { name: "#3", area_in2: 0.11 },
            { name: "#4", area_in2: 0.20 },
            { name: "#5", area_in2: 0.31 },
            { name: "#6", area_in2: 0.44 },
            { name: "#7", area_in2: 0.60 },
            { name: "#8", area_in2: 0.79 },
        ];

        // 5. STEEL PROPERTY (Mock AISC W-Shape Data) (No Change)
        const STEEL_PROPERTIES = {
            "W14X90": { Wt: 90.0, A: 26.5, Ix: 999, Zx: 161, Iy: 36.6, Zy: 38.6 },
            "W12X50": { Wt: 50.0, A: 14.7, Ix: 391, Zx: 64.7, Iy: 19.9, Zy: 33.1 },
            "W10X33": { Wt: 33.0, A: 9.71, Ix: 170, Zx: 34.9, Iy: 16.6, Zy: 33.1 },
            "W8X18": { Wt: 18.0, A: 5.26, Ix: 58.0, Zx: 15.2, Iy: 9.92, Zy: 19.8 },
            "W6X9": { Wt: 9.0, A: 2.68, Ix: 16.4, Zx: 5.5, Iy: 2.76, Zy: 5.5 },
        };

        // 6. REFERENCE CONVERSION DATA (No Change)
        const REFERENCE_CONVERSION_DATA = [
            { category: "Forces", convertFrom: "kip force", convertTo: "KN", factor: 4.448 },
            { category: null, convertFrom: "Ib", convertTo: "N", factor: 4.448 },
            { category: null, convertFrom: "kN", convertTo: "kip", factor: 0.2248 },
            
            { category: "Stresses", convertFrom: "ksi", convertTo: "MPa", factor: 6.895 },
            { category: null, convertFrom: "psi", convertTo: "MPa", factor: 0.006895 },
            { category: null, convertFrom: "MPa", convertTo: "ksi", factor: 0.1450 },
            { category: null, convertFrom: "MPa", convertTo: "psi", factor: 145.0 },

            { category: "Moments", convertFrom: "ft-kip", convertTo: "kN-m", factor: 1.356 },
            { category: null, convertFrom: "kN-m", convertTo: "ft-kip", factor: 0.7376 },
            
            { category: "Uniform Loading", convertFrom: "kip/ft", convertTo: "kN/m", factor: 14.59 },
            { category: null, convertFrom: "kN/m", convertTo: "kip/ft", factor: 0.06852 },
            { category: null, convertFrom: "kip/ft2", convertTo: "kN/m2", factor: 47.88 },
            { category: null, convertFrom: "psf", convertTo: "N/m2", factor: 47.88 },
            { category: null, convertFrom: "kN/m2", convertTo: "kip/ft2", factor: 0.02089 },
        ];
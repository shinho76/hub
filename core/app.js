// ══════════════════════════════════════════════════════
//  core/app.js  — 라우팅 · 뷰 로딩 · 초기화 · 테마
// ══════════════════════════════════════════════════════

// ── 1. W형강 데이터 사전 fetch (9번 탭용) ──
fetch('data/w_shapes.json')
    .then(r => r.json())
    .then(data => {
        window._SW_DATA = data;
        window._swRetryCount = 0;
        // 이미 9번 탭이 열려있으면 즉시 드롭다운 채우기
        const sel = document.getElementById('sw-select');
        if (sel && sel.options.length <= 1 && typeof swInit === 'function') {
            swInit();
        }
    })
    .catch(() => { window._SW_DATA = []; });

// ── 2. View HTML 동적 로딩 ──
const VIEW_FILES = [
    'home', 'unit-conversion', 'currency-exchange', 'rebar-area',
    'min-reinforcement', 'steel-property', 'bolt', 'weld',
    'struct-report', 'steel-w', 'snow-drift'
];

async function loadViews() {
    const container = document.getElementById('views-container');
    for (const name of VIEW_FILES) {
        try {
            const res  = await fetch('views/' + name + '.html');
            const text = await res.text();
            const div  = document.createElement('div');
            div.innerHTML = text;
            container.appendChild(div);
        } catch(e) {
            console.warn('View load failed: views/' + name + '.html', e);
        }
    }
}

// ── 3. ELEMENTS (loadViews 완료 후 초기화됨) ──
let ELEMENTS = {};

function initElements() {
    ELEMENTS = {
    sidebar: document.getElementById('sidebar'),
    content: document.getElementById('content'),
    unitConversionList: document.getElementById('unit-conversion-list'),
    currencyResults: document.getElementById('currency-results'),
    
    // NEW: Dual Currency Inputs
    currencyInputUSD: document.getElementById('input-USD'),
    currencyInputKRW: document.getElementById('input-KRW'),
    // NEW: Loading and Citation elements
    currencyLoading: document.getElementById('currency-loading'),
    currencyCitation: document.getElementById('currency-citation'),
    
    // Rebar Area
    areaInput: document.getElementById('areaInput'),
    rebarAreaResults: document.getElementById('rebarAreaResults'),
    barDiameterSelect: document.getElementById('barDiameterSelect'),
    spacingInput: document.getElementById('spacingInput'),
    calculatedArea: document.getElementById('calculatedArea'),
    
    // Min Rebar Ratio (OLD - now obsolete, but kept for element referencing)
    slabThickness: document.getElementById('slabThickness'),
    minAreaResult: document.getElementById('minAreaResult'),
    minRebarSpacingResults: document.getElementById('minRebarSpacingResults'),
    
    // Min Reinforcement (NEW)
    minReinfMenu: document.getElementById('min-reinforcement-menu'),
    minReinfSubMenu: document.getElementById('min-reinf-sub-menu'),
    minReinfSubContent: document.getElementById('min-reinf-sub-content'),
    
    // Steel Property
    steelShapeSelect: document.getElementById('steelShapeSelect'),
    steelPropertyResults: document.getElementById('steelPropertyResults'),
    
    // Reference Table
    referenceTableContainer: document.getElementById('reference-table-container')
    };
}

// ── 4. UI Functions ──
// --- GENERAL UI FUNCTIONS ---

        // State to track the active sub-view in Min Reinforcement
        let activeMinReinfView = null;

        function showView(viewId) {
            document.querySelectorAll('.view').forEach(view => {
                view.style.display = 'none';
            });
            const targetView = document.getElementById(`${viewId}-view`);
            if (targetView) {
                targetView.style.display = 'block';
            }

            document.querySelectorAll('.menu-item').forEach(item => {
                item.classList.remove('active');
            });
            document.querySelectorAll('.parent-item').forEach(item => {
                item.classList.remove('parent-active');
            });


            // Handle top-level menu item active state
            const targetMenuItem = document.querySelector(`.menu-item[data-view="${viewId}"]`);
            if (targetMenuItem) {
                targetMenuItem.classList.add('active');
            }
            
            // Handle Min Reinforcement Menu Logic
            if (viewId.startsWith('min-reinforcement')) {
                const parentMenuItem = document.querySelector('.menu-item.parent-item[data-view="min-reinforcement"]');
                if (parentMenuItem) {
                    parentMenuItem.classList.add('parent-active');
                }
            }


            // ⭐ NEW: Control the visibility of the Reference Table
            const refSection = document.getElementById('reference-section');
            if (refSection) {
                refSection.style.display = (viewId === 'unit-conversion') ? 'block' : 'none';
            }
            // ⭐ END NEW

            // Trigger initial calculation/fetch on view change
            if (viewId === 'rebar-area') {
                calculateRebarSpacing();
                calculateRebarArea();
            } else if (viewId === 'steel-property') {
                displaySteelProperty();
            } else if (viewId === 'currency-exchange') {
                // IMPORTANT: Fetch rates before calculating
                fetchExchangeRate();
            } else if (viewId === 'unit-conversion') {
                // Ensure all unit groups calculate on view load using their initial values
                UNIT_CONVERSION_GROUPS.forEach((group, index) => {
                    const groupId = `unit-group-${index}`;
                    const firstInputableUnit = Object.keys(group.units).find(key => group.units[key].inputable);
                    if (firstInputableUnit) {
                        syncConvertUnits(groupId, firstInputableUnit);
                    }
                });
            } else if (viewId === 'bolt-view') {
                renderBoltTable('shear-n');
            } else if (viewId === 'weld-view') {
                renderWeldTable();
                calculateWeldStrength();
            } else if (viewId === 'steel-w') {
                swInit();
            } else if (viewId === 'snow-drift') {
                sdInit();
            }
        }
        
        // NEW: Accordion toggle for Min Reinforcement
        function toggleMinReinfMenu(event) {
            event.preventDefault(); // Prevent default link behavior
            const subMenu = ELEMENTS.minReinfSubMenu;
            const parentItem = document.querySelector('.menu-item.parent-item[data-view="min-reinforcement"]');
            
            // Close all other views and open the main container
            showView('min-reinforcement'); 

            if (subMenu.style.display === 'block') {
                subMenu.style.display = 'none';
                parentItem.classList.remove('parent-active');
                document.getElementById('min-reinf-intro').style.display = 'block';
                document.querySelectorAll('.sub-view').forEach(v => v.style.display = 'none');
                activeMinReinfView = null;
            } else {
                subMenu.style.display = 'block';
                parentItem.classList.add('parent-active');
                // Auto-select the first sub-view if none is active
                if (!activeMinReinfView) {
                    showMinReinfSubView('slab');
                }
            }
        }

        // NEW: Sub-view manager for Min Reinforcement
        function showMinReinfSubView(subViewId) {
            // 1. Show the main parent view
            showView('min-reinforcement'); 

            // 2. Hide all sub-views and intro
            document.querySelectorAll('.sub-view').forEach(view => {
                view.style.display = 'none';
            });
            document.getElementById('min-reinf-intro').style.display = 'none';

            // 3. Show the target sub-view
            const targetView = document.getElementById(`min-reinf-${subViewId}-view`);
            if (targetView) {
                targetView.style.display = 'block';
                activeMinReinfView = subViewId;
                
                // 4. Update sub-menu active state
                document.querySelectorAll('.min-reinf-sub-menu .menu-item').forEach(item => {
                    item.classList.remove('active');
                });
                const targetSubMenuItem = document.querySelector(`.menu-item[data-sub-view="${subViewId}"]`);
                if (targetSubMenuItem) {
                    targetSubMenuItem.classList.add('active');
                }

                // 5. Trigger initial calculation for the selected view
                if (subViewId === 'slab') {
                    // Initial sync and calc for Slab
                    syncFy('metric'); // Initial sync of Fy
                    syncInput('metric', 'slabThickness', 'slabThickness', IN_TO_MM);
                    calculateSlabReinf();
                } else if (subViewId === 'beam') {
                    // Initial sync and calc for Beam
                    syncFyBoth('metric','beam');
                    syncFck('metric', 'beam');
                    syncInput('metric', 'beamBw', 'beamBw', IN_TO_MM);
                    syncInput('metric', 'beamD', 'beamD', IN_TO_MM);
                    calculateBeamReinf();
                } else if (subViewId === 'column') {
                    // Initial sync and calc for Column
                    syncInput('metric', 'colWidth', 'colWidth', IN_TO_MM);
                    syncInput('metric', 'colHeight', 'colHeight', IN_TO_MM);
                    calculateColumnReinf();
                } else if (subViewId === 'wall') {
                    // Initial sync and calc for Wall
                    syncFyBoth('metric','wall');
                    syncInput('metric', 'wallThickness', 'wallThickness', IN_TO_MM);
                    calculateWallReinf();
                }
            }
        }

        function initializeCalculators() {
            renderUnitConversion();
            renderCurrencyCards();
            // Initial call to fetch rates is now inside showView('currency-exchange')
            renderRebarOptions();
            renderSteelShapeOptions();
            
            // NEW: Render initial options for Min Reinf Calculators
            renderMinReinfOptions();
        }

// ── 5. Theme Toggle ──
function toggleTheme() {
            const root = document.documentElement;
            const isLight = root.getAttribute('data-theme') === 'light';
            if (isLight) {
                root.removeAttribute('data-theme');
                document.getElementById('theme-icon').textContent = '☀️';
                document.getElementById('theme-label').textContent = 'Light Mode';
            } else {
                root.setAttribute('data-theme', 'light');
                document.getElementById('theme-icon').textContent = '🌙';
                document.getElementById('theme-label').textContent = 'Dark Mode';
            }
        }

// ── 6. DOMContentLoaded ──
document.addEventListener('DOMContentLoaded', async () => {
    await loadViews();  // 모든 view HTML 로드 완료 후
    initElements();     // DOM 요소 참조 초기화
    initializeCalculators();
    renderReferenceTable();
    showView('unit-conversion');
});

/**
 * SmartTracker Main Application Controller
 * Wires together UI events, ThreeSceneManager, OCRScanner, SMSParser, VoiceInput, and Storage.
 */

document.addEventListener('DOMContentLoaded', () => {
    // 1. Initialize Lucide Icons
    if (window.lucide) lucide.createIcons();

    // 2. State & Module References
    let threeScene = null;
    let voiceHandler = null;
    let categoryChart = null;
    let trendChart = null;
    let ocrExtractedData = null;
    let smsParsedData = null;

    // 3. Elements
    const pinOverlay = document.getElementById('pinOverlay');
    const currencySelect = document.getElementById('currencySelect');
    const theme3dSelect = document.getElementById('theme3dSelect');

    // --- PIN LOCK LOGIC ---
    function checkPinLock() {
        const pin = StorageManager.getPin();
        if (pin) {
            pinOverlay.classList.remove('hidden');
            setupPinInputs(pin);
        }
    }

    function setupPinInputs(targetPin) {
        const pinInputs = document.querySelectorAll('.pin-digit');
        const pinError = document.getElementById('pinError');
        const unlockBtn = document.getElementById('unlockBtn');

        pinInputs.forEach((input, idx) => {
            input.value = '';
            input.oninput = () => {
                if (input.value && idx < pinInputs.length - 1) pinInputs[idx + 1].focus();
            };
            input.onkeydown = (e) => {
                if (e.key === 'Backspace' && !input.value && idx > 0) pinInputs[idx - 1].focus();
            };
        });

        unlockBtn.onclick = () => {
            const entered = Array.from(pinInputs).map(i => i.value).join('');
            if (entered === targetPin) {
                pinOverlay.classList.add('hidden');
                pinError.classList.add('hidden');
            } else {
                pinError.classList.remove('hidden');
            }
        };
    }

    document.getElementById('toggleLockBtn').onclick = () => {
        const currentPin = StorageManager.getPin();
        if (currentPin) {
            if (confirm('Disable PIN Lock security?')) {
                StorageManager.setPin(null);
                alert('PIN lock security disabled.');
            }
        } else {
            const newPin = prompt('Set a new 4-digit PIN code:');
            if (newPin && newPin.length === 4 && !isNaN(newPin)) {
                StorageManager.setPin(newPin);
                alert('4-digit PIN code set successfully!');
            } else if (newPin) {
                alert('PIN must be exactly 4 numeric digits.');
            }
        }
    };

    // --- INITIALIZE 3D SCENE ---
    try {
        threeScene = new ThreeSceneManager('threeCanvasContainer', 'threeTooltip');
    } catch (e) {
        console.error("ThreeJS Scene initialization error:", e);
    }

    // --- INITIALIZE VOICE RECOGNITION ---
    voiceHandler = new VoiceInputHandler((parsed, rawText) => {
        alert(`Voice Recognized: "${rawText}"\n\nMerchant: ${parsed.merchant}\nAmount: ${parsed.amount}\nCategory: ${parsed.category}`);
        StorageManager.addTransaction(parsed);
        renderAll();
    }, (err) => {
        alert(`Voice Input Error: ${err}`);
    });

    document.getElementById('voiceBtn').onclick = () => {
        if (!voiceHandler.isListening) {
            voiceHandler.start();
            document.getElementById('voiceBtn').classList.add('bg-cyan-500/20', 'text-cyan-400');
        } else {
            voiceHandler.stop();
            document.getElementById('voiceBtn').classList.remove('bg-cyan-500/20', 'text-cyan-400');
        }
    };

    // --- NAVIGATION TABS ---
    const navBtns = document.querySelectorAll('.nav-btn');
    const tabViews = document.querySelectorAll('.tab-view');
    const pageTitle = document.getElementById('pageTitle');

    const tabTitles = {
        visualizer: '3D Spatial Visualizer',
        transactions: 'Transactions Log',
        ocr: 'Receipt OCR Scanner',
        sms: 'SMS & Bank Parser',
        budgets: 'Category Budgets',
        subscriptions: 'Subscriptions & Recurring Bills',
        analytics: 'AI Financial Analytics'
    };

    navBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const targetTab = btn.getAttribute('data-tab');
            navBtns.forEach(b => b.classList.remove('active', 'text-cyan-400', 'bg-cyan-500/10', 'border-cyan-500/20'));
            tabViews.forEach(v => v.classList.add('hidden'));

            btn.classList.add('active', 'text-cyan-400', 'bg-cyan-500/10', 'border-cyan-500/20');
            const targetView = document.getElementById(`view-${targetTab}`);
            if (targetView) targetView.classList.remove('hidden');

            if (pageTitle && tabTitles[targetTab]) pageTitle.textContent = tabTitles[targetTab];

            if (targetTab === 'visualizer' && threeScene) {
                threeScene.onWindowResize();
            }
            if (targetTab === 'analytics') {
                renderCharts();
            }
        });
    });

    // --- CURRENCY SELECTOR ---
    currencySelect.value = StorageManager.getSettings().currency || 'USD';
    currencySelect.onchange = () => {
        const settings = StorageManager.getSettings();
        settings.currency = currencySelect.value;
        StorageManager.saveSettings(settings);
        renderAll();
    };

    // --- 3D CANVAS CONTROLS ---
    document.getElementById('modeBarChart').onclick = (e) => set3dMode('barChart', e.currentTarget);
    document.getElementById('modeFloatingOrbs').onclick = (e) => set3dMode('floatingOrbs', e.currentTarget);
    document.getElementById('modeBudgetGlobe').onclick = (e) => set3dMode('budgetGlobe', e.currentTarget);

    function set3dMode(mode, btnElement) {
        document.querySelectorAll('.3d-mode-btn').forEach(b => b.classList.remove('active', 'bg-cyan-500/20', 'text-cyan-400', 'border-cyan-500/30'));
        btnElement.classList.add('active', 'bg-cyan-500/20', 'text-cyan-400', 'border-cyan-500/30');
        if (threeScene) threeScene.setMode(mode);
    }

    theme3dSelect.onchange = () => {
        if (threeScene) threeScene.setTheme(theme3dSelect.value);
    };

    document.getElementById('resetCamBtn').onclick = () => {
        if (threeScene) threeScene.resetCamera();
    };

    document.getElementById('toggleAutoRotate').onclick = (e) => {
        if (threeScene) {
            threeScene.autoRotate = !threeScene.autoRotate;
            e.currentTarget.classList.toggle('text-cyan-400', threeScene.autoRotate);
        }
    };

    // --- DATA IMPORT & EXPORT MENU ---
    const dataMenuBtn = document.getElementById('dataMenuBtn');
    const dataDropdown = document.getElementById('dataDropdown');

    dataMenuBtn.onclick = () => dataDropdown.classList.toggle('hidden');

    document.getElementById('exportCsvBtn').onclick = () => {
        StorageManager.exportCSV();
        dataDropdown.classList.add('hidden');
    };

    document.getElementById('exportJsonBtn').onclick = () => {
        StorageManager.exportJSON();
        dataDropdown.classList.add('hidden');
    };

    document.getElementById('importJsonInput').onchange = (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const imported = JSON.parse(event.target.result);
                if (imported.transactions) StorageManager.saveTransactions(imported.transactions);
                if (imported.budgets) StorageManager.saveBudgets(imported.budgets);
                if (imported.subscriptions) StorageManager.saveSubscriptions(imported.subscriptions);
                alert('Data successfully imported!');
                renderAll();
            } catch (err) {
                alert('Invalid JSON backup file format.');
            }
        };
        reader.readAsText(file);
    };

    // --- MODAL CONTROLS & ADD TRANSACTION ---
    const addExpenseModal = document.getElementById('addExpenseModal');
    document.getElementById('openAddModalBtn').onclick = () => {
        document.getElementById('txDate').value = new Date().toISOString().split('T')[0];
        addExpenseModal.classList.remove('hidden');
    };

    document.querySelectorAll('.close-modal').forEach(btn => {
        btn.onclick = () => addExpenseModal.classList.add('hidden');
    });

    document.getElementById('addExpenseForm').onsubmit = (e) => {
        e.preventDefault();
        const tx = {
            merchant: document.getElementById('txMerchant').value.trim(),
            amount: parseFloat(document.getElementById('txAmount').value),
            category: document.getElementById('txCategory').value,
            method: document.getElementById('txMethod').value,
            date: document.getElementById('txDate').value
        };
        StorageManager.addTransaction(tx);
        addExpenseModal.classList.add('hidden');
        document.getElementById('addExpenseForm').reset();
        renderAll();
    };

    // --- RECEIPT OCR SCANNER CONTROLS ---
    const dropZone = document.getElementById('dropZone');
    const ocrFileInput = document.getElementById('ocrFileInput');
    const ocrPreviewImage = document.getElementById('ocrPreviewImage');
    const ocrProgressContainer = document.getElementById('ocrProgressContainer');
    const ocrProgressBar = document.getElementById('ocrProgressBar');
    const ocrPercentText = document.getElementById('ocrPercentText');
    const ocrStatusBadge = document.getElementById('ocrStatusBadge');
    const saveOcrTxBtn = document.getElementById('saveOcrTxBtn');

    dropZone.onclick = () => ocrFileInput.click();

    ocrFileInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        // Preview Image
        const reader = new FileReader();
        reader.onload = (ev) => {
            ocrPreviewImage.src = ev.target.result;
            ocrPreviewImage.classList.remove('hidden');
        };
        reader.readAsDataURL(file);

        // Reset UI progress
        ocrProgressContainer.classList.remove('hidden');
        ocrStatusBadge.textContent = 'Processing OCR...';
        ocrStatusBadge.className = 'text-xs px-2.5 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 font-medium';

        try {
            const parsed = await OCRScanner.scanReceiptImage(file, (percent) => {
                ocrProgressBar.style.width = `${percent}%`;
                ocrPercentText.textContent = `${percent}%`;
            });

            ocrExtractedData = parsed;

            document.getElementById('ocrVendor').value = parsed.vendor;
            document.getElementById('ocrAmount').value = parsed.amount;
            document.getElementById('ocrDate').value = parsed.date;
            document.getElementById('ocrCategory').value = parsed.category;

            ocrStatusBadge.textContent = 'Extracted Successfully';
            ocrStatusBadge.className = 'text-xs px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium';
            saveOcrTxBtn.disabled = false;
        } catch (err) {
            ocrStatusBadge.textContent = 'Scanning Error';
            ocrStatusBadge.className = 'text-xs px-2.5 py-0.5 rounded-full bg-rose-500/20 text-rose-400 font-medium';
        }
    };

    saveOcrTxBtn.onclick = () => {
        const tx = {
            merchant: document.getElementById('ocrVendor').value || 'Scanned Receipt',
            amount: parseFloat(document.getElementById('ocrAmount').value) || 0,
            date: document.getElementById('ocrDate').value,
            category: document.getElementById('ocrCategory').value,
            method: 'Credit Card'
        };
        StorageManager.addTransaction(tx);
        alert('Receipt transaction logged!');
        saveOcrTxBtn.disabled = true;
        renderAll();
    };

    // --- SMS PARSER CONTROLS ---
    const smsTextInput = document.getElementById('smsTextInput');
    const parseSmsBtn = document.getElementById('parseSmsBtn');
    const smsParsedCard = document.getElementById('smsParsedCard');
    const saveSmsTxBtn = document.getElementById('saveSmsTxBtn');

    // Preset SMS examples
    document.querySelectorAll('.sms-preset').forEach(btn => {
        btn.onclick = () => {
            const presetId = btn.getAttribute('data-preset');
            if (presetId === '1') smsTextInput.value = "Debited Rs 450.00 via UPI at Starbucks Coffee on 24-Aug-2026. Avail Bal: Rs 12,450.00";
            if (presetId === '2') smsTextInput.value = "Paid $28.75 using Credit Card ending 4821 at Uber Ride City Center on 2026-08-23. Transaction successful.";
            if (presetId === '3') smsTextInput.value = "Spent $189.99 at Target Superstore on 22-Aug-2026 via Debit Card xx1029. Bal: $1,240.00";
        };
    });

    parseSmsBtn.onclick = () => {
        const text = smsTextInput.value;
        if (!text) {
            alert('Please paste SMS text first.');
            return;
        }
        const parsed = SMSParser.parse(text);
        if (parsed && parsed.amount > 0) {
            smsParsedData = parsed;
            document.getElementById('smsResVendor').textContent = parsed.merchant;
            document.getElementById('smsResAmount').textContent = StorageManager.formatCurrency(parsed.amount, StorageManager.getSettings().currency);
            document.getElementById('smsResCategory').textContent = parsed.category;
            document.getElementById('smsResDate').textContent = parsed.date;
            document.getElementById('smsPaymentBadge').textContent = parsed.method;
            smsParsedCard.classList.remove('hidden');
        } else {
            alert('Could not extract transaction amount from the provided text.');
        }
    };

    saveSmsTxBtn.onclick = () => {
        if (!smsParsedData) return;
        StorageManager.addTransaction(smsParsedData);
        alert('SMS Transaction saved!');
        smsParsedCard.classList.add('hidden');
        smsTextInput.value = '';
        renderAll();
    };

    // --- MAIN RENDER ALL FUNCTION ---
    function renderAll() {
        const currency = StorageManager.getSettings().currency || 'USD';
        const transactions = StorageManager.getTransactions();
        const budgets = StorageManager.getBudgets();
        const subscriptions = StorageManager.getSubscriptions();

        const totalSpent = transactions.reduce((sum, t) => sum + Number(t.amount || 0), 0);
        const totalBudget = Object.values(budgets).reduce((sum, val) => sum + Number(val || 0), 0);

        // 1. Metric Cards
        document.getElementById('statTotalSpent').textContent = StorageManager.formatCurrency(totalSpent, currency);
        document.getElementById('statTotalBudget').textContent = StorageManager.formatCurrency(totalBudget, currency);

        const budgetBar = document.getElementById('statBudgetBar');
        const budgetPercent = Math.min((totalSpent / (totalBudget || 1)) * 100, 100);
        budgetBar.style.width = `${budgetPercent}%`;

        const categoryBreakdown = AnalyticsEngine.getCategoryBreakdown(transactions);
        if (categoryBreakdown.length > 0) {
            const topCat = categoryBreakdown[0];
            document.getElementById('statTopCategory').textContent = topCat.name;
            document.getElementById('statTopCategoryAmount').textContent = StorageManager.formatCurrency(topCat.amount, currency);
        }

        // Subscriptions count
        document.getElementById('statActiveSubs').textContent = `${subscriptions.length} Active`;

        // Health Score
        const health = AnalyticsEngine.computeHealthScore(transactions, budgets, totalSpent);
        document.getElementById('headerHealthScoreValue').textContent = health.score;
        document.getElementById('healthScoreBig').textContent = health.score;
        document.getElementById('healthStatusTitle').textContent = health.ratingTitle;
        document.getElementById('healthStatusDesc').textContent = health.ratingDesc;

        // 2. Render Transactions Table
        renderTransactionsTable(transactions, currency);

        // 3. Render Category Budgets Grid
        renderBudgetsGrid(budgets, categoryBreakdown, currency);

        // 4. Render Subscriptions Grid
        renderSubscriptionsGrid(subscriptions, currency);

        // 5. Render AI Insights
        renderAIInsights(transactions, budgets);

        // 6. Update 3D Scene Data
        if (threeScene) {
            threeScene.updateData(categoryBreakdown, totalBudget);
        }

        checkPinLock();
    }

    function renderTransactionsTable(transactions, currency) {
        const tbody = document.getElementById('transactionsTableBody');
        const searchVal = document.getElementById('txSearchInput').value.toLowerCase();
        const categoryVal = document.getElementById('txFilterCategory').value;

        const filtered = transactions.filter(t => {
            const matchesSearch = (t.merchant || '').toLowerCase().includes(searchVal);
            const matchesCategory = categoryVal === 'ALL' || t.category === categoryVal;
            return matchesSearch && matchesCategory;
        });

        tbody.innerHTML = '';
        if (!filtered.length) {
            tbody.innerHTML = `<tr><td colspan="6" class="px-6 py-8 text-center text-slate-500">No transactions recorded yet.</td></tr>`;
            return;
        }

        filtered.forEach(t => {
            const tr = document.createElement('tr');
            tr.className = 'hover:bg-slate-800/40 transition-colors';
            tr.innerHTML = `
                <td class="px-6 py-4 text-xs font-medium text-slate-400">${t.date}</td>
                <td class="px-6 py-4 font-semibold text-white">${t.merchant}</td>
                <td class="px-6 py-4"><span class="px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-800 border border-slate-700 text-slate-300">${t.category}</span></td>
                <td class="px-6 py-4 text-xs text-slate-400">${t.method || 'Credit Card'}</td>
                <td class="px-6 py-4 font-extrabold text-right text-rose-400">${StorageManager.formatCurrency(t.amount, currency)}</td>
                <td class="px-6 py-4 text-center">
                    <button data-id="${t.id}" class="delete-tx-btn p-1 text-slate-500 hover:text-rose-400 transition-colors"><i data-lucide="trash-2" class="w-4 h-4"></i></button>
                </td>
            `;
            tbody.appendChild(tr);
        });

        document.querySelectorAll('.delete-tx-btn').forEach(btn => {
            btn.onclick = () => {
                const id = btn.getAttribute('data-id');
                StorageManager.deleteTransaction(id);
                renderAll();
            };
        });

        if (window.lucide) lucide.createIcons();
    }

    document.getElementById('txSearchInput').oninput = renderAll;
    document.getElementById('txFilterCategory').onchange = renderAll;

    function renderBudgetsGrid(budgets, categoryBreakdown, currency) {
        const grid = document.getElementById('budgetCategoryGrid');
        grid.innerHTML = '';

        Object.keys(budgets).forEach(catName => {
            const cap = budgets[catName];
            const catData = categoryBreakdown.find(c => c.name === catName) || { amount: 0 };
            const spent = catData.amount;
            const pct = Math.min((spent / (cap || 1)) * 100, 100);

            const card = document.createElement('div');
            card.className = 'bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md space-y-3';
            card.innerHTML = `
                <div class="flex items-center justify-between">
                    <span class="font-bold text-white text-sm">${catName}</span>
                    <span class="text-xs font-semibold text-slate-400">${pct.toFixed(0)}%</span>
                </div>
                <div class="flex items-center justify-between text-xs">
                    <span class="text-slate-400">Spent: <strong class="text-rose-400">${StorageManager.formatCurrency(spent, currency)}</strong></span>
                    <span class="text-slate-400">Limit: <strong class="text-slate-200">${StorageManager.formatCurrency(cap, currency)}</strong></span>
                </div>
                <div class="w-full bg-slate-800 h-2 rounded-full overflow-hidden">
                    <div class="bg-cyan-500 h-full rounded-full transition-all duration-500" style="width: ${pct}%"></div>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function renderSubscriptionsGrid(subscriptions, currency) {
        const grid = document.getElementById('subscriptionsGrid');
        grid.innerHTML = '';

        subscriptions.forEach(sub => {
            const card = document.createElement('div');
            card.className = 'bg-slate-900/60 border border-slate-800/80 rounded-2xl p-5 backdrop-blur-md flex flex-col justify-between space-y-3';
            card.innerHTML = `
                <div class="flex items-start justify-between">
                    <div>
                        <h4 class="font-bold text-white text-base">${sub.name}</h4>
                        <span class="text-xs text-slate-400">${sub.category} • ${sub.cycle}</span>
                    </div>
                    <span class="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-500/10 border border-amber-500/30 text-amber-400">Due ${sub.dueDate}</span>
                </div>
                <div class="flex items-center justify-between border-t border-slate-800/80 pt-3">
                    <span class="text-xs text-slate-500">Recurring Charge</span>
                    <strong class="text-lg font-extrabold text-cyan-400">${StorageManager.formatCurrency(sub.amount, currency)}</strong>
                </div>
            `;
            grid.appendChild(card);
        });
    }

    function renderAIInsights(transactions, budgets) {
        const container = document.getElementById('aiInsightsContainer');
        const insights = AnalyticsEngine.generateSmartInsights(transactions, budgets);

        container.innerHTML = '';
        insights.forEach(item => {
            const card = document.createElement('div');
            card.className = 'p-4 bg-slate-800/50 border border-slate-700/60 rounded-2xl flex items-start gap-4';
            card.innerHTML = `
                <div class="w-10 h-10 bg-cyan-500/10 border border-cyan-500/30 rounded-xl flex items-center justify-center text-cyan-400 shrink-0">
                    <i data-lucide="${item.icon || 'sparkles'}" class="w-5 h-5"></i>
                </div>
                <div>
                    <h5 class="font-bold text-white text-sm">${item.title}</h5>
                    <p class="text-slate-300 text-xs mt-0.5">${item.text}</p>
                </div>
            `;
            container.appendChild(card);
        });

        if (window.lucide) lucide.createIcons();
    }

    function renderCharts() {
        const transactions = StorageManager.getTransactions();
        const breakdown = AnalyticsEngine.getCategoryBreakdown(transactions);

        // Chart 1: Doughnut Chart
        const ctx1 = document.getElementById('chartCategoryDoughnut');
        if (ctx1) {
            if (categoryChart) categoryChart.destroy();
            categoryChart = new Chart(ctx1, {
                type: 'doughnut',
                data: {
                    labels: breakdown.map(b => b.name),
                    datasets: [{
                        data: breakdown.map(b => b.amount),
                        backgroundColor: ['#f43f5e', '#06b6d4', '#a855f7', '#f59e0b', '#ec4899', '#10b981', '#64748b']
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { labels: { color: '#94a3b8' } } }
                }
            });
        }

        // Chart 2: Spending Trend Line Chart
        const ctx2 = document.getElementById('chartTrendLine');
        if (ctx2) {
            if (trendChart) trendChart.destroy();
            const dates = [...new Set(transactions.map(t => t.date))].sort();
            const dateAmounts = dates.map(d => transactions.filter(t => t.date === d).reduce((s, t) => s + t.amount, 0));

            trendChart = new Chart(ctx2, {
                type: 'line',
                data: {
                    labels: dates,
                    datasets: [{
                        label: 'Daily Expenditure',
                        data: dateAmounts,
                        borderColor: '#06b6d4',
                        backgroundColor: 'rgba(6, 182, 212, 0.1)',
                        fill: true,
                        tension: 0.3
                    }]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    scales: {
                        x: { ticks: { color: '#64748b' } },
                        y: { ticks: { color: '#64748b' } }
                    },
                    plugins: { legend: { labels: { color: '#94a3b8' } } }
                }
            });
        }
    }

    // Initial App Render
    renderAll();
});

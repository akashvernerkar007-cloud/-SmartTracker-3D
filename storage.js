/**
 * Storage & Data Management System
 * Handles LocalStorage persistence, seed data, PIN security, and currency formatting.
 */

const STORAGE_KEYS = {
    TRANSACTIONS: 'smarttracker_transactions_v1',
    BUDGETS: 'smarttracker_budgets_v1',
    SUBSCRIPTIONS: 'smarttracker_subscriptions_v1',
    SETTINGS: 'smarttracker_settings_v1',
    PIN: 'smarttracker_pin_code_v1'
};

const DEFAULT_CURRENCY = 'USD';

const CURRENCY_SYMBOLS = {
    USD: '$',
    EUR: '€',
    GBP: '£',
    INR: '₹',
    JPY: '¥',
    CAD: '$'
};

const DEFAULT_BUDGETS = {
    Food: 500,
    Utilities: 300,
    Entertainment: 250,
    Travel: 400,
    Shopping: 350,
    Health: 200,
    Other: 150
};

const DEFAULT_SUBSCRIPTIONS = [
    { id: 'sub-1', name: 'Netflix Premium', amount: 19.99, category: 'Entertainment', dueDate: '2026-08-28', cycle: 'Monthly', status: 'Active' },
    { id: 'sub-2', name: 'Spotify Duo', amount: 14.99, category: 'Entertainment', dueDate: '2026-09-02', cycle: 'Monthly', status: 'Active' },
    { id: 'sub-3', name: 'Gym Membership', amount: 49.00, category: 'Health', dueDate: '2026-08-30', cycle: 'Monthly', status: 'Active' },
    { id: 'sub-4', name: 'Cloud Storage 2TB', amount: 9.99, category: 'Utilities', dueDate: '2026-09-15', cycle: 'Monthly', status: 'Active' }
];

const SAMPLE_TRANSACTIONS = [
    { id: 'tx-101', date: '2026-08-24', merchant: 'Whole Foods Market', amount: 124.50, category: 'Food', method: 'Credit Card' },
    { id: 'tx-102', date: '2026-08-23', merchant: 'Uber Ride City Center', amount: 28.75, category: 'Travel', method: 'UPI' },
    { id: 'tx-103', date: '2026-08-22', merchant: 'Electric Utility Co', amount: 145.00, category: 'Utilities', method: 'Debit Card' },
    { id: 'tx-104', date: '2026-08-21', merchant: 'AMC Cinema IMAX', amount: 42.00, category: 'Entertainment', method: 'Credit Card' },
    { id: 'tx-105', date: '2026-08-20', merchant: 'Apple Store Accessories', amount: 189.99, category: 'Shopping', method: 'Credit Card' },
    { id: 'tx-106', date: '2026-08-19', merchant: 'Starbucks Coffee', amount: 14.50, category: 'Food', method: 'UPI' },
    { id: 'tx-107', date: '2026-08-18', merchant: 'CVS Pharmacy', amount: 35.20, category: 'Health', method: 'Debit Card' },
    { id: 'tx-108', date: '2026-08-17', merchant: 'Chevron Gas Station', amount: 55.00, category: 'Travel', method: 'Credit Card' },
    { id: 'tx-109', date: '2026-08-16', merchant: 'Trattoria Italian Dinner', amount: 98.40, category: 'Food', method: 'Credit Card' },
    { id: 'tx-110', date: '2026-08-15', merchant: 'High Speed Fiber Internet', amount: 79.99, category: 'Utilities', method: 'Debit Card' }
];

class StorageManager {
    static getTransactions() {
        const data = localStorage.getItem(STORAGE_KEYS.TRANSACTIONS);
        if (!data) {
            this.saveTransactions(SAMPLE_TRANSACTIONS);
            return SAMPLE_TRANSACTIONS;
        }
        try {
            return JSON.parse(data);
        } catch (e) {
            return SAMPLE_TRANSACTIONS;
        }
    }

    static saveTransactions(txs) {
        localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(txs));
    }

    static addTransaction(tx) {
        const txs = this.getTransactions();
        tx.id = 'tx-' + Date.now();
        txs.unshift(tx);
        this.saveTransactions(txs);
        return tx;
    }

    static deleteTransaction(id) {
        let txs = this.getTransactions();
        txs = txs.filter(t => t.id !== id);
        this.saveTransactions(txs);
    }

    static getBudgets() {
        const data = localStorage.getItem(STORAGE_KEYS.BUDGETS);
        if (!data) {
            this.saveBudgets(DEFAULT_BUDGETS);
            return DEFAULT_BUDGETS;
        }
        try {
            return JSON.parse(data);
        } catch (e) {
            return DEFAULT_BUDGETS;
        }
    }

    static saveBudgets(budgets) {
        localStorage.setItem(STORAGE_KEYS.BUDGETS, JSON.stringify(budgets));
    }

    static getSubscriptions() {
        const data = localStorage.getItem(STORAGE_KEYS.SUBSCRIPTIONS);
        if (!data) {
            this.saveSubscriptions(DEFAULT_SUBSCRIPTIONS);
            return DEFAULT_SUBSCRIPTIONS;
        }
        try {
            return JSON.parse(data);
        } catch (e) {
            return DEFAULT_SUBSCRIPTIONS;
        }
    }

    static saveSubscriptions(subs) {
        localStorage.setItem(STORAGE_KEYS.SUBSCRIPTIONS, JSON.stringify(subs));
    }

    static getSettings() {
        const data = localStorage.getItem(STORAGE_KEYS.SETTINGS);
        if (!data) return { currency: 'USD', theme3d: 'cyberpunk', pinEnabled: false };
        try { return JSON.parse(data); } catch (e) { return { currency: 'USD', theme3d: 'cyberpunk', pinEnabled: false }; }
    }

    static saveSettings(settings) {
        localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    }

    static getPin() {
        return localStorage.getItem(STORAGE_KEYS.PIN);
    }

    static setPin(pinCode) {
        if (!pinCode) {
            localStorage.removeItem(STORAGE_KEYS.PIN);
        } else {
            localStorage.setItem(STORAGE_KEYS.PIN, pinCode);
        }
    }

    static formatCurrency(amount, currencyCode = 'USD') {
        const symbol = CURRENCY_SYMBOLS[currencyCode] || '$';
        const formatted = Number(amount || 0).toLocaleString('en-US', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        });
        return `${symbol}${formatted}`;
    }

    static exportCSV() {
        const txs = this.getTransactions();
        if (!txs.length) return;
        const headers = ['ID', 'Date', 'Merchant', 'Amount', 'Category', 'Method'];
        const rows = txs.map(t => [t.id, t.date, `"${t.merchant}"`, t.amount, t.category, t.method]);
        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `smarttracker_export_${Date.now()}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    static exportJSON() {
        const data = {
            transactions: this.getTransactions(),
            budgets: this.getBudgets(),
            subscriptions: this.getSubscriptions(),
            settings: this.getSettings(),
            exportedAt: new Date().toISOString()
        };
        const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(data, null, 2));
        const link = document.createElement('a');
        link.setAttribute('href', dataStr);
        link.setAttribute('download', `smarttracker_backup_${Date.now()}.json`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }
}

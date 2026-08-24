/**
 * SMS & Bank Notification Parser Module
 * Extracts transaction details from bank SMS text formats (UPI, Credit Card, Bank Debit/Credit).
 */

class SMSParser {
    static parse(smsText) {
        if (!smsText || typeof smsText !== 'string') return null;

        const text = smsText.trim();
        let amount = 0;
        let merchant = 'Unknown Merchant';
        let category = 'Other';
        let method = 'Debit Card';
        let date = new Date().toISOString().split('T')[0];

        // 1. Detect Payment Method
        const lower = text.toLowerCase();
        if (lower.includes('upi') || lower.includes('gpay') || lower.includes('phonepe') || lower.includes('paytm')) {
            method = 'UPI';
        } else if (lower.includes('credit card') || lower.includes('credit') || lower.includes('visa') || lower.includes('mastercard')) {
            method = 'Credit Card';
        } else if (lower.includes('debit card') || lower.includes('debit') || lower.includes('atm')) {
            method = 'Debit Card';
        }

        // 2. Extract Amount (Spent Rs 450.00 / Debited $45.99 / Paid GBP 20.00 / INR 500)
        const amountPatterns = [
            /(?:spent|debited|paid|charged|transferred|amt|rs\.?|inr|\$|€|£|₹)\s*:?\s*([\d,]+\.?\d{0,2})/i,
            /([\d,]+\.\d{2})/
        ];

        for (const pattern of amountPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const parsedVal = parseFloat(match[1].replace(',', ''));
                if (!isNaN(parsedVal) && parsedVal > 0) {
                    amount = parsedVal;
                    break;
                }
            }
        }

        // 3. Extract Merchant (at Starbucks / info: Uber / to Target / vpa: merchant@okicici)
        const merchantPatterns = [
            /(?:at|to|info:|vpa:|vendor)\s+([A-Za-z0-9\s&'-]+?)(?=\s+(?:via|on|ref|avail|bal|card|date|code|\.|$))/i,
            /(?:at|to)\s+([A-Za-z0-9\s&'-]{3,25})/i
        ];

        for (const pattern of merchantPatterns) {
            const match = text.match(pattern);
            if (match && match[1]) {
                const clean = match[1].trim();
                if (clean.length > 2 && !clean.toLowerCase().includes('your')) {
                    merchant = clean;
                    break;
                }
            }
        }

        // 4. Extract Date
        const dateMatch = text.match(/(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})|(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})/);
        if (dateMatch) {
            try {
                const d = new Date(dateMatch[0]);
                if (!isNaN(d.getTime())) date = d.toISOString().split('T')[0];
            } catch (e) {}
        }

        // 5. Categorize Merchant
        const mLower = (merchant + ' ' + text).toLowerCase();
        if (mLower.includes('starbucks') || mLower.includes('food') || mLower.includes('swiggy') || mLower.includes('zomato') || mLower.includes('restaurant') || mLower.includes('cafe')) {
            category = 'Food';
        } else if (mLower.includes('uber') || mLower.includes('ola') || mLower.includes('fuel') || mLower.includes('chevron') || mLower.includes('shell') || mLower.includes('transit')) {
            category = 'Travel';
        } else if (mLower.includes('target') || mLower.includes('walmart') || mLower.includes('amazon') || mLower.includes('store') || mLower.includes('shopping')) {
            category = 'Shopping';
        } else if (mLower.includes('bill') || mLower.includes('electric') || mLower.includes('utility') || mLower.includes('recharge') || mLower.includes('wifi')) {
            category = 'Utilities';
        } else if (mLower.includes('netflix') || mLower.includes('spotify') || mLower.includes('cinema') || mLower.includes('amc')) {
            category = 'Entertainment';
        }

        return { amount, merchant, category, method, date, rawText: text };
    }
}

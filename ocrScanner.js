/**
 * OCR Receipt Scanner Module
 * Uses Tesseract.js for client-side image text recognition and field extraction.
 */

class OCRScanner {
    constructor() {
        this.extractedData = null;
    }

    static async scanReceiptImage(imageFile, progressCallback) {
        if (!imageFile) throw new Error("No image file provided.");

        try {
            // Tesseract OCR worker
            const worker = await Tesseract.createWorker('eng', 1, {
                logger: m => {
                    if (m.status === 'recognizing text' && progressCallback) {
                        progressCallback(Math.round(m.progress * 100));
                    }
                }
            });

            const { data: { text } } = await worker.recognize(imageFile);
            await worker.terminate();

            // Extract fields from raw OCR text
            const parsed = this.parseReceiptText(text);
            return parsed;
        } catch (error) {
            console.error("OCR Scanning Error:", error);
            throw error;
        }
    }

    static parseReceiptText(text) {
        console.log("Raw OCR Text:\n", text);
        const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);

        let vendor = 'Unknown Vendor';
        let amount = 0;
        let date = new Date().toISOString().split('T')[0];
        let category = 'Shopping';

        // 1. Detect Vendor Name (usually top lines)
        if (lines.length > 0) {
            const cleanLine = lines[0].replace(/[^a-zA-Z0-9\s]/g, '').trim();
            if (cleanLine.length > 2) vendor = cleanLine;
        }

        // 2. Detect Total Amount using regex patterns (TOTAL, AMOUNT, $, €, £, ₹, etc.)
        const amountRegex = /(?:TOTAL|AMOUNT|SUBTOTAL|DUE|PAID|\$|€|£|₹)\s*:?\s*([\d,]+\.\d{2})/i;
        const fallbackAmountRegex = /([\d,]+\.\d{2})/g;

        let amountMatches = text.match(amountRegex);
        if (amountMatches && amountMatches[1]) {
            amount = parseFloat(amountMatches[1].replace(',', ''));
        } else {
            // Find highest dollar value in receipt text
            const allAmounts = text.match(fallbackAmountRegex);
            if (allAmounts) {
                const numbers = allAmounts.map(a => parseFloat(a.replace(',', ''))).filter(n => !isNaN(n) && n < 10000);
                if (numbers.length > 0) {
                    amount = Math.max(...numbers);
                }
            }
        }

        // 3. Detect Date (YYYY-MM-DD, MM/DD/YYYY, DD-MM-YYYY)
        const dateRegex = /(\d{4}[-\/]\d{1,2}[-\/]\d{1,2})|(\d{1,2}[-\/]\d{1,2}[-\/]\d{2,4})/;
        const dateMatch = text.match(dateRegex);
        if (dateMatch) {
            const rawDate = dateMatch[0];
            try {
                const d = new Date(rawDate);
                if (!isNaN(d.getTime())) {
                    date = d.toISOString().split('T')[0];
                }
            } catch (e) {}
        }

        // 4. Auto-categorize based on keywords in receipt text
        const lowerText = text.toLowerCase();
        if (lowerText.includes('cafe') || lowerText.includes('coffee') || lowerText.includes('restaurant') || lowerText.includes('food') || lowerText.includes('pizza') || lowerText.includes('starbucks')) {
            category = 'Food';
        } else if (lowerText.includes('fuel') || lowerText.includes('gas') || lowerText.includes('uber') || lowerText.includes('taxi') || lowerText.includes('parking')) {
            category = 'Travel';
        } else if (lowerText.includes('electric') || lowerText.includes('water') || lowerText.includes('bill') || lowerText.includes('telecom') || lowerText.includes('internet')) {
            category = 'Utilities';
        } else if (lowerText.includes('cinema') || lowerText.includes('movie') || lowerText.includes('theatre') || lowerText.includes('game')) {
            category = 'Entertainment';
        } else if (lowerText.includes('pharmacy') || lowerText.includes('health') || lowerText.includes('doctor') || lowerText.includes('clinic')) {
            category = 'Health';
        }

        return { vendor, amount, date, category, rawText: text };
    }
}

/**
 * Web Speech API Voice Input Module
 * Converts spoken expense phrases into structured transaction data.
 */

class VoiceInputHandler {
    constructor(onResultCallback, onErrorCallback) {
        this.onResult = onResultCallback;
        this.onError = onErrorCallback;
        this.recognition = null;
        this.isListening = false;

        this.init();
    }

    init() {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (!SpeechRecognition) {
            console.warn("Speech Recognition API not supported in this browser.");
            return;
        }

        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = false;
        this.recognition.lang = 'en-US';

        this.recognition.onresult = (event) => {
            const transcript = event.results[0][0].transcript;
            console.log("Voice Transcript:", transcript);
            const parsed = this.parseTranscript(transcript);
            if (this.onResult) this.onResult(parsed, transcript);
        };

        this.recognition.onerror = (event) => {
            console.error("Speech Recognition Error:", event.error);
            if (this.onError) this.onError(event.error);
        };

        this.recognition.onend = () => {
            this.isListening = false;
        };
    }

    start() {
        if (!this.recognition) {
            alert("Voice input is not supported in your browser. Please use Chrome, Edge, or Safari.");
            return;
        }
        this.isListening = true;
        this.recognition.start();
    }

    stop() {
        if (this.recognition && this.isListening) {
            this.recognition.stop();
            this.isListening = false;
        }
    }

    parseTranscript(transcript) {
        let amount = 0;
        let merchant = 'Voice Expense';
        let category = 'Other';

        // Extract numbers
        const numbers = transcript.match(/\d+(?:\.\d{1,2})?/g);
        if (numbers && numbers.length > 0) {
            amount = parseFloat(numbers[0]);
        }

        // Extract merchant after 'at' or 'for' or 'on'
        const merchantMatch = transcript.match(/(?:at|for|on)\s+([A-Za-z0-9\s]+?)(?=\s+(?:for|at|on|dollars|\$|rupees|in|\.|$))/i);
        if (merchantMatch && merchantMatch[1]) {
            merchant = merchantMatch[1].trim();
        }

        // Categorize based on transcript keywords
        const lower = transcript.toLowerCase();
        if (lower.includes('food') || lower.includes('lunch') || lower.includes('dinner') || lower.includes('coffee') || lower.includes('burger') || lower.includes('starbucks')) {
            category = 'Food';
        } else if (lower.includes('gas') || lower.includes('fuel') || lower.includes('uber') || lower.includes('taxi') || lower.includes('travel')) {
            category = 'Travel';
        } else if (lower.includes('bill') || lower.includes('electricity') || lower.includes('water') || lower.includes('wifi') || lower.includes('utility')) {
            category = 'Utilities';
        } else if (lower.includes('movie') || lower.includes('game') || lower.includes('show') || lower.includes('ticket')) {
            category = 'Entertainment';
        } else if (lower.includes('clothes') || lower.includes('shoes') || lower.includes('shopping') || lower.includes('store')) {
            category = 'Shopping';
        }

        return {
            amount,
            merchant,
            category,
            method: 'Credit Card',
            date: new Date().toISOString().split('T')[0]
        };
    }
}

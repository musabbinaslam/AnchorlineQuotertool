/* ═══════════════════════════════════════════════════════════
   ANCHOR LINE INSURANCE QUOTER TOOL — ENTRY POINT
   ═══════════════════════════════════════════════════════════ */
import './style.css';
import './autoQuote.css';
import { initQuoter } from './autoQuote.js';

// Initialize the quoter on page load
document.addEventListener('DOMContentLoaded', () => {
    initQuoter();
});

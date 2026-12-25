# 🗂️ Exhibit A — Your Checkout, Under Investigation

Exhibit A is an AI-powered dark-pattern investigator that examines checkout, subscription, cookie-consent and payment screens for hidden charges, fake urgency, preselected add-ons and confusing consent design.

Upload a screenshot or paste checkout text, and Exhibit A opens a case file with a Trap Score, evidence-based findings and a before-you-pay checklist.

## 🌐 Live Demo

[Open Exhibit A](https://exhibit-a-lac.vercel.app)

## ✨ Features

- Upload checkout, subscription, cookie-consent or payment screenshots
- Paste checkout text for analysis
- Try built-in sample cases for hidden charges, subscription traps and confusing consent
- AI-generated Trap Score from 0 to 100
- Safe, Caution or High Risk verdict stamp
- Findings presented as numbered exhibits
- Evidence, severity, confidence, explanation and recommended action for every finding
- Price evidence section for visible fees and totals
- Tickable before-you-pay checklist
- Copy or export the complete case report
- Dark Pattern Glossary with expandable case notes
- Previous Cases archive saved in the browser
- Interactive investigation-file interface with a tilting manila folder, draggable evidence polaroid and draggable sticky notes

## 🕵️ What Exhibit A Looks For

- Hidden or late-appearing charges
- Price increases and unclear totals
- Fake urgency, countdowns and scarcity claims
- Preselected add-ons, donations, insurance and premium plans
- Free trials converting into paid subscriptions
- Pre-ticked consent boxes
- Confusing accept and decline wording
- Difficult cancellation language
- Inflated discount claims
- Important conditions hidden in vague or tiny text
- Forced account creation and unnecessary personal-data requests

## 🛠️ Tech Stack

- Next.js
- TypeScript
- Tailwind CSS
- Google Gemini API
- Browser localStorage
- Vercel

## 🔍 How It Works

1. The user uploads a screenshot or pastes checkout text.
2. The screenshot or text is sent to a server-side Next.js API route.
3. Google Gemini analyses the visible evidence for possible dark patterns.
4. The API returns structured JSON containing the score, verdict, summary, price notes, findings and checklist.
5. Exhibit A presents the result as an interactive investigation case file.
6. Completed cases are saved locally in the browser for later review.

The Gemini API key stays on the server and is never exposed in the browser.

## 📸 Screenshots

![Exhibit A screenshot 1](screenshots/A1.png)

![Exhibit A screenshot 2](screenshots/A2.png)

![Exhibit A screenshot 3](screenshots/A3.png)

![Exhibit A screenshot 4](screenshots/A4.png)

![Exhibit A screenshot 5](screenshots/A5.png)

![Exhibit A screenshot 6](screenshots/A6.png)

![Exhibit A screenshot 7](screenshots/A7.png)

![Exhibit A screenshot 8](screenshots/A8.png)

## ▶️ Run Locally

Install dependencies:

    npm install

Create a `.env.local` file in the project root and add your Gemini API key:

    GEMINI_API_KEY=your_api_key_here

Start the development server:

    npm run dev

Then open http://localhost:3000 in your browser.

## 🔐 Privacy Note

Do not upload card numbers, OTPs, passwords or full payment details. Crop sensitive information out of screenshots before analysing them.

## ⚖️ Disclaimer

Exhibit A highlights possible manipulative design patterns for awareness. It does not prove fraud or illegality. Always verify the final amount, renewal terms and cancellation process before paying.

## 🚀 Future Improvements

- Chrome extension for investigating checkout pages directly
- Side-by-side comparison of advertised and final prices
- Shareable public case reports
- User accounts and cloud-saved investigations
- Hindi and regional-language checkout analysis

Built by Tanushka Kamle.

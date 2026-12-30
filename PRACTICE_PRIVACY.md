# Pump HQ Practice privacy policy

Last updated: December 30, 2026

Pump HQ Practice is a browser extension for practicing memecoin trades on axiom.trade with play money. This page says what it keeps and what it sends.

## What stays on your computer

Your practice trades, your balance of play money, your orders, your settings, the place of the panel, the last prices and what our server told you about your coins. All of it is kept in your browser's extension storage and nowhere else. There is no account. If you remove the extension, it's deleted. A backup is a file you save yourself.

## What it reads on Axiom

Two things: the address of the page, to know which coin you have open, and the title of the tab, where Axiom writes the coin's name and its price. It reads no wallet, no balance and none of your real trades. It clicks nothing on Axiom and sends nothing to Axiom. It doesn't run on any other site.

## What it sends

- **DexScreener** gets the address of the coin you have open and of the coins you hold or have an order for, to answer with their prices. For coins with an order that also happens while their page is closed.

- **GeckoTerminal** gets a coin's address and the address of its trading pool, and only when you have an order for that coin and its price couldn't be seen for a few minutes, for example because your browser was closed, your computer slept or DexScreener had no answer. That's how the order finds out what the price did in the meantime. Until it knows, it asks again.

- **Our server** gets a coin's address in two cases. First, when a coin you have open, hold or have an order for looks like a Mayhem coin: there pump.fun's bot moves the price, and a sale can't bring more than the money that's really in the coin. Our server answers how much that is, and it's asked again while you look at the coin or hold it. When you buy a coin in its first minutes, nobody else can tell yet whether it's one, so our server is asked about that coin, too. If it's an ordinary one, it isn't asked about it again. For all other coins this never happens. Second, when you click "Ask Pump HQ about my coins", or by itself when you open that page if you ticked "Always ask": it gets the addresses of your coins and answers with what our coin check saw. Nothing else goes with either: no amounts, no times, no name, and no number for your browser. How many coins a connection asked for is counted under a scrambled IP address, only in memory, until the day is over (UTC) or the server restarts, because there's a limit per day.

DexScreener and GeckoTerminal are public market-data services. Like every website, all three see the IP address a question comes from. Cloudflare passes the questions to our server on. In the Chrome Web Store's words, the coin you have open is "web history", its address and price are "website content", and a scrambled IP address counts as "location". We never look up where you are.

## Links

The extension has links to our Scanner and to Axiom. One of them is our referral link for Axiom, and it says so. They only open when you click them. The ones to our own website have "r=practice" in their address, so we can count how many visitors came from here. Nothing else tells us that you clicked. If you sign up on Axiom through it, Axiom pays us a share of your fees and shows us that somebody signed up.

## How we use it

The use of information received from Google APIs will adhere to the [Chrome Web Store User Data Policy](https://developer.chrome.com/docs/webstore/program-policies/limited-use), including the Limited Use requirements. In plain words: what the extension sends is only used to show you prices, to find out how much money is in a coin, to fill your practice orders and to tell you what our check saw. We don't sell it, we don't use it for ads, and we don't count what you do in the extension.

## Contact

Questions: write to [pumphqsupport@gmail.com](mailto:pumphqsupport@gmail.com). The Scanner and this website have [their own privacy page](https://pumphq.github.io/scanner/privacy.html).

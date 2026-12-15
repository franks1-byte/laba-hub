# LabaHub — Laundry Shop Order Tracker

A web app for a neighborhood laundry shop (wash-dry-fold). Staff log drop-offs, track every load from washing to pickup, collect balances, and print claim slips.

**Type:** Commerce · Web app (HTML, CSS, JavaScript)

## Features
- **Price quote** per load (8 kg = 1 load), with add-ons, delivery fee, and a "ready by" time for each service
- **Order board:** Received → Washing → Ready → Claimed
- **Balance check:** an order can't be marked claimed until it's fully paid
- **Late warning:** an order turns orange when it's past its "ready by" time
- **Claim slip** you can print, plus SMS text you can copy to tell the customer
- **Today's numbers:** orders, kilos, sales, unpaid balance, and how many are ready for pickup
- Search by name, phone number or order #
- Saved in the browser (localStorage), so no server is needed

## Run it
Open `index.html` in a browser, or use the live GitHub Pages link.

---
Made by John Francis. Shop details and prices are sample data. Edit `SERVICES` and `ADDONS` in `app.js` to use your own.

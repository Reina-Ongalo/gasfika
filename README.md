# GasFika

Cooking gas delivery in Juja, Kiambu County. Customers order on the website. Orders reach the shop, accounts and riders automatically; WhatsApp, SMS and calls are only a fallback.

Website: https://reina-ongalo.github.io/gasfika/

## Change prices, stock, offers or contacts

1. Open `data/shop.json` in this repository and press the pencil icon (Edit).
2. Change the numbers you need:
   - `products`: each cylinder's `price` (KSh) and `stock` (full cylinders in the cage).
   - `accessories`: hoses, regulators, burners and so on.
   - `promos`: offers and promo codes. Set `"active": false` to switch one off.
   - `zones`: delivery fee for each area.
   - `settings`: WhatsApp number, till number, opening hours, fees.
3. Press **Commit changes**. The website shows the new prices within a few minutes.

Keep the quotes, commas and brackets as they are. If the website stops showing your change, the file has a typing mistake: undo your last commit from the History view.

## Staff, accounts and riders

Staff sign in from the "Staff sign in" and "Rider sign in" links on the website. New orders arrive through the free ntfy.sh relay (topic `gasfika-juja-q7k2m9x4`) and show as alerts on signed-in admin, accounts and rider screens. Install the ntfy app and subscribe to the topic to get alerts on a phone when the site is closed. ntfy.sh keeps messages for about 12 hours.

This is a sample project: records are kept in each browser, so every device starts with the sample data.

## Photos

Product photos are in `img/`. To replace one, upload a new file with the same name.

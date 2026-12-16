# GasFika

Cooking gas delivery in Juja, Kiambu County. Customers order on the website and send the order on WhatsApp.

Website: https://reina-ongalo.github.io/gasfika/

## Change prices, stock, offers or contacts

1. Open `data/shop.json` in this repository and press the pencil icon (Edit).
2. Change the numbers you need:
   - `products`: each cylinder's `price` (KSh) and `stock` (full cylinders in the cage).
   - `accessories`: hoses, regulators, burners and so on.
   - `promos`: offers and promo codes. Set `"active": false` to switch one off.
   - `zones`: delivery fee for each area.
   - `settings`: WhatsApp number, till number, opening hours, fees.
3. Press **Commit changes**. The website shows the new prices within a few minutes, and the Offers page chart records the change.

Keep the quotes, commas and brackets as they are. If the website stops showing your change, the file has a typing mistake: undo your last commit from the History view.

## Announcement banner

Open `data/notice.json`, set `"active": true`, write your `message` and an `until` date, then Commit. Set `"active": false` to hide it.

## Safety tips and news

Upload a `.md` file to `data/posts/` (use `#` for the title, `##` for headings, `-` or `1.` for lists, `**bold**`) and add its slug, title, date and summary at the top of `data/posts.json`.

## Visitor counts

Create a free account at goatcounter.com, then put your code in `js/config.js` (`goatcounter: 'yourcode'`).

## Staff, accounts and riders

Use Staff sign in and Rider sign in on the website. On GitHub the records (orders, cash, riders) are sample data kept on each phone or computer.

## Backups and problems

Every Monday a dated copy of `data/shop.json` is saved in `backups/`. Report website problems or ideas under **Issues**.

## Photos

Product photos are in `img/`. To replace one, upload a new file with the same name.

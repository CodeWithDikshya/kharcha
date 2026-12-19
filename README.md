# Kharcha (खर्च)

A personal expense tracker. Laravel is the API, React is the interface, and MySQL stores the data. It runs on your own computer.

- **Month**: an ups and downs graph by day, week or month, a calendar of what you spent each day, and spending by category against your budgets. Red means up or over budget, aqua means down or within budget, and cream means about the same or no budget
- **Expenses**: the full list, with filters, search, edit, delete with undo, and CSV download
- **Budgets**: your categories and a monthly budget for each

## What you need

| | Version | Check with |
|---|---|---|
| PHP | 8.2 or newer | `php -v` |
| Composer | 2 | `composer -V` |
| MySQL or MariaDB | MySQL 8, or the MariaDB in XAMPP | It must be running |

On Windows, [XAMPP](https://www.apachefriends.org) gives you PHP and MySQL, and [Composer](https://getcomposer.org/download/) is a separate installer. You only need Node.js (20.19 or newer) to change the interface.

PHP 8.3 or newer installs Laravel 13. PHP 8.2 installs Laravel 12. Both work.

## Set up (once)

1. Start MySQL. In XAMPP, press **Start** next to MySQL.
2. Open a terminal in this folder and run:

   ```
   composer install
   composer setup
   ```

   `composer setup` creates your `.env` file, then the `kharcha` database and its tables.

3. If it says **Access denied**, your MySQL has a password. Open `.env`, fill in `DB_USERNAME` and `DB_PASSWORD`, and run `composer setup` again.

## Start it (each time)

```
php artisan serve
```

Open http://localhost:8000 and create your account. Keep the terminal open while you use the app, and press Ctrl+C to stop it.

### Try it with sample data

```
php artisan db:seed
```

Then log in with `demo@example.com` and the password `password`. Running it again resets the demo account only.

## Settings

These are in `.env`. Restart `php artisan serve` after a change.

| Setting | Default | What it does |
|---|---|---|
| `APP_TIMEZONE` | `Asia/Kathmandu` | Decides when "today" starts |
| `APP_CURRENCY_SYMBOL` | `Rs` | Shown before every amount |
| `APP_NUMBER_LOCALE` | `en-IN` | `en-IN` shows 1,25,000; `en-US` shows 125,000 |

## Everyday jobs

| To | Run |
|---|---|
| Set a new password | `php artisan user:password you@example.com` |
| Back up your data | `mysqldump -u root -p kharcha > backup.sql` |
| Restore a backup | `mysql -u root -p kharcha < backup.sql` |

## Change the code

```
npm install
npm run dev
```

Leave that running beside `php artisan serve`, and the page updates as you edit. When you finish, run `npm run build`.

| Folder | What is in it |
|---|---|
| `routes/web.php` | Every API address |
| `app/Http/Controllers` | What each address does |
| `app/Http/Requests` | Input rules and error messages |
| `database/migrations` | The tables |
| `resources/js` | The React pages and components |
| `resources/css/app.css` | Colours (at the top) and layout |

To run the tests, create an empty database named `kharcha_test`, then run `php artisan test`.

## If something goes wrong

- **Connection refused**: MySQL isn't running, or `DB_PORT` in `.env` is wrong.
- **could not find driver**: open `php.ini` and remove the `;` before `extension=pdo_mysql`.
- **Composer asks for the zip or fileinfo extension**: do the same for `extension=zip` or `extension=fileinfo`.
- **Port 8000 is in use**: run `php artisan serve --port=8001`.
- Anything else: the details are at the end of `storage/logs/laravel.log`.

This is set up for use on your own computer. Before putting it on the internet, set `APP_ENV=production` and `APP_DEBUG=false`, and serve it over HTTPS.

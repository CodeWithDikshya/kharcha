# Kharcha (खर्च)

An expense tracker for everyday spending in Nepal, with amounts in rupees and payments by cash, eSewa, Khalti, bank transfer or card. Laravel is the API, React is the interface, and MySQL stores the data.

![The month page: a spending graph, a calendar and budgets](docs/month.png)

*Screenshots use sample data.*

## What it does

- **Month**: an ups and downs graph by day, week or month, a calendar of what you spent each day, and spending by category against your budgets. Red means up or over budget, aqua means down or within budget, and cream means about the same or no budget
- **Expenses**: the full list, with filters, search, edit, delete with undo, and CSV download
- **Budgets**: your categories and a monthly budget for each

![Adding an expense](docs/add-expense.png)

You can run it [on your own computer](#run-it-on-your-computer) or [put it online](#put-it-online).

## Run it on your computer

### What you need

| | Version | Check with |
|---|---|---|
| PHP | 8.2 or newer | `php -v` |
| Composer | 2 | `composer -V` |
| MySQL or MariaDB | MySQL 8, or the MariaDB in XAMPP | It must be running |

On Windows, [XAMPP](https://www.apachefriends.org) gives you PHP and MySQL, and [Composer](https://getcomposer.org/download/) is a separate installer. You only need Node.js (20.19 or newer) to change the interface.

`composer.lock` pins the package versions, including Laravel 12, so everyone installs the same ones.

### Set up (once)

1. Start MySQL. In XAMPP, press **Start** next to MySQL.
2. Open a terminal and run:

   ```
   git clone https://github.com/CodeWithDikshya/kharcha.git
   cd kharcha
   composer install
   composer setup
   ```

   `composer setup` creates your `.env` file, then the `kharcha` database and its tables.

3. If it says **Access denied**, your MySQL has a password. Open `.env`, fill in `DB_USERNAME` and `DB_PASSWORD`, and run `composer setup` again.

### Start it (each time)

```
php artisan serve
```

Open http://localhost:8000, create your account, then log in. Keep the terminal open while you use the app, and press Ctrl+C to stop it.

### Try it with sample data

```
php artisan db:seed
```

Then log in with `demo@example.com` and the password `password`. Running it again resets the demo account only.

## Put it online

You need a server or hosting plan with PHP 8.2 or newer, Composer, MySQL or MariaDB, HTTPS and a terminal (SSH). The database must be MySQL or MariaDB, because the monthly totals use a MySQL function. You don't need Node.js on the server, since the built interface is in `public/build`.

1. Create an empty database and a database user for it.
2. On the server, get the code and create the settings file:

   ```
   git clone https://github.com/CodeWithDikshya/kharcha.git
   cd kharcha
   composer install --no-dev --optimize-autoloader
   cp .env.example .env
   ```

3. Open `.env` and change these. Leave `APP_KEY` empty for now.

   ```
   APP_ENV=production
   APP_DEBUG=false
   APP_URL=https://your-domain.example
   DB_HOST=your-database-host
   DB_DATABASE=your-database
   DB_USERNAME=your-database-user
   DB_PASSWORD=your-database-password
   SESSION_SECURE_COOKIE=true
   LOG_LEVEL=error
   ```

4. Create the key and the tables, then cache the settings:

   ```
   php artisan key:generate --force
   php artisan migrate --force
   php artisan optimize
   ```

5. Point the domain at the `public` folder, not at the project folder. Otherwise visitors could open private files such as `.env`.
6. Let the web server write to `storage` and `bootstrap/cache`.

Before you share the address:

- **Don't run `php artisan db:seed` on it**, unless you want a public demo. The demo account's password is written in this file.
- **Anyone with the address can create an account.** Each person sees only their own expenses.
- **If pages load without styling**, your host probably handles HTTPS in front of the app. In `bootstrap/app.php`, add `$middleware->trustProxies(at: '*');` inside `withMiddleware`, then run `php artisan optimize` again. Only do this if visitors can't reach the app except through the host's proxy.

### Update it

```
git pull
composer install --no-dev --optimize-autoloader
php artisan migrate --force
php artisan optimize
```

Run `php artisan optimize` after every change to `.env` too.

## Settings

These are in `.env`. On your computer, restart `php artisan serve` after a change. Online, run `php artisan optimize`.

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

Leave that running beside `php artisan serve`, and the page updates as you edit. When you finish, run `npm run build` and commit `public/build` with your changes.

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

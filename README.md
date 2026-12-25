# WoocaPlus

WoocaPlus is a customer-club and CRM platform for WooCommerce stores. The WordPress plugin syncs store data to the central API, and the admin and user panels manage membership, loyalty, campaigns, wallets, SMS, and reports.

## Repository parts

| Folder | Role | Local URL |
| --- | --- | --- |
| `woocaplus-user-backend` | NestJS API for the club and user panel | `http://localhost:3000` |
| `admin-backend` | Laravel API for the admin panel | `http://localhost:8000` |
| `admin-crm-woocaplus` | Next.js admin panel | `http://localhost:3001` |
| `user-crm-woocaplus` | Next.js user panel | `http://localhost:3002` |
| `Woocaplus WP Plugin` | WordPress/WooCommerce connector, version 1.2.11 | Installed in WordPress |

`dev-services-improved.py` can start the four local services together.

## Features

- WooCommerce site connection, tokens, and sync queues
- Customer, order, and product synchronization
- Membership tiers, points, rewards, discounts, referrals, and lotteries
- Admin and user CRM panels with Persian RTL screens
- Wallets, AI credit, SMS credit, and transaction history
- Campaigns, abandoned-cart flows, bundles, and intent offers
- Sales and club analytics
- Support tickets and package management in the admin API

## Tech stack

| Layer | Technology |
| --- | --- |
| User backend | Node.js 22, NestJS 11, TypeORM, PostgreSQL, Redis |
| Admin backend | PHP 8.3, Laravel 13, Sanctum, MySQL |
| Admin and user panels | Next.js, React, TypeScript |
| Store connector | PHP WordPress plugin for WooCommerce |

## Requirements

- Node.js 22
- PHP 8.3 and Composer
- PostgreSQL
- MySQL
- Redis
- WordPress with WooCommerce, for the plugin

## Local setup

### 1. User backend

```bash
cd woocaplus-user-backend
cp .env.example .env
npm install
```

On Windows, use `copy` instead of `cp`.

Set the database, JWT, SMS, and Redis values in `.env`. The example file lists `PORT=3001`, but the application default and local panels expect `3000`. Set `PORT=3000` for local development.

```bash
npm run migration:run
npm run start:dev
```

### 2. Admin backend

```bash
cd admin-backend
cp .env.example .env
composer install
php artisan key:generate
php artisan migrate
php -S 0.0.0.0:8000 -t public
```

### 3. Admin panel

Create `admin-crm-woocaplus/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000/api
```

```bash
cd admin-crm-woocaplus
npm install
npm run dev -- -p 3001
```

### 4. User panel

Create `user-crm-woocaplus/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:3000/api
```

```bash
cd user-crm-woocaplus
npm install
npm run dev -- -p 3002
```

### 5. WordPress plugin

Copy `Woocaplus WP Plugin` into `wp-content/plugins`, activate it, and connect the store from the plugin settings.

## Environment variables

### User backend

| Variable | Purpose |
| --- | --- |
| `PORT` | API port. Use `3000` locally |
| `DB_*` | PostgreSQL connection |
| `JWT_SECRET` | Access-token secret |
| `JWT_REFRESH_SECRET` | Refresh-token secret |
| `PLUGIN_JWT_SECRET` | Plugin token secret |
| `ADMIN_API_KEY` | Admin API key |
| `IRANPAYAMAK_*` | SMS provider settings |
| `REDIS_URL` | Redis connection |
| `CORS_ALLOWED_ORIGINS` | Allowed browser origins |

### Admin backend

| Variable | Purpose |
| --- | --- |
| `APP_KEY` | Laravel application key |
| `APP_URL` | Public admin API URL |
| `DB_*` | MySQL connection |
| `IRANPAYAMAK_*` | SMS provider settings |

### Panels

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | API base URL, including `/api` |

Keep real values only in local `.env` files. Do not commit them.

## Tests and builds

```bash
cd woocaplus-user-backend
npm test
npm run build

cd ../admin-backend
php artisan test

cd ../admin-crm-woocaplus
npm run build

cd ../user-crm-woocaplus
npm run build
```

## Security

- Do not commit `.env` files, database dumps, plugin tokens, or SMS keys.
- Keep JWT secrets and provider credentials on the server only.
- Restrict CORS origins in a live environment.
- Change default administrator credentials after installation.

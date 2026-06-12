# 🌱 seed-master

> Generate realistic fake seed data and insert it directly into PostgreSQL, MySQL, or MongoDB — via a single `npx` command.

[![npm version](https://img.shields.io/npm/v/seed-master.svg)](https://www.npmjs.com/package/seed-master)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%3E%3D18-brightgreen)](https://nodejs.org)

---

## ✨ Features

- 🗄️ **Multi-database** — PostgreSQL, MySQL, MongoDB out of the box
- 🧩 **Built-in models** — `users`, `products`, `orders`, `posts`, `addresses`
- 📋 **Custom schemas** — JSON-driven schema with full `@faker-js/faker` support
- 📦 **Batch insert** with real-time progress bar and ETA
- 📤 **Multiple outputs** — direct DB insert, JSON, SQL, CSV
- 🔗 **Relationship support** — `--ref users:userId` to link records
- ⚙️ **Config file** — `seed-master.config.json` for project defaults

---

## 📦 Installation

### One-time use (no install needed)
```bash
npx seed-master generate users 1000
```

### Install globally
```bash
npm install -g seed-master
seed-master generate products 500
```

### Install as dev dependency
```bash
npm install --save-dev seed-master
npx seed-master generate orders 200
```

---

## 🚀 Quick Start

```bash
# Seed 1000 users into PostgreSQL
npx seed-master generate users 1000 --db postgres

# Generate 500 products as JSON (no DB required)
npx seed-master generate products 500 --output json

# Seed 200 orders into MongoDB
npx seed-master generate orders 200 --db mongo

# Generate SQL INSERT file
npx seed-master generate addresses 100 --output sql

# Use a custom schema
npx seed-master generate --schema ./my-schema.json 300 --output json

# List available built-in models
npx seed-master list
```

---

## 🗄️ Database Setup

### `.env` file (recommended)

Copy `.env.example` to `.env` in your project root:

```bash
cp .env.example .env
```

Then set your connection URL:

| Database   | Example URL |
|------------|-------------|
| PostgreSQL | `DATABASE_URL=postgresql://user:pass@localhost:5432/mydb` |
| MySQL      | `DATABASE_URL=mysql://user:pass@localhost:3306/mydb` |
| MongoDB    | `DATABASE_URL=mongodb://localhost:27017/mydb` |
| MongoDB Atlas | `DATABASE_URL=mongodb+srv://user:pass@cluster.mongodb.net/mydb` |

### Explicit `--connection` flag

```bash
npx seed-master generate users 100 --connection "postgresql://user:pass@localhost:5432/mydb"
```

> **Note:** For PostgreSQL and MySQL, the target table must already exist. seed-master does **not** auto-create tables. Use `--output sql` to generate a script you can review first.

---

## 🧩 Supported Built-in Models

| Model       | Fields |
|-------------|--------|
| `users`     | `id`, `name`, `email`, `phone`, `passwordHash`, `avatar`, `createdAt` |
| `products`  | `id`, `title`, `price`, `category`, `stock`, `sku`, `description`, `imageUrl`, `createdAt` |
| `orders`    | `id`, `orderId`, `userId`, `total`, `status`, `items` (JSON), `createdAt` |
| `posts`     | `id`, `title`, `slug`, `body`, `authorId`, `tags` (JSON), `published`, `publishedAt`, `createdAt` |
| `addresses` | `id`, `userId`, `street`, `city`, `state`, `country`, `zip`, `latitude`, `longitude`, `type`, `isPrimary`, `createdAt` |

---

## 📋 Custom Schema Guide

Create a JSON file describing your model:

**`my-schema.json`**
```json
{
  "model": "employees",
  "fields": {
    "id": "faker.string.uuid",
    "name": "faker.person.fullName",
    "email": "faker.internet.email",
    "salary": "faker.number.int({ min: 30000, max: 120000 })",
    "department": "faker.commerce.department",
    "hireDate": "faker.date.past",
    "isActive": "faker.datatype.boolean"
  }
}
```

Then run:
```bash
npx seed-master generate --schema ./my-schema.json 500 --output json
```

### Supported faker methods

Any method from [`@faker-js/faker`](https://fakerjs.dev/api/) is supported:

```json
{
  "fields": {
    "name":       "faker.person.fullName",
    "email":      "faker.internet.email",
    "age":        "faker.number.int({ min: 18, max: 65 })",
    "city":       "faker.location.city",
    "company":    "faker.company.name",
    "color":      "faker.color.human",
    "sentence":   "faker.lorem.sentence",
    "uuid":       "faker.string.uuid",
    "timestamp":  "faker.date.recent"
  }
}
```

---

## 📤 Output Modes

| Mode     | Flag               | Description |
|----------|--------------------|-------------|
| `insert` | `--output insert`  | Default — inserts directly into the database |
| `json`   | `--output json`    | Saves to `./seed-output/<model>.json` |
| `sql`    | `--output sql`     | Saves to `./seed-output/<model>.sql` |
| `csv`    | `--output csv`     | Saves to `./seed-output/<model>.csv` |

---

## 🔗 Relationship Support (`--ref`)

Link generated records to existing records in another table/collection:

```bash
# First, seed users
npx seed-master generate users 100 --db postgres

# Then seed orders, referencing real user IDs
npx seed-master generate orders 200 --db postgres --ref users:userId
```

The `--ref <model>:<field>` flag:
1. Fetches up to 10,000 existing `id` values from the `<model>` table
2. Randomly assigns them to `<field>` in each generated record

---

## ⚙️ Config File

Create `seed-master.config.json` at your project root for persistent defaults:

```json
{
  "db": "postgres",
  "connection": "postgresql://user:pass@localhost:5432/mydb",
  "batchSize": 200,
  "defaultOutput": "insert"
}
```

**Priority order:** CLI flags > `seed-master.config.json` > `.env` > built-in defaults

---

## 📊 CLI Reference

```
Usage: seed-master generate [model] [count] [options]
       seed-master list

Commands:
  generate [model] [count]   Generate and seed fake data
  list                       List all built-in model templates

Options for generate:
  --db <type>           Database type: postgres | mysql | mongo
  --connection <url>    Database connection URL
  --output <mode>       Output mode: insert | json | sql | csv  [default: insert]
  --batch-size <n>      Records per batch                        [default: 100]
  --schema <path>       Path to custom JSON schema file
  --ref <ref>           Relationship: <model>:<field> (e.g. users:userId)
  -v, --version         Show version
  -h, --help            Show help
```

### Examples

```bash
# Basic usage
npx seed-master generate users 1000

# With explicit DB type
npx seed-master generate products 500 --db postgres

# MongoDB with JSON output
npx seed-master generate orders 200 --db mongo --output json

# Custom batch size
npx seed-master generate posts 10000 --batch-size 500

# Custom schema to CSV
npx seed-master generate --schema ./employees.json 1000 --output csv

# Relationship linking
npx seed-master generate orders 200 --db postgres --ref users:userId

# Override connection URL
npx seed-master generate users 50 --connection "postgresql://admin:secret@db.example.com:5432/prod"
```

---

## 🛠️ Development

```bash
# Clone the repo
git clone https://github.com/your-username/seed-master.git
cd seed-master

# Install dependencies
npm install

# Build TypeScript
npm run build

# Run in dev mode (ts-node)
npm run dev -- generate users 10 --output json

# Type check (no emit)
npm run lint
```

---

## 📁 Project Structure

```
seed-master/
├── src/
│   ├── cli.ts                     # Entry point — commander setup
│   ├── types.ts                   # Shared TypeScript interfaces
│   ├── generator/
│   │   ├── index.ts               # Core generation orchestrator
│   │   ├── faker-resolver.ts      # Dot-path → faker value resolver
│   │   └── models/
│   │       ├── users.ts
│   │       ├── products.ts
│   │       ├── orders.ts
│   │       ├── posts.ts
│   │       └── addresses.ts
│   ├── db/
│   │   ├── index.ts               # DB type detection & adapter factory
│   │   ├── postgres.ts            # PostgreSQL adapter (pg)
│   │   ├── mysql.ts               # MySQL adapter (mysql2)
│   │   └── mongo.ts               # MongoDB adapter (mongodb)
│   ├── output/
│   │   ├── json.ts
│   │   ├── sql.ts
│   │   └── csv.ts
│   └── utils/
│       ├── config.ts              # Config loading & merging
│       ├── logger.ts              # Chalk-based UX logging
│       └── progress.ts            # cli-progress wrapper
├── bin/
│   └── seed-master.js             # npx shebang entry
├── .env.example
├── seed-master.config.json
├── package.json
└── tsconfig.json
```

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feat/my-feature`
3. Commit your changes: `git commit -m 'feat: add my feature'`
4. Push to the branch: `git push origin feat/my-feature`
5. Open a Pull Request

Please follow [Conventional Commits](https://www.conventionalcommits.org/) for commit messages.

---

## 📄 License

MIT © seed-master contributors
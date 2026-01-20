# MySQL Workbench Clone - Frontend

A Tauri v2 desktop application that serves as a MySQL Workbench clone with read-only access.

## Features

- 🔌 **Connection Management** - Connect to multiple MySQL databases
- 📊 **Database Explorer** - Browse databases, tables, and columns
- ✏️ **SQL Editor** - Write queries with syntax highlighting
- 📋 **Results Panel** - View query results in a table format
- 🔒 **Read-Only Mode** - Only SELECT, SHOW, DESCRIBE, EXPLAIN queries allowed

## Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [Rust](https://rustup.rs/) (for Tauri)
- Backend API running on `http://localhost:3000`

## Setup

```bash
# Install dependencies
npm install

# Run in development mode
npm run tauri dev

# Build for production
npm run tauri build
```

## Architecture

```
[Tauri Desktop App]
        ↓ HTTPS
[Backend API] (NestJS - port 3000)
        ↓
     MySQL
```

The Tauri app never connects to MySQL directly. It sends SQL queries to the backend service, which executes them and returns results.

## Environment Variables

Create a `.env` file:

```
VITE_API_URL=http://localhost:3000
```

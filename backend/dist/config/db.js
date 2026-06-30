"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.useMockDb = exports.pool = void 0;
exports.query = query;
const pg_1 = require("pg");
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
let pool = null;
exports.pool = pool;
let useMockDb = false;
exports.useMockDb = useMockDb;
if (process.env.DATABASE_URL) {
    exports.pool = pool = new pg_1.Pool({
        connectionString: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_URL.includes('neon.tech') || process.env.DATABASE_URL.includes('sslmode=require')
            ? { rejectUnauthorized: false }
            : false,
    });
    pool.connect()
        .then((client) => {
        console.log('[DB] Connected to PostgreSQL database successfully.');
        client.release();
    })
        .catch((err) => {
        console.error('[DB] PostgreSQL connection error:', err.message);
        console.log('[DB] Falling back to In-Memory mock database mode.');
        exports.useMockDb = useMockDb = true;
    });
}
else {
    console.log('[DB] DATABASE_URL not set. Falling back to In-Memory mock database mode.');
    exports.useMockDb = useMockDb = true;
}
async function query(text, params) {
    if (useMockDb || !pool) {
        throw new Error('Database is in mock mode. Queries are not routed to PostgreSQL.');
    }
    return pool.query(text, params);
}

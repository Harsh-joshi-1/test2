"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const dotenv_1 = __importDefault(require("dotenv"));
const routes_1 = __importDefault(require("./routes"));
dotenv_1.default.config();
const app = (0, express_1.default)();
const PORT = process.env.PORT || 5000;
app.use((0, cors_1.default)({
    origin: '*',
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
}));
app.use(express_1.default.json());
app.use(express_1.default.urlencoded({ extended: true }));
app.get('/health', (req, res) => {
    res.status(200).json({ success: true, message: 'Server is healthy', data: { timestamp: new Date() } });
});
app.use('/api', routes_1.default);
// Standardised express 404 handler
app.use((req, res, next) => {
    res.status(404).json({ success: false, message: 'Resource not found', errors: [] });
});
// Standardised global error handler
app.use((err, req, res, next) => {
    console.error('[API Error]', err.stack || err);
    res.status(err.status || 500).json({
        success: false,
        message: err.message || 'Internal Server Error',
        errors: process.env.NODE_ENV === 'development' ? [err.stack] : []
    });
});
app.listen(PORT, () => {
    console.log(`====================================================`);
    console.log(`🚀 Grey Volk HRMS Backend Server running on port ${PORT}`);
    console.log(`🔗 Health Check: http://localhost:${PORT}/health`);
    console.log(`====================================================`);
});
exports.default = app;

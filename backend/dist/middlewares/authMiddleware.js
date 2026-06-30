"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireRoles = exports.authMiddleware = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const repositories_1 = require("../repositories");
const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production';
const authMiddleware = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization;
        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return res.status(401).json({ success: false, message: 'Authorization token required', errors: [] });
        }
        const token = authHeader.split(' ')[1];
        const decoded = jsonwebtoken_1.default.verify(token, JWT_SECRET);
        const user = await repositories_1.EmployeeRepository.findById(decoded.id);
        if (!user) {
            return res.status(401).json({ success: false, message: 'User not found', errors: [] });
        }
        const rolesMap = {
            1: 'Employee',
            2: 'Manager',
            3: 'Finance',
            4: 'HR/Admin'
        };
        req.user = {
            id: user.id,
            email: user.email,
            role_id: user.role_id,
            role_name: rolesMap[user.role_id] || 'Employee',
            department_id: user.department_id
        };
        next();
    }
    catch (err) {
        return res.status(401).json({ success: false, message: 'Invalid or expired token', errors: [err.message] });
    }
};
exports.authMiddleware = authMiddleware;
const requireRoles = (allowedRoles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ success: false, message: 'Unauthorized', errors: [] });
        }
        if (!allowedRoles.includes(req.user.role_name)) {
            return res.status(403).json({ success: false, message: `Access denied. Requires one of: ${allowedRoles.join(', ')}`, errors: [] });
        }
        next();
    };
};
exports.requireRoles = requireRoles;

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { EmployeeRepository } from '../repositories';

const JWT_SECRET = process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production';

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    email: string;
    role_id: number;
    role_name: string;
    department_id: number | null;
  };
}

export const authMiddleware = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authorization token required', errors: [] });
    }

    const token = authHeader.split(' ')[1];
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    const user = await EmployeeRepository.findById(decoded.id);
    if (!user) {
      return res.status(401).json({ success: false, message: 'User not found', errors: [] });
    }

    const rolesMap: { [key: number]: string } = {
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
  } catch (err: any) {
    return res.status(401).json({ success: false, message: 'Invalid or expired token', errors: [err.message] });
  }
};

export const requireRoles = (allowedRoles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Unauthorized', errors: [] });
    }

    if (!allowedRoles.includes(req.user.role_name)) {
      return res.status(403).json({ success: false, message: `Access denied. Requires one of: ${allowedRoles.join(', ')}`, errors: [] });
    }

    next();
  };
};

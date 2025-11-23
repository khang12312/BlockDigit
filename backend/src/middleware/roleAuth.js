const jwt = require('jsonwebtoken');
const User = require('../models/User');

/**
 * Role-Based Authorization Middleware
 */

// Check if user has specific role
const requireRole = (allowedRoles) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required'
                });
            }

            // Convert single role to array
            const roles = Array.isArray(allowedRoles) ? allowedRoles : [allowedRoles];

            if (!roles.includes(req.user.role)) {
                return res.status(403).json({
                    success: false,
                    message: 'Insufficient permissions for this action',
                    requiredRole: roles,
                    yourRole: req.user.role
                });
            }

            next();
        } catch (error) {
            console.error('Role check error:', error);
            res.status(500).json({
                success: false,
                message: 'Authorization error'
            });
        }
    };
};

// Check if user has specific permission
const requirePermission = (requiredPermissions) => {
    return async (req, res, next) => {
        try {
            if (!req.user) {
                return res.status(401).json({
                    success: false,
                    message: 'Authentication required'
                });
            }

            const user = await User.findById(req.user.userId).select('permissions role');
            if (!user) {
                return res.status(404).json({
                    success: false,
                    message: 'User not found'
                });
            }

            // Super admin has all permissions
            if (user.role === 'super_admin') {
                return next();
            }

            // Convert single permission to array
            const permissions = Array.isArray(requiredPermissions) ? requiredPermissions : [requiredPermissions];

            // Check if user has at least one of the required permissions
            const hasPermission = permissions.some(permission => 
                user.permissions && user.permissions.includes(permission)
            );

            if (!hasPermission) {
                return res.status(403).json({
                    success: false,
                    message: 'You do not have permission for this action',
                    requiredPermissions: permissions,
                    yourPermissions: user.permissions || []
                });
            }

            next();
        } catch (error) {
            console.error('Permission check error:', error);
            res.status(500).json({
                success: false,
                message: 'Authorization error'
            });
        }
    };
};

// Super admin only
const requireSuperAdmin = requireRole('super_admin');

// Payout admin or super admin
const requirePayoutAdmin = requireRole(['super_admin', 'payout_admin']);

// Report admin or super admin
const requireReportAdmin = requireRole(['super_admin', 'report_admin']);

// Notification admin or super admin
const requireNotificationAdmin = requireRole(['super_admin', 'notification_admin']);

// Any admin type
const requireAnyAdmin = requireRole(['super_admin', 'payout_admin', 'report_admin', 'notification_admin']);

module.exports = {
    requireRole,
    requirePermission,
    requireSuperAdmin,
    requirePayoutAdmin,
    requireReportAdmin,
    requireNotificationAdmin,
    requireAnyAdmin
};

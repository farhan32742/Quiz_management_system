const jwt = require('jsonwebtoken');
const db = require('../config/db');
const config = require('../config/env');

const authenticateJWT = async (req, res, next) => {
    console.log('=== AUTHENTICATE JWT CALLED ===');
    console.log('authenticateJWT middleware called for:', req.method, req.path);
    console.log('Headers:', req.headers.authorization ? 'Token present' : 'No token');

    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        console.log('No auth header or invalid format');
        return res.status(401).json({ error: 'Access token required' });
    }

    const token = authHeader.substring(7);
    console.log('Token extracted, length:', token.length);

    try {
        const decoded = jwt.verify(token, config.jwtSecret);
        console.log('JWT decoded:', { userId: decoded.userId });

        // Verify user still exists and is active
        const [users] = await db.execute(
            'SELECT u.*, r.role_name FROM users u JOIN roles r ON u.role_id = r.id WHERE u.id = ? AND u.is_active = TRUE',
            [decoded.userId]
        );

        console.log('User lookup result:', users.length > 0 ? 'User found' : 'User not found');

        if (users.length === 0) {
            return res.status(401).json({ error: 'User not found or inactive' });
        }

        req.user = users[0];
        console.log('Authentication successful for user:', req.user.username);
        next();
    } catch (error) {
        console.log('JWT verification error:', error.message);
        return res.status(401).json({ error: 'Invalid or expired token' });
    }
};

const authorizeRole = (roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return res.status(401).json({ error: 'Authentication required' });
        }

        if (!roles.includes(req.user.role_name)) {
            return res.status(403).json({ error: 'Insufficient permissions' });
        }

        next();
    };
};

module.exports = { authenticateJWT, authorizeRole };

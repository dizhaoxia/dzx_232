const jwt = require('jsonwebtoken');
const Agent = require('../models/Agent');

const auth = async (req, res, next) => {
  try {
    const authHeader = req.header('Authorization');

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ message: '未提供认证令牌' });
    }

    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const agent = await Agent.findById(decoded.agentId).select('-password');

    if (!agent) {
      return res.status(401).json({ message: '认证无效' });
    }

    req.agent = agent;
    req.token = token;
    next();
  } catch (error) {
    res.status(401).json({ message: '认证失败', error: error.message });
  }
};

module.exports = auth;

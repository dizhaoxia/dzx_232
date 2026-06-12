const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Agent = require('../models/Agent');
const auth = require('../middleware/auth');

router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ message: '请输入用户名和密码' });
    }

    const agent = await Agent.findOne({ username });

    if (!agent) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const isMatch = await agent.comparePassword(password);

    if (!isMatch) {
      return res.status(401).json({ message: '用户名或密码错误' });
    }

    const token = jwt.sign(
      { agentId: agent._id },
      process.env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    agent.status = 'online';
    agent.lastOnline = new Date();
    await agent.save();

    res.json({
      token,
      agent: {
        _id: agent._id,
        username: agent.username,
        status: agent.status,
        lastOnline: agent.lastOnline,
        createdAt: agent.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: '登录失败', error: error.message });
  }
});

router.post('/logout', auth, async (req, res) => {
  try {
    const agent = await Agent.findById(req.agent._id);
    if (agent) {
      agent.status = 'offline';
      agent.lastOnline = new Date();
      await agent.save();
    }
    res.json({ message: '登出成功' });
  } catch (error) {
    res.status(500).json({ message: '登出失败', error: error.message });
  }
});

router.get('/me', auth, async (req, res) => {
  try {
    const agent = await Agent.findById(req.agent._id).select('-password');
    if (!agent) {
      return res.status(404).json({ message: '客服不存在' });
    }
    res.json({ agent });
  } catch (error) {
    res.status(500).json({ message: '获取信息失败', error: error.message });
  }
});

module.exports = router;

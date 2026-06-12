const express = require('express');
const router = express.Router();
const Agent = require('../models/Agent');
const Conversation = require('../models/Conversation');
const auth = require('../middleware/auth');
const { checkQueue } = require('../utils/assignment');

router.get('/', auth, async (req, res) => {
  try {
    const agents = await Agent.find().select('-password').sort({ createdAt: 1 });
    const result = [];
    for (const agent of agents) {
      const activeCount = await Conversation.countDocuments({
        agentId: agent._id,
        status: 'active'
      });
      result.push({
        ...agent.toObject(),
        activeConversations: activeCount
      });
    }
    res.json({ agents: result });
  } catch (error) {
    res.status(500).json({ message: '获取客服列表失败', error: error.message });
  }
});

router.put('/status', auth, async (req, res) => {
  try {
    const { status } = req.body;

    if (!['online', 'offline', 'busy'].includes(status)) {
      return res.status(400).json({ message: '无效的状态值' });
    }

    const agent = await Agent.findById(req.agent._id);
    if (!agent) {
      return res.status(404).json({ message: '客服不存在' });
    }

    agent.status = status;
    agent.lastOnline = new Date();
    await agent.save();

    if (status === 'online') {
      await checkQueue(req.io);
    }

    res.json({
      agent: {
        _id: agent._id,
        username: agent.username,
        status: agent.status,
        lastOnline: agent.lastOnline
      }
    });
  } catch (error) {
    res.status(500).json({ message: '更新状态失败', error: error.message });
  }
});

module.exports = router;

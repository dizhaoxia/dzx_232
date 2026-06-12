const express = require('express');
const router = express.Router();
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const Agent = require('../models/Agent');
const auth = require('../middleware/auth');
const { checkQueue } = require('../utils/assignment');

const getAgentConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      agentId: req.agent._id,
      status: { $ne: 'ended' }
    }).sort({ lastMessageAt: -1 });

    const result = [];
    for (const conv of conversations) {
      const unreadCount = await Message.countDocuments({
        conversationId: conv._id,
        senderType: 'visitor',
        read: false
      });
      const lastMessage = await Message.findOne({
        conversationId: conv._id
      }).sort({ timestamp: -1 });

      result.push({
        ...conv.toObject(),
        unreadCount,
        lastMessage: lastMessage ? lastMessage.content : null,
        lastMessageTime: lastMessage ? lastMessage.timestamp : null
      });
    }

    res.json({ conversations: result });
  } catch (error) {
    res.status(500).json({ message: '获取会话列表失败', error: error.message });
  }
};

const getConversationMessages = async (req, res) => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ message: '会话不存在' });
    }

    if (conversation.agentId && conversation.agentId.toString() !== req.agent._id.toString()) {
      return res.status(403).json({ message: '无权访问该会话' });
    }

    const messages = await Message.find({
      conversationId: id
    }).sort({ timestamp: 1 });

    await Message.updateMany(
      { conversationId: id, senderType: 'visitor', read: false },
      { read: true }
    );

    res.json({ messages });
  } catch (error) {
    res.status(500).json({ message: '获取消息失败', error: error.message });
  }
};

router.get('/', auth, getAgentConversations);
router.get('/agent/conversations', auth, getAgentConversations);

router.get('/:id/messages', auth, getConversationMessages);
router.get('/agent/conversations/:id/messages', auth, getConversationMessages);

router.get('/visitor/:visitorId', async (req, res) => {
  try {
    const { visitorId } = req.params;

    const conversations = await Conversation.find({
      visitorId
    }).sort({ startedAt: -1 }).limit(20);

    const result = [];
    for (const conv of conversations) {
      const messages = await Message.find({
        conversationId: conv._id
      }).sort({ timestamp: 1 });

      let agentName = null;
      if (conv.agentId) {
        const agent = await Agent.findById(conv.agentId);
        agentName = agent ? agent.username : null;
      }

      result.push({
        conversation: conv,
        messages,
        agentName
      });
    }

    res.json({ history: result });
  } catch (error) {
    res.status(500).json({ message: '获取历史会话失败', error: error.message });
  }
});

router.post('/:id/end', auth, async (req, res) => {
  try {
    const { id } = req.params;

    const conversation = await Conversation.findById(id);
    if (!conversation) {
      return res.status(404).json({ message: '会话不存在' });
    }

    if (conversation.agentId && conversation.agentId.toString() !== req.agent._id.toString()) {
      return res.status(403).json({ message: '无权结束该会话' });
    }

    conversation.status = 'ended';
    conversation.endedAt = new Date();
    await conversation.save();

    if (conversation.agentId) {
      const activeCount = await Conversation.countDocuments({
        agentId: conversation.agentId,
        status: 'active'
      });
      if (activeCount === 0) {
        const agent = await Agent.findById(conversation.agentId);
        if (agent && agent.status === 'busy') {
          agent.status = 'online';
          agent.lastOnline = new Date();
          await agent.save();
          if (req.io) {
            await checkQueue(req.io);
          }
        }
      }
    }

    if (req.io) {
      req.io.to(id.toString()).emit('conversation:ended', { conversation: conversation.toJSON() });
    }

    res.json({ message: '会话已结束', conversation: conversation.toJSON() });
  } catch (error) {
    res.status(500).json({ message: '结束会话失败', error: error.message });
  }
});

const getVisitorConversation = async (req, res) => {
  try {
    const visitorId = req.params.visitorId || req.query.visitorId;

    if (!visitorId) {
      return res.status(400).json({ message: '缺少访客ID' });
    }

    let conversation = await Conversation.findOne({
      visitorId,
      status: { $in: ['waiting', 'active'] }
    }).populate('agentId', 'username status');

    if (conversation) {
      const messages = await Message.find({
        conversationId: conversation._id
      }).sort({ timestamp: 1 });

      return res.json({
        conversation,
        messages
      });
    }

    res.json({ conversation: null, messages: [] });
  } catch (error) {
    res.status(500).json({ message: '获取会话失败', error: error.message });
  }
};

router.get('/visitor/:visitorId/conversation', getVisitorConversation);
router.get('/visitor/conversation', getVisitorConversation);

module.exports = router;

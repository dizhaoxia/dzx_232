const jwt = require('jsonwebtoken');
const Agent = require('../models/Agent');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { assignConversation, checkQueue, updateQueuePositions } = require('../utils/assignment');

const getToken = (socket, data) => {
  return (socket.handshake && socket.handshake.auth && socket.handshake.auth.token)
    || (data && data.auth && data.auth.token);
};

const getAgentConversationsForSocket = async (agentId) => {
  const conversations = await Conversation.find({
    agentId,
    status: { $ne: 'ended' }
  }).sort({ lastMessageAt: -1 }).populate('agentId', 'username status');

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
      ...conv.toJSON(),
      unreadCount,
      lastMessage: lastMessage ? lastMessage.content : null,
      lastMessageTime: lastMessage ? lastMessage.timestamp : null
    });
  }
  return result;
};

const socketHandler = (io) => {
  io.on('connection', (socket) => {
    handleVisitorEvents(socket, io);
    handleAgentEvents(socket, io);
    handleDisconnect(socket, io);
  });
};

const handleVisitorEvents = (socket, io) => {
  socket.on('visitor:join', async (data) => {
    try {
      const { visitorId, visitorName } = data;

      if (!visitorId) {
        socket.emit('error', { message: '缺少访客ID' });
        return;
      }

      let conversation = await Conversation.findOne({
        visitorId,
        status: { $in: ['waiting', 'active'] }
      }).populate('agentId', 'username status');

      if (conversation) {
        socket.join(conversation._id.toString());
        socket.data.visitorId = visitorId;
        socket.data.conversationId = conversation._id.toString();

        const messages = await Message.find({
          conversationId: conversation._id
        }).sort({ timestamp: 1 });

        const populatedConversation = conversation.toJSON();
        const messagesJSON = messages.map(m => m.toJSON());

        socket.emit('conversation:current', {
          conversation: populatedConversation,
          messages: messagesJSON
        });

        socket.emit('visitor:joined', {
          conversation: populatedConversation,
          messages: messagesJSON
        });

        if (conversation.status === 'waiting') {
          const waitingConversations = await Conversation.find({
            status: 'waiting'
          }).sort({ queuePosition: 1 });
          const position = waitingConversations.findIndex(
            c => c._id.toString() === conversation._id.toString()
          ) + 1;
          socket.emit('queue:update', { position, conversationId: conversation._id });
        }
        return;
      }

      conversation = new Conversation({
        visitorId,
        visitorName: visitorName || undefined
      });

      await assignConversation(conversation, io);

      socket.join(conversation._id.toString());
      socket.data.visitorId = visitorId;
      socket.data.conversationId = conversation._id.toString();

      const populatedConversation = await conversation.populate('agentId', 'username status');
      const conversationJSON = populatedConversation.toJSON();

      socket.emit('conversation:current', {
        conversation: conversationJSON,
        messages: []
      });

      socket.emit('visitor:joined', {
        conversation: conversationJSON,
        messages: []
      });

      if (populatedConversation.status === 'waiting') {
        socket.emit('queue:update', {
          position: populatedConversation.queuePosition,
          conversationId: populatedConversation._id
        });
      }

      if (populatedConversation.agentId) {
        io.to(populatedConversation.agentId._id.toString()).emit('conversation:assigned', {
          conversation: conversationJSON
        });
      }

      io.emit('conversation:new', { conversation: conversationJSON });
    } catch (error) {
      console.error('visitor:join error:', error);
      socket.emit('error', { message: '加入会话失败', error: error.message });
    }
  });

  socket.on('visitor:message', async (data) => {
    try {
      const { conversationId, content, senderName, tempId } = data;
      const visitorId = socket.data.visitorId;

      if (!conversationId || !content) {
        socket.emit('error', { message: '缺少必要参数' });
        return;
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        socket.emit('error', { message: '会话不存在' });
        return;
      }

      if (conversation.status === 'ended') {
        socket.emit('error', { message: '会话已结束' });
        return;
      }

      const message = new Message({
        conversationId,
        senderType: 'visitor',
        senderId: visitorId || conversation.visitorId,
        senderName: senderName || conversation.visitorName,
        content
      });
      await message.save();

      conversation.lastMessageAt = new Date();
      await conversation.save();

      const messageJSON = message.toJSON();

      socket.emit('message:sent', { message: messageJSON, tempId });

      io.to(conversationId).emit('message:new', { message: messageJSON });

      if (conversation.agentId) {
        io.to(conversation.agentId.toString()).emit('message:notify', {
          conversationId,
          message: messageJSON
        });
      }
    } catch (error) {
      console.error('visitor:message error:', error);
      socket.emit('error', { message: '发送消息失败', error: error.message });
    }
  });

  socket.on('visitor:typing', (data) => {
    const { conversationId, isTyping } = data;
    if (conversationId) {
      socket.to(conversationId).emit('visitor:typing', {
        conversationId,
        isTyping,
        visitorId: socket.data.visitorId
      });
    }
  });

  const handleVisitorEnd = async (data) => {
    try {
      const { conversationId } = data;

      if (!conversationId) {
        socket.emit('error', { message: '缺少会话ID' });
        return;
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        socket.emit('error', { message: '会话不存在' });
        return;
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
            await checkQueue(io);
          }
        }
      }

      const endedConversation = conversation.toJSON();
      io.to(conversationId).emit('conversation:ended', { conversation: endedConversation });
    } catch (error) {
      console.error('visitor:end error:', error);
      socket.emit('error', { message: '结束会话失败', error: error.message });
    }
  };

  socket.on('visitor:end', handleVisitorEnd);
  socket.on('visitor:endConversation', handleVisitorEnd);
};

const handleAgentEvents = (socket, io) => {
  socket.on('agent:join', async (data) => {
    try {
      const token = getToken(socket, data);

      if (!token) {
        socket.emit('error', { message: '未提供认证令牌' });
        socket.disconnect(true);
        return;
      }

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        socket.emit('error', { message: '认证令牌无效' });
        socket.disconnect(true);
        return;
      }

      const agent = await Agent.findById(decoded.agentId);
      if (!agent) {
        socket.emit('error', { message: '客服不存在' });
        socket.disconnect(true);
        return;
      }

      agent.status = 'online';
      agent.lastOnline = new Date();
      await agent.save();

      socket.join(agent._id.toString());
      socket.data.agentId = agent._id.toString();

      const agentInfo = {
        _id: agent._id,
        username: agent.username,
        status: agent.status,
        lastOnline: agent.lastOnline
      };

      socket.emit('visitor:joined', {
        agent: agentInfo
      });

      const conversations = await getAgentConversationsForSocket(agent._id);
      socket.emit('agent:conversations', { conversations });

      await checkQueue(io);
    } catch (error) {
      console.error('agent:join error:', error);
      socket.emit('error', { message: '上线失败', error: error.message });
    }
  });

  const handleAgentMessage = async (data) => {
    try {
      const token = getToken(socket, data);
      const { conversationId, content, tempId } = data;

      if (!token || !conversationId || !content) {
        socket.emit('error', { message: '缺少必要参数' });
        return;
      }

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        socket.emit('error', { message: '认证令牌无效' });
        return;
      }

      const agent = await Agent.findById(decoded.agentId);
      if (!agent) {
        socket.emit('error', { message: '客服不存在' });
        return;
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        socket.emit('error', { message: '会话不存在' });
        return;
      }

      if (conversation.status === 'ended') {
        socket.emit('error', { message: '会话已结束' });
        return;
      }

      const message = new Message({
        conversationId,
        senderType: 'agent',
        senderId: agent._id.toString(),
        senderName: agent.username,
        content
      });
      await message.save();

      conversation.lastMessageAt = new Date();
      await conversation.save();

      const messageJSON = message.toJSON();

      socket.emit('message:sent', { message: messageJSON, tempId });

      io.to(conversationId).emit('message:new', { message: messageJSON });
    } catch (error) {
      console.error('agent:message error:', error);
      socket.emit('error', { message: '发送消息失败', error: error.message });
    }
  };

  socket.on('agent:message', handleAgentMessage);
  socket.on('agent:sendMessage', handleAgentMessage);

  socket.on('agent:typing', (data) => {
    const { conversationId, isTyping } = data;
    const token = getToken(socket, data);
    if (conversationId && token) {
      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        return;
      }
      socket.to(conversationId).emit('agent:typing', {
        conversationId,
        isTyping,
        agentId: decoded.agentId
      });
    }
  });

  socket.on('agent:join_conversation', async (data) => {
    try {
      const { conversationId } = data;
      const token = getToken(socket, data);

      if (!conversationId || !token) {
        socket.emit('error', { message: '缺少必要参数' });
        return;
      }

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        socket.emit('error', { message: '认证令牌无效' });
        return;
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        socket.emit('error', { message: '会话不存在' });
        return;
      }

      if (conversation.agentId && conversation.agentId.toString() !== decoded.agentId) {
        socket.emit('error', { message: '无权加入该会话' });
        return;
      }

      socket.join(conversationId);

      const messages = await Message.find({
        conversationId
      }).sort({ timestamp: 1 });

      socket.emit('conversation:joined', {
        conversationId,
        messages: messages.map(m => m.toJSON())
      });
    } catch (error) {
      console.error('agent:join_conversation error:', error);
      socket.emit('error', { message: '加入会话失败', error: error.message });
    }
  });

  const handleAgentEnd = async (data) => {
    try {
      const { conversationId } = data;
      const token = getToken(socket, data);

      if (!conversationId || !token) {
        socket.emit('error', { message: '缺少必要参数' });
        return;
      }

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        socket.emit('error', { message: '认证令牌无效' });
        return;
      }

      const conversation = await Conversation.findById(conversationId);
      if (!conversation) {
        socket.emit('error', { message: '会话不存在' });
        return;
      }

      if (conversation.agentId && conversation.agentId.toString() !== decoded.agentId) {
        socket.emit('error', { message: '无权结束该会话' });
        return;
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
            await checkQueue(io);
          }
        }
      }

      const endedConversation = conversation.toJSON();
      io.to(conversationId).emit('conversation:ended', { conversation: endedConversation });
    } catch (error) {
      console.error('agent:end error:', error);
      socket.emit('error', { message: '结束会话失败', error: error.message });
    }
  };

  socket.on('agent:end', handleAgentEnd);
  socket.on('agent:endConversation', handleAgentEnd);

  socket.on('agent:updateStatus', async (data) => {
    try {
      const token = getToken(socket, data);
      const { status } = data;

      if (!token) {
        socket.emit('error', { message: '未提供认证令牌' });
        return;
      }

      if (!['online', 'offline', 'busy'].includes(status)) {
        socket.emit('error', { message: '无效的状态值' });
        return;
      }

      let decoded;
      try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
      } catch (err) {
        socket.emit('error', { message: '认证令牌无效' });
        return;
      }

      const agent = await Agent.findById(decoded.agentId);
      if (!agent) {
        socket.emit('error', { message: '客服不存在' });
        return;
      }

      agent.status = status;
      agent.lastOnline = new Date();
      await agent.save();

      if (status === 'online') {
        await checkQueue(io);
      }

      socket.emit('agent:statusUpdated', {
        agent: {
          _id: agent._id,
          username: agent.username,
          status: agent.status,
          lastOnline: agent.lastOnline
        }
      });
    } catch (error) {
      console.error('agent:updateStatus error:', error);
      socket.emit('error', { message: '更新状态失败', error: error.message });
    }
  });
};

const handleDisconnect = (socket, io) => {
  socket.on('disconnect', async () => {
    try {
      if (socket.data.agentId) {
        const agent = await Agent.findById(socket.data.agentId);
        if (agent) {
          agent.status = 'offline';
          agent.lastOnline = new Date();
          await agent.save();
        }
      }
    } catch (error) {
      console.error('disconnect error:', error);
    }
  });
};

module.exports = socketHandler;

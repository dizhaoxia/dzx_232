const Agent = require('../models/Agent');
const Conversation = require('../models/Conversation');

const getAvailableAgents = async () => {
  const agents = await Agent.find({
    status: 'online'
  }).sort({ lastOnline: 1 });
  return agents;
};

const assignConversation = async (conversation, io) => {
  const availableAgents = await getAvailableAgents();

  if (availableAgents.length === 0) {
    const waitingCount = await Conversation.countDocuments({ status: 'waiting' });
    conversation.queuePosition = waitingCount;
    await conversation.save();
    if (io) {
      io.emit('queue:update', { position: conversation.queuePosition, conversationId: conversation._id });
    }
    return null;
  }

  const assignedAgent = availableAgents[0];

  conversation.agentId = assignedAgent._id;
  conversation.status = 'active';
  conversation.queuePosition = null;
  conversation.lastMessageAt = conversation.lastMessageAt || new Date();
  await conversation.save();

  assignedAgent.status = 'busy';
  assignedAgent.lastOnline = new Date();
  await assignedAgent.save();

  await updateQueuePositions();

  if (io) {
    const updatedConversation = await conversation.populate('agentId', 'username status');
    const conversationJSON = updatedConversation.toJSON();
    io.to(assignedAgent._id.toString()).emit('conversation:assigned', { conversation: conversationJSON });
    io.emit('conversation:new', { conversation: conversationJSON });
  }

  return assignedAgent;
};

const checkQueue = async (io) => {
  const waitingConversations = await Conversation.find({
    status: 'waiting'
  }).sort({ queuePosition: 1, startedAt: 1 });

  for (const conversation of waitingConversations) {
    const availableAgents = await getAvailableAgents();
    if (availableAgents.length === 0) {
      break;
    }
    await assignConversation(conversation, io);
  }
};

const updateQueuePositions = async () => {
  const waitingConversations = await Conversation.find({
    status: 'waiting'
  }).sort({ startedAt: 1 });

  for (let i = 0; i < waitingConversations.length; i++) {
    waitingConversations[i].queuePosition = i + 1;
    await waitingConversations[i].save();
  }

  return waitingConversations;
};

module.exports = {
  getAvailableAgents,
  assignConversation,
  checkQueue,
  updateQueuePositions
};

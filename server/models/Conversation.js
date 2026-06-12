const mongoose = require('mongoose');

const conversationSchema = new mongoose.Schema({
  visitorId: {
    type: String,
    required: true
  },
  visitorName: {
    type: String,
    default: function () {
      const random = Math.floor(1000 + Math.random() * 9000);
      return `访客${random}`;
    }
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent',
    default: null
  },
  status: {
    type: String,
    enum: ['waiting', 'active', 'ended'],
    default: 'waiting'
  },
  startedAt: {
    type: Date,
    default: Date.now
  },
  endedAt: {
    type: Date
  },
  queuePosition: {
    type: Number
  },
  lastMessageAt: {
    type: Date
  }
});

conversationSchema.set('toJSON', {
  transform: function(doc, ret) {
    ret.createdAt = ret.startedAt;
    return ret;
  }
});

module.exports = mongoose.model('Conversation', conversationSchema);

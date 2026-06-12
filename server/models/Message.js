const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  conversationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Conversation',
    required: true
  },
  senderType: {
    type: String,
    enum: ['visitor', 'agent'],
    required: true
  },
  senderId: {
    type: String,
    required: true
  },
  senderName: {
    type: String
  },
  content: {
    type: String,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  },
  read: {
    type: Boolean,
    default: false
  }
});

messageSchema.set('toJSON', {
  transform: function(doc, ret) {
    ret.sender = ret.senderType;
    ret.createdAt = ret.timestamp;
    return ret;
  }
});

module.exports = mongoose.model('Message', messageSchema);

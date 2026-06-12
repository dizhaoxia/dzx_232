require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const mongoose = require('mongoose');
const Agent = require('./models/Agent');
const socketHandler = require('./socket/handler');

const authRoutes = require('./routes/auth');
const agentRoutes = require('./routes/agents');
const conversationRoutes = require('./routes/conversations');

const app = express();
const server = http.createServer(app);

const io = new Server(server, {
  cors: {
    origin: 'http://localhost:5001',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    credentials: true
  }
});

app.use(cors({
  origin: 'http://localhost:5001',
  credentials: true
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use((req, res, next) => {
  req.io = io;
  next();
});

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: '在线客服系统后端服务运行正常',
    timestamp: new Date().toISOString()
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/conversations', conversationRoutes);

app.use((err, req, res, next) => {
  console.error('未处理的错误:', err);
  res.status(500).json({
    message: '服务器内部错误',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

const initializeDefaultAgents = async () => {
  try {
    const defaultAgents = [
      { username: 'admin', password: '123456' },
      { username: 'agent1', password: '123456' }
    ];

    for (const agentData of defaultAgents) {
      const existingAgent = await Agent.findOne({ username: agentData.username });
      if (!existingAgent) {
        const agent = new Agent({
          username: agentData.username,
          password: agentData.password
        });
        await agent.save();
        console.log(`✓ 默认客服账号已创建: ${agentData.username}/123456`);
      } else {
        console.log(`○ 默认客服账号已存在: ${agentData.username}`);
      }
    }
  } catch (error) {
    console.error('初始化默认客服账号失败:', error);
  }
};

const startServer = async () => {
  try {
    const PORT = process.env.PORT || 3202;
    const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/customer_service';

    await mongoose.connect(MONGODB_URI);
    console.log('✓ MongoDB连接成功');

    await initializeDefaultAgents();

    socketHandler(io);

    server.listen(PORT, () => {
      console.log('');
      console.log('========================================');
      console.log('  在线客服系统后端服务已启动');
      console.log('========================================');
      console.log(`  HTTP服务端口: ${PORT}`);
      console.log(`  WebSocket服务: ${PORT}`);
      console.log(`  数据库地址: ${MONGODB_URI}`);
      console.log(`  前端地址: http://localhost:5001`);
      console.log(`  健康检查: http://localhost:${PORT}/api/health`);
      console.log('========================================');
      console.log('  默认客服账号:');
      console.log('    - admin / 123456');
      console.log('    - agent1 / 123456');
      console.log('========================================');
      console.log('');
    });
  } catch (error) {
    console.error('启动服务失败:', error);
    process.exit(1);
  }
};

const gracefulShutdown = async (signal) => {
  console.log(`\n收到 ${signal} 信号，正在关闭服务...`);

  try {
    await Agent.updateMany(
      { status: { $ne: 'offline' } },
      { $set: { status: 'offline', lastOnline: new Date() } }
    );
    console.log('✓ 所有客服状态已更新为离线');
  } catch (error) {
    console.error('更新客服状态失败:', error);
  }

  server.close(() => {
    console.log('✓ HTTP服务器已关闭');
    mongoose.connection.close(false, () => {
      console.log('✓ MongoDB连接已关闭');
      console.log('服务已正常关闭');
      process.exit(0);
    });
  });

  setTimeout(() => {
    console.error('强制关闭超时，强制退出');
    process.exit(1);
  }, 10000);
};

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error) => {
  console.error('未捕获的异常:', error);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('未处理的Promise拒绝:', reason);
});

startServer();

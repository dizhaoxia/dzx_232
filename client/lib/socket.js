import { io } from 'socket.io-client';

let visitorSocket = null;
let agentSocket = null;

export function createVisitorSocket(visitorId) {
  if (visitorSocket) {
    visitorSocket.disconnect();
  }

  visitorSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3202', {
    query: {
      visitorId,
      role: 'visitor',
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  return visitorSocket;
}

export function createAgentSocket(token) {
  if (agentSocket) {
    agentSocket.disconnect();
  }

  agentSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:3202', {
    auth: {
      token,
    },
    query: {
      role: 'agent',
    },
    transports: ['websocket', 'polling'],
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });

  return agentSocket;
}

export function getVisitorSocket() {
  return visitorSocket;
}

export function getAgentSocket() {
  return agentSocket;
}

export function disconnectVisitorSocket() {
  if (visitorSocket) {
    visitorSocket.disconnect();
    visitorSocket = null;
  }
}

export function disconnectAgentSocket() {
  if (agentSocket) {
    agentSocket.disconnect();
    agentSocket = null;
  }
}

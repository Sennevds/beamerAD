import { io } from 'socket.io-client';

// Connect to the backend server
// When running behind Traefik (or any reverse proxy), we want to connect to the same host/port
// The proxy will route /socket.io requests to the backend service.
const URL = '/';

export const socket = io(URL, {
    autoConnect: true,
    reconnection: true,
});

// Add debug logging at module level
socket.on('connect', () => {
    console.log('🟢 [Socket] Connected to backend');
    console.log(`   Socket ID: ${socket.id}`);
});

socket.on('disconnect', () => {
    console.log('🔴 [Socket] Disconnected from backend');
});

// Log all incoming events for debugging
socket.onAny((event: string, ...args: any[]) => {
    console.log(`📨 [Socket] Event "${event}" received`, args.length > 0 ? args[0] : '(no data)');
});

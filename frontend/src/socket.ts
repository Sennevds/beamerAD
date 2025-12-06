import { io } from 'socket.io-client';

// Connect to the backend server
// When running behind Traefik (or any reverse proxy), we want to connect to the same host/port
// The proxy will route /socket.io requests to the backend service.
const URL = '/';

export const socket = io(URL, {
    autoConnect: true,
    reconnection: true,
});

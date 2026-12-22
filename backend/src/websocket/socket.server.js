
import { WebSocket, WebSocketServer } from "ws";

import { authenticateSocket } from "./socket.auth.js";

import {
    handleSocketEvent,
    cleanupSocketRooms
} from "./socket.handler.js";

const AUTH_TIMEOUT = 5000;

// ==========================================
// PROCESS INCOMING MESSAGE
// ==========================================

const processIncomingMessage = async (
    socket,
    rawData,
    authTimer
) => {
    if (socket.readyState !== WebSocket.OPEN) return;

    const payload = JSON.parse(rawData.toString());

    if (
        !payload ||
        typeof payload !== "object" ||
        Array.isArray(payload)
    ) {
        socket.close(1008, "Invalid message format");
        return;
    }

    // ==========================================
    // AUTHENTICATION
    // ==========================================

    if (!socket.isAuthenticated) {
        if (payload.event !== "AUTH") {
            socket.close(1008, "Authentication required");
            return;
        }

        const token = payload.data?.accessToken;

        const authenticated = await authenticateSocket(
            socket,
            token
        );

        if (!authenticated) return;

        // Connection might have closed during authentication.
        if (
            socket.readyState !== WebSocket.OPEN ||
            socket.cleanupStarted
        ) {
            return;
        }

        clearTimeout(authTimer);

        socket.send(JSON.stringify({
            event: "AUTH_SUCCESS",
            data: {
                userId: socket.user.id
            }
        }));

        console.log(
            `WebSocket authenticated: ${socket.user.id}`
        );

        return;
    }

    // Prevent re-authentication.
    if (payload.event === "AUTH") {
        socket.close(1008, "Already authenticated");
        return;
    }

    // ==========================================
    // AUTHENTICATED EVENTS
    // ==========================================

    await handleSocketEvent(socket, payload);
};

// ==========================================
// INITIALIZE WEBSOCKET
// ==========================================

export const initializeWebSocket = (server) => {
    const wss = new WebSocketServer({
        server
    });

    wss.on("connection", (socket) => {
        console.log("New WebSocket connection");

        socket.isAuthenticated = false;
        socket.cleanupStarted = false;

        // Promise queue for this particular socket.
        socket.messageQueue = Promise.resolve();

        // ==========================================
        // AUTHENTICATION TIMEOUT
        // ==========================================

        const authTimer = setTimeout(() => {
            if (!socket.isAuthenticated) {
                socket.close(1008, "Authentication timeout");
            }
        }, AUTH_TIMEOUT);

        // ==========================================
        // INCOMING MESSAGES
        // ==========================================

        socket.on("message", (rawData) => {

            // Add each incoming message to this socket's queue.
            socket.messageQueue = socket.messageQueue
                .then(async () => {
                    await processIncomingMessage(
                        socket,
                        rawData,
                        authTimer
                    );
                })
                .catch((error) => {
                    console.error(
                        "WebSocket message error:",
                        error.message
                    );

                    if (socket.readyState === WebSocket.OPEN) {
                        socket.send(JSON.stringify({
                            event: "ERROR",
                            data: {
                                message: "Invalid WebSocket message"
                            }
                        }));
                    }
                });
        });

        // ==========================================
        // DISCONNECT CLEANUP
        // ==========================================

        socket.on("close", () => {
            clearTimeout(authTimer);

            console.log(
                `WebSocket disconnected: ${
                    socket.user?.id ?? "Unauthenticated"
                }`
            );

            // Wait for already queued messages to finish
            // before cleaning up room subscriptions.
            socket.messageQueue
                .then(() => cleanupSocketRooms(socket))
                .catch((error) => {
                    console.error(
                        "Socket cleanup error:",
                        error.message
                    );
                });
        });

        // ==========================================
        // SOCKET ERROR
        // ==========================================

        socket.on("error", (error) => {
            console.error(
                "WebSocket error:",
                error.message
            );
        });
    });

    return wss;
};

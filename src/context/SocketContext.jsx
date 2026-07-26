import React, { createContext, useContext, useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineCount, setOnlineCount] = useState(0);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!socketRef.current) {
      const s = io({
        transports: ["websocket", "polling"],
        autoConnect: true,
        withCredentials: true
      });
      socketRef.current = s;
      setSocket(s);
    }

    const s = socketRef.current;

    const handleConnect = () => setIsConnected(true);
    const handleDisconnect = () => setIsConnected(false);
    const handleOnlineCount = (count) => setOnlineCount(count);

    s.on("connect", handleConnect);
    s.on("disconnect", handleDisconnect);
    s.on("online-count", handleOnlineCount);

    if (s.connected) {
      setIsConnected(true);
    }

    return () => {
      s.off("connect", handleConnect);
      s.off("disconnect", handleDisconnect);
      s.off("online-count", handleOnlineCount);
    };
  }, []);

  return (
    <SocketContext.Provider value={{ socket, isConnected, onlineCount }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);


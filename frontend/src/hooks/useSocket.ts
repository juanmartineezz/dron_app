import { useEffect, useRef } from 'react';
import { getSocket, initializeSocket } from '../services/socket-client';

export const useSocket = () => {
  const socketRef = useRef(getSocket());

  useEffect(() => {
    if (!socketRef.current) {
      socketRef.current = initializeSocket();
    }

    return () => {
      // Don't disconnect on unmount - keep connection alive
    };
  }, []);

  return socketRef.current;
};

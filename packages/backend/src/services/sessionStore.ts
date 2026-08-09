import { randomUUID } from 'node:crypto';
import type { Session } from '../types/index.js';

const sessions = new Map<string, Session>();

export function createSession(): Session {
  const now = Date.now();
  const session: Session = {
    id: randomUUID(),
    conversationHistory: [],
    currentSource: '',
    lastPrg: null,
    createdAt: now,
    lastActivity: now,
  };
  sessions.set(session.id, session);
  return session;
}

export function getSession(id: string): Session | undefined {
  return sessions.get(id);
}

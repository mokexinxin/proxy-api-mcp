/**
 * 会话管理器
 */

import { type Session, SessionStatus } from '../tools/types.js';
import { SessionNotFoundError, SessionTimeoutError } from '../utils/errors.js';
import { logger } from '../utils/logger.js';

/**
 * 会话管理器类
 */
export class SessionManager {
  private sessions = new Map<string, Session>();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private sessionTimeout: number;

  constructor(sessionTimeout = 3600000) {
    // 默认1小时超时
    this.sessionTimeout = sessionTimeout;
  }

  /**
   * 启动会话清理定时器
   */
  startCleanup(interval = 60000): void {
    // 默认每分钟检查一次
    if (this.cleanupInterval) {
      return;
    }

    this.cleanupInterval = setInterval(() => {
      this.cleanupExpiredSessions();
    }, interval);

    logger.info('Session cleanup started', {
      interval,
      timeout: this.sessionTimeout,
    });
  }

  /**
   * 停止会话清理定时器
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logger.info('Session cleanup stopped');
    }
  }

  /**
   * 创建新会话
   */
  create(sessionId: string, context: Record<string, unknown> = {}): Session {
    const now = Date.now();
    const session: Session = {
      id: sessionId,
      status: SessionStatus.INITIALIZED,
      createdAt: now,
      lastActiveAt: now,
      context,
    };

    this.sessions.set(sessionId, session);
    
    logger.info(`Session created: ${sessionId}`, {
      context: Object.keys(context),
    });

    return session;
  }

  /**
   * 获取会话
   */
  get(sessionId: string): Session {
    const session = this.sessions.get(sessionId);
    if (!session) {
      throw new SessionNotFoundError(sessionId);
    }

    // 检查会话是否超时
    if (this.isExpired(session)) {
      this.close(sessionId);
      throw new SessionTimeoutError(sessionId);
    }

    return session;
  }

  /**
   * 更新会话活跃时间
   */
  touch(sessionId: string): void {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastActiveAt = Date.now();
      session.status = SessionStatus.ACTIVE;
    }
  }

  /**
   * 更新会话上下文
   */
  updateContext(sessionId: string, context: Record<string, unknown>): void {
    const session = this.get(sessionId);
    session.context = { ...session.context, ...context };
    this.touch(sessionId);
  }

  /**
   * 检查会话是否存在
   */
  has(sessionId: string): boolean {
    return this.sessions.has(sessionId);
  }

  /**
   * 检查会话是否过期
   */
  isExpired(session: Session): boolean {
    const now = Date.now();
    return now - session.lastActiveAt > this.sessionTimeout;
  }

  /**
   * 关闭会话
   */
  close(sessionId: string): boolean {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.status = SessionStatus.CLOSED;
      this.sessions.delete(sessionId);
      
      logger.info(`Session closed: ${sessionId}`, {
        duration: Date.now() - session.createdAt,
      });
      
      return true;
    }
    return false;
  }

  /**
   * 清理过期会话
   */
  private cleanupExpiredSessions(): void {
    const now = Date.now();
    let cleanedCount = 0;

    for (const [sessionId, session] of this.sessions.entries()) {
      if (this.isExpired(session)) {
        session.status = SessionStatus.TIMEOUT;
        this.sessions.delete(sessionId);
        cleanedCount++;
        
        logger.debug(`Session expired: ${sessionId}`, {
          inactive: now - session.lastActiveAt,
        });
      }
    }

    if (cleanedCount > 0) {
      logger.info(`Cleaned up ${cleanedCount} expired sessions`);
    }
  }

  /**
   * 获取所有活跃会话
   */
  getActiveSessions(): Session[] {
    return Array.from(this.sessions.values()).filter(
      session => session.status !== SessionStatus.CLOSED
    );
  }

  /**
   * 获取会话数量
   */
  count(): number {
    return this.sessions.size;
  }

  /**
   * 清空所有会话
   */
  clear(): void {
    const count = this.sessions.size;
    this.sessions.clear();
    logger.info(`All sessions cleared (${count} sessions)`);
  }

  /**
   * 销毁会话管理器
   */
  destroy(): void {
    this.stopCleanup();
    this.clear();
  }
}

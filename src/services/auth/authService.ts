// ============================================
// GENESIS BIOMECHANICS - AUTH SERVICE
// Authentication and user management
// ============================================

import type { User } from '../../types';
import { config } from '../../config';
import { eventBus } from '../events';

// Storage key
const AUTH_STORAGE_KEY = 'ngx_biomech_auth';

interface StoredAuth {
  user: User;
  token: string;
  expiresAt: number;
}

class AuthService {
  private currentUser: User | null = null;
  private token: string | null = null;

  constructor() {
    this.loadFromStorage();
  }

  /**
   * Load auth state from storage
   */
  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const auth: StoredAuth = JSON.parse(stored);

        // Check if token is expired
        if (auth.expiresAt > Date.now()) {
          this.currentUser = auth.user;
          this.token = auth.token;
        } else {
          this.clearStorage();
        }
      }
    } catch (error) {
      console.warn('[AuthService] Failed to load auth from storage');
      this.clearStorage();
    }
  }

  /**
   * Save auth state to storage
   */
  private saveToStorage(user: User, token: string, expiresIn: number): void {
    const auth: StoredAuth = {
      user,
      token,
      expiresAt: Date.now() + expiresIn * 1000,
    };

    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
    } catch (error) {
      console.error('[AuthService] Failed to save auth to storage');
    }
  }

  /**
   * Clear auth storage
   */
  private clearStorage(): void {
    localStorage.removeItem(AUTH_STORAGE_KEY);
  }

  /**
   * Get current user
   */
  getUser(): User | null {
    return this.currentUser;
  }

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return this.currentUser !== null && this.token !== null;
  }

  /**
   * Get auth token
   */
  getToken(): string | null {
    return this.token;
  }

  /**
   * Sign up with email
   */
  async signUp(email: string, name?: string): Promise<User> {
    try {
      const response = await fetch(`${config.api.auth}/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, name }),
      });

      if (!response.ok) {
        throw new Error('Sign up failed');
      }

      const { user, token, expiresIn } = await response.json();

      this.currentUser = user;
      this.token = token;
      this.saveToStorage(user, token, expiresIn);

      return user;
    } catch (error) {
      console.error('[AuthService] Sign up failed:', error);
      throw error;
    }
  }

  /**
   * Sign in with email (magic link / OTP flow)
   */
  async signIn(email: string): Promise<void> {
    try {
      const response = await fetch(`${config.api.auth}/signin`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (!response.ok) {
        throw new Error('Sign in failed');
      }

      // Magic link sent - user needs to check email
    } catch (error) {
      console.error('[AuthService] Sign in failed:', error);
      throw error;
    }
  }

  /**
   * Verify OTP / magic link token
   */
  async verifyToken(verificationToken: string): Promise<User> {
    try {
      const response = await fetch(`${config.api.auth}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: verificationToken }),
      });

      if (!response.ok) {
        throw new Error('Verification failed');
      }

      const { user, token, expiresIn } = await response.json();

      this.currentUser = user;
      this.token = token;
      this.saveToStorage(user, token, expiresIn);

      return user;
    } catch (error) {
      console.error('[AuthService] Verification failed:', error);
      throw error;
    }
  }

  /**
   * Sign out
   */
  async signOut(): Promise<void> {
    this.currentUser = null;
    this.token = null;
    this.clearStorage();
  }

  /**
   * Update user profile
   */
  async updateProfile(updates: Partial<User>): Promise<User> {
    if (!this.currentUser || !this.token) {
      throw new Error('Not authenticated');
    }

    try {
      const response = await fetch(`${config.api.auth}/profile`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${this.token}`,
        },
        body: JSON.stringify(updates),
      });

      if (!response.ok) {
        throw new Error('Profile update failed');
      }

      const user = await response.json();
      this.currentUser = user;

      // Update storage
      const stored = localStorage.getItem(AUTH_STORAGE_KEY);
      if (stored) {
        const auth: StoredAuth = JSON.parse(stored);
        auth.user = user;
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(auth));
      }

      return user;
    } catch (error) {
      console.error('[AuthService] Profile update failed:', error);
      throw error;
    }
  }

  /**
   * Link to GENESIS platform account
   */
  async linkGenesisAccount(genesisUserId: string): Promise<void> {
    await this.updateProfile({ genesisUserId });

    await eventBus.emit('user.upgrade.requested', {
      userId: this.currentUser?.id,
      genesisUserId,
      action: 'link',
    });
  }

  /**
   * Request upgrade to GENESIS
   */
  async requestUpgrade(targetPlan: string): Promise<void> {
    await eventBus.emit('user.upgrade.requested', {
      userId: this.currentUser?.id || 'anonymous',
      targetPlan,
      source: 'biomechanics-app',
    });
  }

  /**
   * Create anonymous session for guest users
   */
  createAnonymousSession(): string {
    const sessionId = crypto.randomUUID();
    localStorage.setItem('ngx_biomech_session', sessionId);
    return sessionId;
  }

  /**
   * Get anonymous session ID
   */
  getSessionId(): string | null {
    return localStorage.getItem('ngx_biomech_session');
  }
}

// Singleton instance
export const authService = new AuthService();

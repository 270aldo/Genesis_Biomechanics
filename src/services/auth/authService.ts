// ============================================
// GENESIS BIOMECHANICS - AUTH SERVICE
// Authentication with Supabase
// ============================================

import type { User as SupabaseUser, Session } from '@supabase/supabase-js';
import { supabase, isSupabaseConfigured } from '../../lib/supabase';
import type { User } from '../../types';
import { eventBus } from '../events';

// Storage keys for fallback mode
const ANON_SESSION_KEY = 'ngx_biomech_session';
const MOCK_USER_KEY = 'ngx_biomech_mock_user';

class AuthService {
  private currentUser: User | null = null;
  private session: Session | null = null;
  private initialized: boolean = false;
  private listeners: Set<(user: User | null) => void> = new Set();

  /**
   * Initialize auth service and restore session
   */
  async initialize(): Promise<void> {
    if (this.initialized) return;

    console.log('[AuthService] Initializing...');

    if (isSupabaseConfigured()) {
      // Get existing session from Supabase
      const { data: { session } } = await supabase.auth.getSession();

      if (session) {
        this.session = session;
        this.currentUser = this.mapSupabaseUser(session.user);
      }

      // Listen for auth changes
      supabase.auth.onAuthStateChange((event, session) => {
        console.log('[AuthService] Auth state changed:', event);

        this.session = session;
        this.currentUser = session ? this.mapSupabaseUser(session.user) : null;

        // Notify listeners
        this.notifyListeners();
      });
    } else {
      // Fallback: Check for mock user in localStorage
      this.loadMockUser();
    }

    this.initialized = true;
    console.log('[AuthService] Initialized', this.currentUser ? 'with user' : 'no user');
  }

  /**
   * Map Supabase user to app User type
   */
  private mapSupabaseUser(supabaseUser: SupabaseUser): User {
    return {
      id: supabaseUser.id,
      email: supabaseUser.email || '',
      name: supabaseUser.user_metadata?.name || supabaseUser.email?.split('@')[0],
      createdAt: new Date(supabaseUser.created_at),
      genesisUserId: supabaseUser.user_metadata?.genesis_user_id,
    };
  }

  /**
   * Load mock user from localStorage (fallback mode)
   */
  private loadMockUser(): void {
    try {
      const stored = localStorage.getItem(MOCK_USER_KEY);
      if (stored) {
        this.currentUser = JSON.parse(stored);
      }
    } catch {
      // Ignore errors
    }
  }

  /**
   * Save mock user to localStorage (fallback mode)
   */
  private saveMockUser(user: User): void {
    try {
      localStorage.setItem(MOCK_USER_KEY, JSON.stringify(user));
    } catch {
      // Ignore errors
    }
  }

  /**
   * Subscribe to auth state changes
   */
  onAuthStateChange(callback: (user: User | null) => void): () => void {
    this.listeners.add(callback);
    return () => this.listeners.delete(callback);
  }

  /**
   * Notify all listeners of auth state change
   */
  private notifyListeners(): void {
    this.listeners.forEach((callback) => {
      try {
        callback(this.currentUser);
      } catch (error) {
        console.error('[AuthService] Listener error:', error);
      }
    });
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
    return this.currentUser !== null;
  }

  /**
   * Get session token
   */
  getToken(): string | null {
    return this.session?.access_token || null;
  }

  /**
   * Sign up with email and password
   */
  async signUp(email: string, password: string, name?: string): Promise<User> {
    if (!isSupabaseConfigured()) {
      return this.mockSignUp(email, name);
    }

    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { name: name || email.split('@')[0] },
      },
    });

    if (error) {
      console.error('[AuthService] Sign up error:', error);
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error('Sign up failed - no user returned');
    }

    this.currentUser = this.mapSupabaseUser(data.user);
    return this.currentUser;
  }

  /**
   * Sign in with email and password
   */
  async signIn(email: string, password: string): Promise<User> {
    if (!isSupabaseConfigured()) {
      return this.mockSignIn(email);
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      console.error('[AuthService] Sign in error:', error);
      throw new Error(error.message);
    }

    if (!data.user) {
      throw new Error('Sign in failed - no user returned');
    }

    this.session = data.session;
    this.currentUser = this.mapSupabaseUser(data.user);
    return this.currentUser;
  }

  /**
   * Sign in with magic link (passwordless)
   */
  async signInWithMagicLink(email: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      // For mock mode, just create a user directly
      await this.mockSignIn(email);
      return;
    }

    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      console.error('[AuthService] Magic link error:', error);
      throw new Error(error.message);
    }

    // Email sent - user needs to check their inbox
  }

  /**
   * Sign in with OAuth provider
   */
  async signInWithProvider(provider: 'google' | 'github'): Promise<void> {
    if (!isSupabaseConfigured()) {
      throw new Error('OAuth requires Supabase configuration');
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider,
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });

    if (error) {
      console.error('[AuthService] OAuth error:', error);
      throw new Error(error.message);
    }
  }

  /**
   * Sign out
   */
  async signOut(): Promise<void> {
    if (isSupabaseConfigured()) {
      await supabase.auth.signOut();
    }

    this.currentUser = null;
    this.session = null;
    localStorage.removeItem(MOCK_USER_KEY);
    localStorage.removeItem(ANON_SESSION_KEY);

    this.notifyListeners();
  }

  /**
   * Update user profile
   */
  async updateProfile(updates: Partial<User>): Promise<User> {
    if (!this.currentUser) {
      throw new Error('Not authenticated');
    }

    if (isSupabaseConfigured()) {
      // Update in Supabase
      const { error } = await supabase.auth.updateUser({
        data: {
          name: updates.name,
          genesis_user_id: updates.genesisUserId,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      // Also update the users table
      await supabase
        .from('users')
        .update({
          name: updates.name,
          genesis_user_id: updates.genesisUserId,
        })
        .eq('id', this.currentUser.id);
    }

    // Update local state
    this.currentUser = { ...this.currentUser, ...updates };

    if (!isSupabaseConfigured()) {
      this.saveMockUser(this.currentUser);
    }

    return this.currentUser;
  }

  /**
   * Reset password
   */
  async resetPassword(email: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      console.log('[AuthService] Password reset requested for:', email);
      return;
    }

    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth/reset-password`,
    });

    if (error) {
      throw new Error(error.message);
    }
  }

  /**
   * Update password
   */
  async updatePassword(newPassword: string): Promise<void> {
    if (!isSupabaseConfigured()) {
      return;
    }

    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new Error(error.message);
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
    let sessionId = localStorage.getItem(ANON_SESSION_KEY);

    if (!sessionId) {
      sessionId = crypto.randomUUID();
      localStorage.setItem(ANON_SESSION_KEY, sessionId);
    }

    return sessionId;
  }

  /**
   * Get anonymous session ID
   */
  getSessionId(): string | null {
    return localStorage.getItem(ANON_SESSION_KEY);
  }

  // ============================================
  // MOCK METHODS (for development without Supabase)
  // ============================================

  private async mockSignUp(email: string, name?: string): Promise<User> {
    const user: User = {
      id: crypto.randomUUID(),
      email,
      name: name || email.split('@')[0],
      createdAt: new Date(),
    };

    this.currentUser = user;
    this.saveMockUser(user);
    this.notifyListeners();

    return user;
  }

  private async mockSignIn(email: string): Promise<User> {
    // Check if we have an existing mock user with this email
    const stored = localStorage.getItem(MOCK_USER_KEY);
    if (stored) {
      const existingUser = JSON.parse(stored) as User;
      if (existingUser.email === email) {
        this.currentUser = existingUser;
        this.notifyListeners();
        return existingUser;
      }
    }

    // Create new mock user
    return this.mockSignUp(email);
  }
}

// Singleton instance
export const authService = new AuthService();

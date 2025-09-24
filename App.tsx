import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './utils/supabase/info';
import { LoginPage } from './components/LoginPage';
import { SnippetManager } from './components/SnippetManager';
import { ThemeProvider } from './components/ThemeContext';
import { Toaster } from './components/ui/sonner';
import { Alert, AlertDescription } from './components/ui/alert';
import { Button } from './components/ui/button';
import { AlertCircle, RefreshCw } from 'lucide-react';

const supabase = createClient(
  `https://${projectId}.supabase.co`,
  publicAnonKey
);

export default function App() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const initializeAuth = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Starting auth initialization...');
      
      // Check if we're coming back from OAuth callback
      const urlHash = window.location.hash;
      const urlParams = new URLSearchParams(window.location.search);
      const isOAuthCallback = urlHash.includes('access_token') || urlParams.get('code');
      
      if (isOAuthCallback) {
        console.log('OAuth callback detected, waiting for Supabase to process...');
        // Give Supabase more time to process OAuth callback
        await new Promise(resolve => setTimeout(resolve, 2000));
      }
      
      // First check for demo session in localStorage (skip if OAuth callback)
      if (!isOAuthCallback) {
        const demoSession = localStorage.getItem('demo_session');
        if (demoSession) {
          try {
            const parsedSession = JSON.parse(demoSession);
            // Check if demo session hasn't expired (24 hours)
            if (parsedSession.expires_at > Date.now()) {
              console.log('Using valid demo session');
              setSession(parsedSession);
              setLoading(false);
              return;
            } else {
              console.log('Demo session expired, removing...');
              localStorage.removeItem('demo_session');
            }
          } catch (e) {
            console.error('Invalid demo session data:', e);
            localStorage.removeItem('demo_session');
          }
        }
      }
      
      // Get Supabase session (simplified without timeout)
      console.log('Checking Supabase session...');
      const { data: { session }, error: sessionError } = await supabase.auth.getSession();

      if (sessionError) {
        console.error('Session error:', sessionError);
        // Don't throw error for session check failures, just continue without session
        console.log('Continuing without session due to error');
        setSession(null);
      } else {
        console.log('Session retrieved:', session ? 'Found active session' : 'No active session');
        setSession(session);
        
        // Clean up URL if we have a session and came from OAuth
        if (session && isOAuthCallback) {
          console.log('Cleaning up OAuth callback URL...');
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      }
      
    } catch (err) {
      console.error('Auth initialization error:', err);
      // Don't set error state for initialization failures, just continue
      console.log('Continuing with no session due to initialization error');
      setSession(null);
    } finally {
      setLoading(false);
      console.log('Auth initialization complete');
    }
  };

  useEffect(() => {
    let mounted = true;
    
    // Initialize auth only if component is still mounted
    const init = async () => {
      if (mounted) {
        await initializeAuth();
      }
    };
    
    init();

    // Listen for auth changes
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (!mounted) return;
      
      console.log('Auth state change:', event, session ? 'Session found' : 'No session');
      
      // Clear demo session if real auth occurs
      if (session && event === 'SIGNED_IN') {
        console.log('Real session detected, clearing demo session');
        localStorage.removeItem('demo_session');
      }
      
      // Handle different auth events
      if (event === 'SIGNED_IN') {
        console.log('User signed in successfully');
        setSession(session);
        setError(null);
        setLoading(false);
      } else if (event === 'SIGNED_OUT') {
        console.log('User signed out');
        setSession(null);
        setError(null);
      } else if (event === 'TOKEN_REFRESHED') {
        console.log('Token refreshed');
        setSession(session);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  const handleRetry = () => {
    setError(null);
    setLoading(true);
    initializeAuth();
  };

  const handleSkipToDemo = () => {
    setError(null);
    setLoading(false);
    setSession(null); // This will show LoginPage which has demo mode
  };

  if (loading) {
    return (
      <ThemeProvider>
        <div className="min-h-screen flex items-center justify-center bg-background">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-foreground">Initializing SnipSave...</p>
            <p className="text-muted-foreground mt-2">This should only take a moment</p>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  if (error) {
    return (
      <ThemeProvider>
        <div className="min-h-screen flex items-center justify-center p-4 bg-background">
          <div className="max-w-md w-full">
            <Alert variant="destructive" className="mb-4">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                {error}
              </AlertDescription>
            </Alert>
            <div className="space-y-2">
              <Button onClick={handleRetry} className="w-full">
                <RefreshCw className="h-4 w-4 mr-2" />
                Try Again
              </Button>
              <Button onClick={handleSkipToDemo} variant="outline" className="w-full">
                Skip to Demo Mode
              </Button>
            </div>
            <p className="text-muted-foreground text-center mt-4">
              Having trouble? Try demo mode to explore SnipSave without authentication.
            </p>
          </div>
        </div>
      </ThemeProvider>
    );
  }

  return (
    <ThemeProvider>
      <div className="min-h-screen bg-background">
        {!session ? (
          <LoginPage supabase={supabase} />
        ) : (
          <SnippetManager session={session} supabase={supabase} />
        )}
        <Toaster />
      </div>
    </ThemeProvider>
  );
}
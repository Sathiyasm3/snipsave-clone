import React, { useState, useEffect } from 'react';
import { Github, Code2, AlertCircle, User, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Separator } from './ui/separator';
import { toast } from 'sonner@2.0.3';

interface LoginPageProps {
  supabase: any;
}

export function LoginPage({ supabase }: LoginPageProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [isDemoMode, setIsDemoMode] = useState(false);
  const [error, setError] = useState(null);
  const [debugInfo, setDebugInfo] = useState(null);

  // Test OAuth configuration on mount
  useEffect(() => {
    const testOAuthConfig = async () => {
      try {
        // Add timeout to prevent hanging
        const timeoutPromise = new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Connection timeout')), 5000)
        );
        
        const sessionPromise = supabase.auth.getSession();
        
        const { data, error } = await Promise.race([sessionPromise, timeoutPromise]);
        
        if (error) {
          console.log('Supabase auth error:', error);
          setDebugInfo('Supabase authentication service error - Demo mode available');
          setIsDemoMode(true); // Enable demo mode if Supabase has issues
        } else {
          setDebugInfo('Supabase connected - Click "Continue with GitHub" to test OAuth setup');
        }
      } catch (err) {
        console.log('OAuth config test error:', err);
        setDebugInfo('Connection timeout - Demo mode available');
        setIsDemoMode(true); // Enable demo mode on timeout
      }
    };

    testOAuthConfig();
  }, [supabase]);

  // Check URL for OAuth callback and handle OAuth flow
  useEffect(() => {
    const handleOAuthCallback = async () => {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const urlParams = new URLSearchParams(window.location.search);
      const error = hashParams.get('error') || urlParams.get('error');
      const errorDescription = hashParams.get('error_description') || urlParams.get('error_description');
      
      if (error) {
        console.error('OAuth callback error:', error, errorDescription);
        setError(`OAuth failed: ${errorDescription || error}`);
        // Clean up URL
        window.history.replaceState({}, document.title, window.location.pathname);
        return;
      }

      // Check if we have OAuth tokens in the URL
      const accessToken = hashParams.get('access_token');
      const code = urlParams.get('code');
      
      if (accessToken || code) {
        console.log('OAuth callback detected, processing...');
        setIsLoading(true);
        
        try {
          // Let Supabase handle the session creation
          await new Promise(resolve => setTimeout(resolve, 2000));
          const { data: { session } } = await supabase.auth.getSession();
          
          if (session) {
            console.log('OAuth session created successfully');
            // The auth state change will handle the redirect
          } else {
            setError('Failed to create session after OAuth callback');
          }
        } catch (err) {
          console.error('OAuth callback processing error:', err);
          setError('Failed to process OAuth callback');
        } finally {
          setIsLoading(false);
        }
      }
    };

    handleOAuthCallback();
  }, [supabase]);

  const handleGithubLogin = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      console.log('Initiating GitHub OAuth...');
      
      // Test Supabase configuration first
      setDebugInfo(`Testing OAuth with redirect to: ${window.location.origin}`);
      
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider: 'github',
        options: {
          scopes: 'repo user:email',
          redirectTo: window.location.origin,
        }
      });

      if (error) {
        console.error('GitHub OAuth error:', error);
        
        // Handle specific error cases - check both message and error response
        const errorMessage = error.message || error.msg || JSON.stringify(error);
        const isProviderNotEnabled = 
          errorMessage.includes('provider is not enabled') || 
          errorMessage.includes('Provider not found') ||
          errorMessage.includes('not enabled for this project') ||
          errorMessage.includes('Unsupported provider') ||
          error.error_code === 'validation_failed';
        
        if (isProviderNotEnabled) {
          setError('GitHub OAuth is not configured in Supabase. Demo mode is now available below.');
          setIsDemoMode(true);
          setDebugInfo('GitHub provider not enabled - Demo mode activated automatically');
          
          // Show a helpful toast
          setTimeout(() => {
            toast.info('GitHub OAuth not configured. Try demo mode to explore SnipSave!');
          }, 1000);
        } else {
          setError(`Authentication failed: ${errorMessage}`);
        }
        setIsLoading(false);
        return;
      }

      console.log('OAuth initiation successful, redirecting to GitHub...');
      toast.success('Redirecting to GitHub...');
      
      // Don't set loading to false here - let the redirect happen
      // The loading state will be cleared when the page reloads after OAuth
      
    } catch (error) {
      console.error('Login error:', error);
      setError(error.message || 'Failed to initiate GitHub login');
      setIsDemoMode(true);
      setIsLoading(false);
    }
  };

  const handleDemoLogin = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      // Create a demo user session
      const demoUser = {
        id: 'demo-user-' + Date.now(),
        email: 'demo@snipsave.dev',
        user_metadata: {
          user_name: 'demo-user',
          full_name: 'Demo User'
        },
        access_token: 'demo-token'
      };

      // Simulate authentication by creating a mock session
      // Note: This is for demo purposes only
      const mockSession = {
        user: demoUser,
        access_token: demoUser.access_token,
        expires_at: Date.now() + 3600000 // 1 hour
      };

      // Store demo session in localStorage for demo mode
      localStorage.setItem('demo_session', JSON.stringify(mockSession));
      
      toast.success('Logged in with demo account');
      
      // Trigger auth state change manually for demo mode
      window.location.reload();
      
    } catch (error) {
      console.error('Demo login error:', error);
      setError('Failed to start demo mode');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex justify-center mb-4">
            <Code2 className="h-12 w-12 text-primary" />
          </div>
          <CardTitle className="text-2xl">Welcome to SnipSave</CardTitle>
          <CardDescription>
            Save and manage your code snippets directly to your GitHub repositories
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant={isDemoMode ? "default" : "destructive"}>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {debugInfo && (
            <div className="text-sm bg-muted p-3 rounded border">
              <p><strong>Debug:</strong> {debugInfo}</p>
            </div>
          )}
          
          <div className="space-y-2">
            <Button 
              onClick={handleGithubLogin}
              disabled={isLoading}
              className="w-full flex items-center gap-2"
              size="lg"
            >
              <Github className="h-5 w-5" />
              {isLoading ? 'Connecting...' : 'Continue with GitHub'}
            </Button>
            
            {error && !isDemoMode && (
              <Button 
                onClick={() => {
                  setError(null);
                  setDebugInfo(null);
                  handleGithubLogin();
                }}
                disabled={isLoading}
                variant="outline"
                className="w-full flex items-center gap-2"
                size="sm"
              >
                <RefreshCw className="h-4 w-4" />
                Try Again
              </Button>
            )}
          </div>

          {/* Always show quick demo option as fallback */}
          {!isDemoMode && (
            <>
              <div className="relative my-4">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Or start quickly
                  </span>
                </div>
              </div>
              <Button 
                onClick={handleDemoLogin}
                disabled={isLoading}
                variant="outline"
                className="w-full flex items-center gap-2"
                size="sm"
              >
                <User className="h-4 w-4" />
                Quick Start with Demo
              </Button>
            </>
          )}

          {isDemoMode && (
            <>
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    Try demo mode instead
                  </span>
                </div>
              </div>

              <Button 
                onClick={handleDemoLogin}
                disabled={isLoading}
                className="w-full flex items-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                size="lg"
              >
                <User className="h-5 w-5" />
                {isLoading ? 'Starting Demo...' : 'Explore SnipSave Demo'}
              </Button>

              <div className="text-sm bg-muted p-4 rounded-lg border">
                <p className="mb-2"><strong>✨ Demo Mode Available!</strong></p>
                <p>Experience all of SnipSave's features with sample data. Perfect for exploring the interface and functionality before setting up GitHub OAuth.</p>
                <div className="mt-2 text-muted-foreground">
                  <p>• Create and edit snippets</p>
                  <p>• Organize with folders and tags</p>
                  <p>• Search and filter functionality</p>
                  <p>• Local storage (data persists)</p>
                </div>
              </div>
            </>
          )}
          
          <div className="text-sm text-muted-foreground text-center">
            <p>By signing in, you agree to let SnipSave:</p>
            <ul className="mt-2 space-y-1 text-left">
              <li>• Access your GitHub repositories</li>
              <li>• Create and modify files in your repos</li>
              <li>• Read your public profile information</li>
            </ul>
          </div>
          
          {error?.includes('not configured') && !isDemoMode && (
            <div className="text-sm bg-muted p-3 rounded border">
              <p className="mb-2"><strong>Setup Required:</strong></p>
              <p>GitHub OAuth needs to be configured in Supabase. Please follow the setup instructions at:</p>
              <a 
                href="https://supabase.com/docs/guides/auth/social-login/auth-github" 
                target="_blank" 
                rel="noopener noreferrer"
                className="text-primary hover:underline break-all"
              >
                https://supabase.com/docs/guides/auth/social-login/auth-github
              </a>
              <div className="mt-2 text-muted-foreground">
                <p>Current redirect URL: {window.location.origin}</p>
                <p>Make sure this URL is added to your GitHub OAuth app's authorized redirect URLs.</p>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
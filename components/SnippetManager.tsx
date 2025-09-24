import React, { useState, useEffect } from 'react';
import { Plus, Github, LogOut, Save, Folder, Code2, Trash2, User, Moon, Sun } from 'lucide-react';
import { useTheme } from './ThemeContext';
import { AdvancedColorPicker } from './AdvancedColorPicker';
import { Button } from './ui/button';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Badge } from './ui/badge';
import { Separator } from './ui/separator';
import { toast } from 'sonner@2.0.3';
import { projectId, publicAnonKey } from '../utils/supabase/info';

interface SnippetManagerProps {
  session: any;
  supabase: any;
}

interface Snippet {
  id: string;
  title: string;
  description: string;
  code: string;
  language: string;
  repository: string;
  filePath: string;
  createdAt: string;
}

interface GitHubRepo {
  id: number;
  name: string;
  full_name: string;
  private: boolean;
}

export function SnippetManager({ session, supabase }: SnippetManagerProps) {
  const { theme, toggleTheme } = useTheme();
  const [snippets, setSnippets] = useState<Snippet[]>([]);
  const [repositories, setRepositories] = useState<GitHubRepo[]>([]);
  const [isNewSnippetOpen, setIsNewSnippetOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  // Check if we're in demo mode synchronously on component mount
  const [isDemoMode] = useState(() => {
    const demoSession = localStorage.getItem('demo_session');
    return !!demoSession;
  });
  const [newSnippet, setNewSnippet] = useState({
    title: '',
    description: '',
    code: '',
    language: 'javascript',
    repository: '',
    filePath: ''
  });

  const languages = [
    'javascript', 'typescript', 'python', 'java', 'csharp', 'cpp', 'c',
    'php', 'ruby', 'go', 'rust', 'swift', 'kotlin', 'html', 'css', 'sql', 'bash'
  ];

  const getFileExtension = (language: string) => {
    const extensions: { [key: string]: string } = {
      javascript: 'js',
      typescript: 'ts',
      python: 'py',
      java: 'java',
      csharp: 'cs',
      cpp: 'cpp',
      c: 'c',
      php: 'php',
      ruby: 'rb',
      go: 'go',
      rust: 'rs',
      swift: 'swift',
      kotlin: 'kt',
      html: 'html',
      css: 'css',
      sql: 'sql',
      bash: 'sh'
    };
    return extensions[language] || 'txt';
  };

  useEffect(() => {
    // Load data immediately since isDemoMode is now set synchronously
    loadSnippets();
    loadRepositories();
  }, []);

  const createTimeoutPromise = (timeoutMs: number, operation: string) => {
    return new Promise((_, reject) => 
      setTimeout(() => reject(new Error(`${operation} timed out after ${timeoutMs}ms`)), timeoutMs)
    );
  };

  const loadSnippets = async () => {
    try {
      // Handle demo mode
      if (isDemoMode) {
        const demoSnippets = localStorage.getItem('demo_snippets');
        if (demoSnippets) {
          setSnippets(JSON.parse(demoSnippets));
        } else {
          // Initialize with sample snippets for demo
          const sampleSnippets = [
            {
              id: 'demo-1',
              title: 'React useEffect Hook',
              description: 'Basic useEffect example for side effects',
              code: `useEffect(() => {\n  // Side effect logic here\n  console.log('Component mounted');\n  \n  return () => {\n    // Cleanup logic\n    console.log('Component unmounted');\n  };\n}, []);`,
              language: 'javascript',
              repository: 'demo-user/my-snippets',
              filePath: 'react/useEffect-example.js',
              createdAt: new Date(Date.now() - 86400000).toISOString(),
              githubUrl: null,
              createdOnGitHub: false
            },
            {
              id: 'demo-2',
              title: 'Python List Comprehension',
              description: 'Efficient way to create lists in Python',
              code: `# Basic list comprehension\nsquares = [x**2 for x in range(10)]\n\n# With condition\neven_squares = [x**2 for x in range(10) if x % 2 == 0]\n\n# Nested comprehension\nmatrix = [[i*j for j in range(3)] for i in range(3)]`,
              language: 'python',
              repository: 'demo-user/code-examples',
              filePath: 'python/list-comprehension.py',
              createdAt: new Date(Date.now() - 172800000).toISOString(),
              githubUrl: null,
              createdOnGitHub: false
            }
          ];
          localStorage.setItem('demo_snippets', JSON.stringify(sampleSnippets));
          setSnippets(sampleSnippets);
        }
        return;
      }

      const fetchPromise = fetch(`https://${projectId}.supabase.co/functions/v1/make-server-37291553/snippets`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      const response = await Promise.race([
        fetchPromise,
        createTimeoutPromise(10000, 'Load snippets')
      ]);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to load snippets: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      setSnippets(data.snippets || []);
    } catch (error) {
      console.error('Error loading snippets:', error);
      toast.error(`Failed to load snippets: ${error.message}`);
    }
  };

  const loadRepositories = async () => {
    try {
      // Handle demo mode
      if (isDemoMode) {
        setRepositories([
          { id: 1, name: 'my-snippets', full_name: 'demo-user/my-snippets', private: false },
          { id: 2, name: 'code-examples', full_name: 'demo-user/code-examples', private: true },
          { id: 3, name: 'utils', full_name: 'demo-user/utils', private: false }
        ]);
        return;
      }

      const fetchPromise = fetch(`https://${projectId}.supabase.co/functions/v1/make-server-37291553/repositories`, {
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      const response = await Promise.race([
        fetchPromise,
        createTimeoutPromise(10000, 'Load repositories')
      ]);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Failed to load repositories: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const data = await response.json();
      setRepositories(data.repositories || []);
    } catch (error) {
      console.error('Error loading repositories:', error);
      toast.error(`Failed to load repositories: ${error.message}`);
      
      // Set mock repositories for testing if GitHub token is not available
      if (error.message?.includes('GitHub token')) {
        setRepositories([
          { id: 1, name: 'snippets-repo', full_name: 'username/snippets-repo', private: false }
        ]);
        toast.info('Using demo repository. Configure GitHub token for full functionality.');
      }
    }
  };

  const handleSaveSnippet = async () => {
    if (!newSnippet.title || !newSnippet.code || !newSnippet.repository) {
      toast.error('Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const filePath = newSnippet.filePath || `snippets/${newSnippet.title.toLowerCase().replace(/\s+/g, '-')}.${getFileExtension(newSnippet.language)}`;
      
      // Handle demo mode
      if (isDemoMode) {
        const snippetId = Date.now().toString();
        const snippet = {
          id: snippetId,
          title: newSnippet.title,
          description: newSnippet.description || '',
          code: newSnippet.code,
          language: newSnippet.language,
          repository: newSnippet.repository,
          filePath,
          createdAt: new Date().toISOString(),
          githubUrl: null,
          createdOnGitHub: false
        };

        // Save to localStorage for demo
        const existingSnippets = JSON.parse(localStorage.getItem('demo_snippets') || '[]');
        existingSnippets.push(snippet);
        localStorage.setItem('demo_snippets', JSON.stringify(existingSnippets));

        toast.success('Snippet saved in demo mode!');
        setIsNewSnippetOpen(false);
        setNewSnippet({
          title: '',
          description: '',
          code: '',
          language: 'javascript',
          repository: '',
          filePath: ''
        });
        loadSnippets();
        return;
      }
      
      const fetchPromise = fetch(`https://${projectId}.supabase.co/functions/v1/make-server-37291553/snippets`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          ...newSnippet,
          filePath
        })
      });

      const response = await Promise.race([
        fetchPromise,
        createTimeoutPromise(15000, 'Save snippet')
      ]);

      if (!response.ok) {
        const errorText = await response.text();
        let errorData;
        try {
          errorData = JSON.parse(errorText);
        } catch {
          errorData = { error: errorText };
        }
        throw new Error(errorData.error || `Failed to save snippet: ${response.status} ${response.statusText}`);
      }

      toast.success('Snippet saved successfully to GitHub!');
      setIsNewSnippetOpen(false);
      setNewSnippet({
        title: '',
        description: '',
        code: '',
        language: 'javascript',
        repository: '',
        filePath: ''
      });
      loadSnippets();
    } catch (error) {
      console.error('Error saving snippet:', error);
      toast.error(`Failed to save snippet: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSnippet = async (snippetId: string) => {
    try {
      // Handle demo mode
      if (isDemoMode) {
        const existingSnippets = JSON.parse(localStorage.getItem('demo_snippets') || '[]');
        const updatedSnippets = existingSnippets.filter((s: any) => s.id !== snippetId);
        localStorage.setItem('demo_snippets', JSON.stringify(updatedSnippets));
        toast.success('Snippet deleted from demo');
        loadSnippets();
        return;
      }

      const response = await fetch(`https://${projectId}.supabase.co/functions/v1/make-server-37291553/snippets/${snippetId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete snippet: ${response.statusText}`);
      }

      toast.success('Snippet deleted successfully');
      loadSnippets();
    } catch (error) {
      console.error('Error deleting snippet:', error);
      toast.error('Failed to delete snippet');
    }
  };

  const handleLogout = async () => {
    try {
      // Handle demo mode logout
      if (isDemoMode) {
        localStorage.removeItem('demo_session');
        localStorage.removeItem('demo_snippets');
        window.location.reload();
        return;
      }

      const { error } = await supabase.auth.signOut();
      if (error) {
        console.error('Logout error:', error);
        toast.error('Failed to log out');
      }
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to log out');
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-card border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Code2 className="h-8 w-8 text-primary" />
            <h1 className="text-xl text-foreground">SnipSave</h1>
          </div>
          
          <div className="flex items-center gap-4">
            {isDemoMode && (
              <Badge variant="secondary" className="bg-amber-100 text-amber-800 dark:bg-amber-900 dark:text-amber-100">
                Demo Mode
              </Badge>
            )}
            <div className="flex items-center gap-2 text-muted-foreground">
              {isDemoMode ? <User className="h-4 w-4" /> : <Github className="h-4 w-4" />}
              {session.user?.user_metadata?.user_name || session.user?.email}
            </div>
            <AdvancedColorPicker />
            <Button onClick={toggleTheme} variant="outline" size="sm">
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </Button>
            <Button onClick={handleLogout} variant="outline" size="sm">
              <LogOut className="h-4 w-4 mr-2" />
              Logout
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-foreground mb-2">Your Code Snippets</h2>
            <p className="text-muted-foreground">Manage and organize your code snippets stored in GitHub</p>
          </div>
          
          <Dialog open={isNewSnippetOpen} onOpenChange={setIsNewSnippetOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Snippet
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle>Create New Snippet</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="title">Title *</Label>
                    <Input
                      id="title"
                      value={newSnippet.title}
                      onChange={(e) => setNewSnippet({...newSnippet, title: e.target.value})}
                      placeholder="My awesome function"
                    />
                  </div>
                  <div>
                    <Label htmlFor="language">Language *</Label>
                    <Select value={newSnippet.language} onValueChange={(value) => setNewSnippet({...newSnippet, language: value})}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {languages.map(lang => (
                          <SelectItem key={lang} value={lang}>
                            {lang.charAt(0).toUpperCase() + lang.slice(1)}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Input
                    id="description"
                    value={newSnippet.description}
                    onChange={(e) => setNewSnippet({...newSnippet, description: e.target.value})}
                    placeholder="Brief description of what this snippet does"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="repository">Repository *</Label>
                    <Select value={newSnippet.repository} onValueChange={(value) => setNewSnippet({...newSnippet, repository: value})}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select repository" />
                      </SelectTrigger>
                      <SelectContent>
                        {repositories.map(repo => (
                          <SelectItem key={repo.id} value={repo.full_name}>
                            <div className="flex items-center gap-2">
                              <Folder className="h-4 w-4" />
                              {repo.name}
                              {repo.private && <Badge variant="secondary" className="text-xs">Private</Badge>}
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label htmlFor="filePath">File Path (optional)</Label>
                    <Input
                      id="filePath"
                      value={newSnippet.filePath}
                      onChange={(e) => setNewSnippet({...newSnippet, filePath: e.target.value})}
                      placeholder={`snippets/example.${getFileExtension(newSnippet.language)}`}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="code">Code *</Label>
                  <Textarea
                    id="code"
                    value={newSnippet.code}
                    onChange={(e) => setNewSnippet({...newSnippet, code: e.target.value})}
                    placeholder="Enter your code here..."
                    className="min-h-[200px] font-mono"
                  />
                </div>

                <div className="flex gap-2 pt-4">
                  <Button onClick={handleSaveSnippet} disabled={loading}>
                    <Save className="h-4 w-4 mr-2" />
                    {loading ? 'Saving...' : 'Save to GitHub'}
                  </Button>
                  <Button variant="outline" onClick={() => setIsNewSnippetOpen(false)}>
                    Cancel
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        {/* Snippets Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {snippets.map((snippet) => (
            <Card key={snippet.id}>
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div>
                    <CardTitle className="text-lg">{snippet.title}</CardTitle>
                    {snippet.description && (
                      <p className="text-sm text-muted-foreground mt-1">{snippet.description}</p>
                    )}
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => handleDeleteSnippet(snippet.id)}
                    className="text-destructive hover:text-destructive/80"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Badge variant="secondary">{snippet.language}</Badge>
                    <Separator orientation="vertical" className="h-4" />
                    <Github className="h-4 w-4" />
                    <span className="truncate">{snippet.repository}</span>
                  </div>
                  
                  <div className="bg-muted rounded p-3 text-sm font-mono overflow-x-auto">
                    <pre className="whitespace-pre-wrap break-words text-foreground">
                      {snippet.code.length > 150 
                        ? `${snippet.code.substring(0, 150)}...`
                        : snippet.code
                      }
                    </pre>
                  </div>
                  
                  <div className="text-muted-foreground">
                    <p>Path: {snippet.filePath}</p>
                    <p>Created: {new Date(snippet.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        {snippets.length === 0 && (
          <div className="text-center py-12">
            <Code2 className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-foreground mb-2">No snippets yet</h3>
            <p className="text-muted-foreground mb-6">Create your first code snippet to get started</p>
            <Button onClick={() => setIsNewSnippetOpen(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Your First Snippet
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
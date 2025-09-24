import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import { createClient } from "npm:@supabase/supabase-js";
import * as kv from "./kv_store.tsx";

const app = new Hono();

// Enable logger
app.use('*', logger(console.log));

// Enable CORS for all routes and methods
app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

// Initialize Supabase client
const supabase = createClient(
  Deno.env.get('SUPABASE_URL') || '',
  Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || '',
);

// Helper function to authenticate user
async function authenticateUser(request: Request) {
  const accessToken = request.headers.get('Authorization')?.split(' ')[1];
  if (!accessToken) {
    throw new Error('No access token provided');
  }

  const { data: { user }, error } = await supabase.auth.getUser(accessToken);
  if (error || !user?.id) {
    throw new Error('Invalid or expired access token');
  }

  return { user, accessToken };
}

// Helper function to get GitHub token
async function getGitHubToken(userId: string) {
  // First try to get token from environment (for development/testing)
  const envToken = Deno.env.get('GITHUB_TOKEN');
  if (envToken) {
    console.log('Using environment GitHub token');
    return envToken;
  }

  // Try to get token from user's provider token (GitHub OAuth)
  try {
    const { data, error } = await supabase.auth.admin.getUserById(userId);
    if (error) {
      console.error('Error fetching user data:', error);
      throw error;
    }

    console.log('User identities:', data.user?.identities?.map(i => ({ provider: i.provider, created_at: i.created_at })));

    const githubIdentity = data.user?.identities?.find(
      identity => identity.provider === 'github'
    );

    if (!githubIdentity) {
      throw new Error('No GitHub identity found. Please ensure you logged in with GitHub.');
    }

    const githubToken = githubIdentity.access_token;

    if (!githubToken) {
      throw new Error('No GitHub access token found. Please re-authenticate with GitHub and ensure repository access is granted.');
    }

    return githubToken;
  } catch (error) {
    console.error('Error getting GitHub token:', error);
    throw new Error(`Unable to access GitHub token: ${error.message}`);
  }
}

// Health check endpoint
app.get("/make-server-37291553/health", (c) => {
  return c.json({ status: "ok" });
});

// Get user's GitHub repositories
app.get("/make-server-37291553/repositories", async (c) => {
  try {
    const { user } = await authenticateUser(c.req.raw);
    
    try {
      const githubToken = await getGitHubToken(user.id);

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch('https://api.github.com/user/repos?sort=updated&per_page=100', {
        headers: {
          'Authorization': `token ${githubToken}`,
          'Accept': 'application/vnd.github.v3+json',
          'User-Agent': 'SnipSave-App'
        },
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.text();
        console.error('GitHub API error:', response.status, errorData);
        
        if (response.status === 401) {
          throw new Error('GitHub token is invalid or expired. Please re-authenticate with GitHub.');
        } else if (response.status === 403) {
          throw new Error('GitHub API rate limit exceeded or insufficient permissions.');
        }
        
        throw new Error(`GitHub API error: ${response.status} ${response.statusText}`);
      }

      const repositories = await response.json();
      
      return c.json({
        repositories: repositories.map((repo: any) => ({
          id: repo.id,
          name: repo.name,
          full_name: repo.full_name,
          private: repo.private
        }))
      });
    } catch (error) {
      // If GitHub token is not available, return demo repositories
      if (error.message?.includes('GitHub token')) {
        console.log('GitHub token not available, returning demo repositories');
        return c.json({
          repositories: [
            { id: 1, name: 'snippets-demo', full_name: 'demo/snippets-demo', private: false }
          ]
        });
      }
      throw error;
    }
  } catch (error) {
    console.error('Error fetching repositories:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Get user's snippets
app.get("/make-server-37291553/snippets", async (c) => {
  try {
    const { user } = await authenticateUser(c.req.raw);
    const userSnippets = await kv.getByPrefix(`snippet:${user.id}:`);
    
    const snippets = userSnippets.map((item: any) => ({
      id: item.key.split(':')[2],
      ...item.value
    }));

    return c.json({ snippets });
  } catch (error) {
    console.error('Error fetching snippets:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Create a new snippet
app.post("/make-server-37291553/snippets", async (c) => {
  try {
    const { user } = await authenticateUser(c.req.raw);
    
    const body = await c.req.json();
    const { title, description, code, language, repository, filePath } = body;

    if (!title || !code || !repository || !filePath) {
      return c.json({ error: 'Missing required fields: title, code, repository, and filePath are required' }, 400);
    }

    let githubUrl = null;
    let createdOnGitHub = false;

    try {
      const githubToken = await getGitHubToken(user.id);

      // Create file in GitHub repository
      const fileContent = `# ${title}\n\n${description ? `${description}\n\n` : ''}${code}`;
      const encodedContent = btoa(unescape(encodeURIComponent(fileContent)));

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000); // 15 second timeout

      const createFileResponse = await fetch(`https://api.github.com/repos/${repository}/contents/${filePath}`, {
        method: 'PUT',
        headers: {
          'Authorization': `token ${githubToken}`,
          'Accept': 'application/vnd.github.v3+json',
          'Content-Type': 'application/json',
          'User-Agent': 'SnipSave-App'
        },
        body: JSON.stringify({
          message: `Add snippet: ${title}`,
          content: encodedContent,
          committer: {
            name: user.user_metadata?.full_name || user.email || 'SnipSave User',
            email: user.email || 'user@snipsave.dev'
          }
        }),
        signal: controller.signal
      });

      clearTimeout(timeoutId);

      if (!createFileResponse.ok) {
        const errorData = await createFileResponse.json().catch(() => ({ message: 'Unknown error' }));
        console.error('GitHub file creation error:', createFileResponse.status, errorData);
        
        if (createFileResponse.status === 422 && errorData.message?.includes('already exists')) {
          throw new Error(`File already exists at ${filePath}. Please choose a different path.`);
        } else if (createFileResponse.status === 404) {
          throw new Error(`Repository ${repository} not found or you don't have access to it.`);
        } else if (createFileResponse.status === 401) {
          throw new Error('GitHub token is invalid or expired. Please re-authenticate.');
        }
        
        throw new Error(`Failed to create file on GitHub: ${errorData.message || createFileResponse.statusText}`);
      }

      const githubResponse = await createFileResponse.json();
      githubUrl = githubResponse.content?.html_url;
      createdOnGitHub = true;

    } catch (error) {
      console.error('GitHub creation failed, saving locally only:', error);
      // Continue to save locally even if GitHub fails
    }

    // Store snippet metadata in our database
    const snippetId = crypto.randomUUID();
    const snippet = {
      title,
      description: description || '',
      code,
      language,
      repository,
      filePath,
      createdAt: new Date().toISOString(),
      githubUrl,
      createdOnGitHub
    };

    await kv.set(`snippet:${user.id}:${snippetId}`, snippet);

    const message = createdOnGitHub 
      ? 'Snippet saved successfully to GitHub!' 
      : 'Snippet saved locally (GitHub sync failed)';

    return c.json({ 
      success: true, 
      snippet: { id: snippetId, ...snippet },
      message 
    });
  } catch (error) {
    console.error('Error creating snippet:', error);
    return c.json({ error: error.message }, 500);
  }
});

// Delete a snippet
app.delete("/make-server-37291553/snippets/:id", async (c) => {
  try {
    const { user } = await authenticateUser(c.req.raw);
    const snippetId = c.req.param('id');
    
    const snippetKey = `snippet:${user.id}:${snippetId}`;
    const snippetData = await kv.get(snippetKey);
    
    if (!snippetData) {
      return c.json({ error: 'Snippet not found' }, 404);
    }

    // Delete from our database
    await kv.del(snippetKey);

    return c.json({ success: true });
  } catch (error) {
    console.error('Error deleting snippet:', error);
    return c.json({ error: error.message }, 500);
  }
});

Deno.serve(app.fetch);
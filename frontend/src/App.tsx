import { useEffect, useState } from 'react';
import { generateClient } from 'aws-amplify/api';

const client = generateClient();

const GET_USERS = /* GraphQL */ `
  query GetUsers {
    getUsers {
      id
      name
      email
      createdAt
    }
  }
`;

const GET_SERVER_STATS = /* GraphQL */ `
  query GetServerStats {
    getServerStats {
      userCount
      servedBy
      serverTime
    }
  }
`;

const CREATE_USER = /* GraphQL */ `
  mutation CreateUser($input: CreateUserInput!) {
    createUser(input: $input) {
      id
      name
      email
      createdAt
    }
  }
`;

const DELETE_USER = /* GraphQL */ `
  mutation DeleteUser($id: ID!) {
    deleteUser(id: $id) {
      id
      name
      email
    }
  }
`;

const ON_USER_CREATED = /* GraphQL */ `
  subscription OnUserCreated {
    onUserCreated {
      id
      name
      email
      createdAt
    }
  }
`;

type User = {
  id: string;
  name: string;
  email: string;
  createdAt?: string;
};

type ServerStats = {
  userCount: number;
  servedBy: string;
  serverTime: string;
};

function App() {
  const [users, setUsers] = useState<User[]>([]);
  const [stats, setStats] = useState<ServerStats | null>(null);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [statsLoading, setStatsLoading] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  async function loadUsers() {
    try {
      const result = await client.graphql({ query: GET_USERS });
      if ('data' in result && result.data) {
        setUsers((result.data as { getUsers: User[] }).getUsers);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load users');
    }
  }

  async function loadServerStats() {
    setStatsLoading(true);
    setError('');
    try {
      const result = await client.graphql({ query: GET_SERVER_STATS });
      if ('data' in result && result.data) {
        setStats((result.data as { getServerStats: ServerStats }).getServerStats);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not reach private ECS server');
    } finally {
      setStatsLoading(false);
    }
  }

  async function createUser(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError('');
    setMessage('');

    try {
      const result = await client.graphql({
        query: CREATE_USER,
        variables: { input: { name, email } },
      });

      if ('data' in result && result.data) {
        const user = (result.data as { createUser: User }).createUser;
        setUsers((current) => [
          user,
          ...current.filter((item) => item.id !== user.id),
        ]);
        setName('');
        setEmail('');
        setMessage('User created successfully.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create user');
    } finally {
      setLoading(false);
    }
  }

  async function deleteUser(id: string) {
    setError('');
    setMessage('');

    try {
      await client.graphql({
        query: DELETE_USER,
        variables: { id },
      });
      setUsers((current) => current.filter((user) => user.id !== id));
      setMessage('User deleted successfully.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete user');
    }
  }

  useEffect(() => {
    void loadUsers();

    const observable = client.graphql({
      query: ON_USER_CREATED,
    }) as unknown as {
      subscribe: (observer: {
        next: (value: { data?: unknown }) => void;
        error: (error: Error) => void;
      }) => { unsubscribe: () => void };
    };

    const subscription = observable.subscribe({
      next: ({ data }) => {
        const user = (data as { onUserCreated?: User } | undefined)?.onUserCreated;
        if (user) {
          setUsers((current) => [
            user,
            ...current.filter((item) => item.id !== user.id),
          ]);
        }
      },
      error: (err) => setError(err.message),
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <main className="container">
      <header className="header">
        <div>
          <p className="eyebrow">AWS SERVERLESS ASSESSMENT</p>
          <h1>GraphQL User Manager</h1>
          <p className="subtitle">
            AppSync · Lambda · ECS Fargate · Private RDS PostgreSQL
          </p>
        </div>
        <span className="status"><span /> API configured</span>
      </header>

      <section className="stats-grid">
        <article className="stat-card">
          <span className="stat-label">Total users</span>
          <strong>{users.length}</strong>
          <span className="stat-note">From PostgreSQL</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">ECS server</span>
          <strong className="server-value">{stats ? 'Connected' : '—'}</strong>
          <span className="stat-note">Private internal ALB</span>
        </article>
        <article className="stat-card">
          <span className="stat-label">Backend</span>
          <strong className="server-value">AWS</strong>
          <span className="stat-note">AppSync GraphQL API</span>
        </article>
      </section>

      <section className="content-grid">
        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">CREATE</p>
              <h2>Add a user</h2>
            </div>
          </div>

          <form onSubmit={createUser}>
            <label htmlFor="name">Full name</label>
            <input
              id="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Enter full name"
              minLength={2}
              maxLength={100}
              required
            />

            <label htmlFor="email">Email address</label>
            <input
              id="email"
              type="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
              required
            />

            <button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create user'}
            </button>
          </form>
        </article>

        <article className="panel">
          <div className="panel-heading">
            <div>
              <p className="eyebrow">PRIVATE ECS SERVICE</p>
              <h2>Server statistics</h2>
            </div>
            <button className="secondary-button" onClick={loadServerStats} disabled={statsLoading}>
              {statsLoading ? 'Checking...' : 'Check server'}
            </button>
          </div>

          {stats ? (
            <div className="server-details">
              <p><span>Users in database</span><strong>{stats.userCount}</strong></p>
              <p><span>Served by</span><strong className="hostname">{stats.servedBy}</strong></p>
              <p><span>Server time</span><strong>{stats.serverTime}</strong></p>
            </div>
          ) : (
            <p className="empty-state">Click “Check server” to call the private ECS GraphQL service through Lambda and the internal ALB.</p>
          )}
        </article>
      </section>

      {message && <p className="notice success">{message}</p>}
      {error && <p className="notice error">{error}</p>}

      <section className="panel users-panel">
        <div className="panel-heading">
          <div>
            <p className="eyebrow">DATABASE RECORDS</p>
            <h2>Users</h2>
          </div>
          <button className="secondary-button" onClick={loadUsers}>Refresh</button>
        </div>

        {users.length === 0 ? (
          <p className="empty-state">No users found. Create your first user above.</p>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Created</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr key={user.id}>
                    <td>{user.name}</td>
                    <td>{user.email}</td>
                    <td>{user.createdAt ? new Date(user.createdAt).toLocaleDateString() : '—'}</td>
                    <td>
                      <button className="delete-button" onClick={() => deleteUser(user.id)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <footer>Built with AWS AppSync, AWS Lambda, ECS Fargate and Amazon RDS</footer>
    </main>
  );
}

export default App;

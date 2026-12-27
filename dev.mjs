// `npm run dev`: starts the API server and the website together. Ctrl+C stops both.
import { spawn } from 'node:child_process';

const port = process.env.PORT || '4000';
// Set here, so neither side needs a port or VITE_API_URL line in its .env
const env = { ...process.env, PORT: port, VITE_API_URL: `http://127.0.0.1:${port}` };
for (const dir of ['server', 'website']) {
  // the server runs without --watch: it kept restarting here. Run the command again after server changes.
  spawn(`npm run ${dir === 'server' ? 'start' : 'dev'}`, { cwd: new URL(dir, import.meta.url), env, stdio: 'inherit', shell: true });
}

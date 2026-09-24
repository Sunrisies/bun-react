const { spawn } = require('child_process');
process.env.BRAINSTORM_DIR = 'D:/project/user/bun-react/.superpowers/brainstorm/dark-file-tools';
process.env.BRAINSTORM_HOST = '127.0.0.1';
process.env.BRAINSTORM_URL_HOST = 'localhost';
spawn(process.execPath, ['C:/Users/hover/.agents/skills/brainstorming/scripts/server.cjs'], { env: process.env, stdio: 'inherit' });

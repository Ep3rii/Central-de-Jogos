// Ativa os hooks versionados em .githooks (executado por `npm install` via "prepare").
import { execSync } from 'node:child_process';

try {
  execSync('git rev-parse --is-inside-work-tree', { stdio: 'ignore' });
  execSync('git config core.hooksPath .githooks', { stdio: 'ignore' });
  console.log('Hooks do git ativados (.githooks).');
} catch {
  // Fora de um repositório git (ex.: pacote baixado): nada a fazer.
}

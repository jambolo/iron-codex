import './styles/theme.css';
import { greet } from './index.js';

// Browser entry point
const app = document.querySelector<HTMLDivElement>('#app');
if (app) {
  app.textContent = greet('Sanctuary');
}

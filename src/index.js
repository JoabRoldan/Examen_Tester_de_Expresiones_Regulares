import '../public/css/main.css';
import { mountApp } from './app';

document.addEventListener('DOMContentLoaded', () => {
  const app = document.getElementById('app');
  if (app) mountApp(app);
});

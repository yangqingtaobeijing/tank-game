import { Game } from './game';
import { CANVAS_WIDTH, CANVAS_HEIGHT } from './constants';

const canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const container = document.getElementById('game-container')!;
canvas.setAttribute('tabindex', '0');
canvas.style.outline = 'none';
canvas.focus();
const game = new Game(canvas);
game.start();

// Re-focus canvas on click so keyboard input always works
canvas.addEventListener('click', () => canvas.focus());

function resize() {
  const scaleX = window.innerWidth / CANVAS_WIDTH;
  const scaleY = window.innerHeight / CANVAS_HEIGHT;
  const scale = Math.floor(Math.min(scaleX, scaleY) * 100) / 100;
  container.style.transform = `scale(${scale})`;
}
window.addEventListener('resize', resize);
resize();

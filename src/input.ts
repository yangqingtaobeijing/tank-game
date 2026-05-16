export class Input {
  private keys = new Set<string>();
  private justPressed = new Set<string>();

  constructor() {
    window.addEventListener('keydown', (e) => {
      if (!this.keys.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.keys.add(e.code);
      e.preventDefault();
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
      e.preventDefault();
    });
  }

  isDown(code: string): boolean {
    return this.keys.has(code);
  }

  isJustPressed(code: string): boolean {
    return this.justPressed.has(code);
  }

  clearJustPressed() {
    this.justPressed.clear();
  }

  // Player 1 controls
  get p1Up(): boolean { return this.isDown('KeyW'); }
  get p1Down(): boolean { return this.isDown('KeyS'); }
  get p1Left(): boolean { return this.isDown('KeyA'); }
  get p1Right(): boolean { return this.isDown('KeyD'); }
  get p1Fire(): boolean { return this.isJustPressed('Space'); }

  // Player 2 controls
  get p2Up(): boolean { return this.isDown('ArrowUp'); }
  get p2Down(): boolean { return this.isDown('ArrowDown'); }
  get p2Left(): boolean { return this.isDown('ArrowLeft'); }
  get p2Right(): boolean { return this.isDown('ArrowRight'); }
  get p2Fire(): boolean { return this.isJustPressed('NumpadEnter') || this.isJustPressed('Enter'); }

  // System
  get pause(): boolean { return this.isJustPressed('KeyP'); }
  get enter(): boolean { return this.isJustPressed('Enter') || this.isJustPressed('Space'); }
}

import Phaser from 'phaser';
import {gameEventBus} from '../engine/eventBus';

/**
 * Lightweight entry scene that initializes pipeline state and immediately
 * transitions into PreloadScene for texture & spritesheet generation.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super({key: 'BootScene'});
  }

  create(): void {
    gameEventBus.emit('boot:progress', {progress: 0.1, stageLabel: 'Inicializando motor 2D'});
    this.scene.start('PreloadScene');
  }
}

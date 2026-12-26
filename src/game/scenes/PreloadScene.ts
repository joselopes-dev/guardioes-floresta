import Phaser from 'phaser';
import {gameEventBus} from '../engine/eventBus';
import {registerAnimalTextures} from '../rendering/animalTextures';
import {registerCampTextures} from '../rendering/campTextures';
import {registerCharacterTextures} from '../rendering/characterTextures';
import {registerFloraTextures} from '../rendering/floraTextures';
import {bakeAmazonTerrainCanvas} from '../rendering/terrainBaker';

/**
 * Generates high-detail Amazon terrain, flora, veterinary camp structures,
 * the 8-directional protagonist spritesheets, and the 12-species fauna spritesheets
 * cleanly across frames so the loading bar updates smoothly on desktop and mobile.
 */
export class PreloadScene extends Phaser.Scene {
  constructor() {
    super({key: 'PreloadScene'});
  }

  create(): void {
    const steps: Array<{progress: number; label: string; run: () => void}> = [
      {
        progress: 0.28,
        label: 'Modelando relevo e margens do Rio Verdejante',
        run: () => {
          if (!this.textures.exists('terrain_amazon_base')) {
            const canvas = bakeAmazonTerrainCanvas();
            this.textures.addCanvas('terrain_amazon_base', canvas);
          }
        },
      },
      {
        progress: 0.48,
        label: 'Pintando flora amazônica e sombras naturais',
        run: () => registerFloraTextures(this),
      },
      {
        progress: 0.66,
        label: 'Montando acampamento veterinário e pontes',
        run: () => registerCampTextures(this),
      },
      {
        progress: 0.82,
        label: 'Preparando Eloise, Eloá e Noah em oito direções',
        run: () => registerCharacterTextures(this),
      },
      {
        progress: 0.96,
        label: 'Dando vida às 12 espécies da fauna amazônica',
        run: () => registerAnimalTextures(this),
      },
    ];

    let idx = 0;
    const executeNext = () => {
      if (idx >= steps.length) {
        gameEventBus.emit('boot:progress', {progress: 1, stageLabel: 'Pronto para explorar'});
        this.scene.start('MainWorldScene');
        return;
      }
      const step = steps[idx++];
      gameEventBus.emit('boot:progress', {progress: step.progress, stageLabel: step.label});
      this.time.delayedCall(20, () => {
        step.run();
        executeNext();
      });
    };

    executeNext();
  }
}

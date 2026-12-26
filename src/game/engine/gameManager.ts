import Phaser from 'phaser';
import {soundEngine} from '../audio/soundEngine';
import {MainWorldScene} from '../scenes/MainWorldScene';
import {inputManager} from '../systems/input/inputManager';
import {saveDatabase} from '../systems/storage/saveDatabase';
import {gameEventBus} from './eventBus';
import {createPhaserConfig} from './phaserConfig';
import {
  GameScreenState,
  type GameSettings,
  type SaveSlotData,
  type VeterinarianId,
} from './types';

/**
 * Lifecycle bridge managing the single Phaser.Game instance and exposing
 * clean imperative commands to the React UI shell.
 */
class GameManager {
  private game: Phaser.Game | null = null;
  private mountedContainer: HTMLElement | null = null;

  mount(container: HTMLElement): void {
    if (this.game && this.mountedContainer === container) return;
    if (this.game) this.destroy();

    this.mountedContainer = container;
    this.game = new Phaser.Game(createPhaserConfig(container));
  }

  private getWorldScene(): MainWorldScene | null {
    if (!this.game) return null;
    return this.game.scene.getScene('MainWorldScene') as MainWorldScene | null;
  }

  async startNewGame(veterinarianId?: VeterinarianId): Promise<SaveSlotData> {
    soundEngine.unlock();
    soundEngine.playUiClick();
    const fresh = saveDatabase.createDefaultSave(veterinarianId);
    await saveDatabase.saveGame(fresh);
    const scene = this.getWorldScene();
    if (scene) {
      scene.loadSaveData(fresh);
      scene.setPaused(false);
    }
    gameEventBus.emit('character:selected', {id: fresh.veterinarianId, name: fresh.playerName});
    gameEventBus.emit('screen:changed', GameScreenState.PLAYING);
    gameEventBus.emit('save:completed', fresh);
    return fresh;
  }

  async continueGame(): Promise<boolean> {
    soundEngine.unlock();
    soundEngine.playUiClick();
    const saved = await saveDatabase.loadGame();
    if (!saved) return false;
    const scene = this.getWorldScene();
    if (scene) {
      scene.loadSaveData(saved);
      scene.setPaused(false);
    }
    gameEventBus.emit('screen:changed', GameScreenState.PLAYING);
    return true;
  }

  pause(): void {
    soundEngine.playUiClick();
    this.getWorldScene()?.setPaused(true);
    gameEventBus.emit('screen:changed', GameScreenState.PAUSED);
  }

  resume(): void {
    soundEngine.unlock();
    soundEngine.playUiClick();
    this.getWorldScene()?.setPaused(false);
    gameEventBus.emit('screen:changed', GameScreenState.PLAYING);
  }

  returnToMenu(): void {
    soundEngine.playUiClick();
    this.getWorldScene()?.setPaused(true);
    gameEventBus.emit('screen:changed', GameScreenState.MAIN_MENU);
  }

  async saveCurrentGame(): Promise<SaveSlotData | null> {
    const scene = this.getWorldScene();
    if (!scene) return null;
    try {
      const snapshot = scene.getSaveSnapshot();
      const saved = await saveDatabase.saveGame(snapshot);
      gameEventBus.emit('save:completed', saved);
      return saved;
    } catch (err) {
      gameEventBus.emit('save:error', {
        message: err instanceof Error ? err.message : 'Erro ao salvar progresso.',
      });
      return null;
    }
  }

  async applySettings(settings: GameSettings): Promise<void> {
    await saveDatabase.saveSettings(settings);
    this.getWorldScene()?.applySettings(settings);
    gameEventBus.emit('settings:updated', settings);
  }

  async deleteSave(): Promise<void> {
    await saveDatabase.deleteSave();
  }

  triggerInteract(): void {
    soundEngine.unlock();
    this.getWorldScene()?.triggerManualInteract();
  }

  triggerPrimaryAction(): void {
    soundEngine.unlock();
    this.getWorldScene()?.triggerManualPrimaryAction();
  }

  destroy(): void {
    inputManager.detach();
    if (this.game) {
      this.game.destroy(true);
      this.game = null;
    }
    this.mountedContainer = null;
  }
}

export const gameManager = new GameManager();

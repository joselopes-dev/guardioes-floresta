import Phaser from 'phaser';
import {DEPTH_LAYERS} from '../engine/constants';
import type {InteractionPrompt} from '../engine/types';

export interface InteractableConfig {
  id: string;
  x: number;
  y: number;
  label: string;
  actionHint: string;
  category: InteractionPrompt['category'];
  feedbackTitle: string;
  feedbackMessage: string;
  radius?: number;
}

/**
 * Interactive world anchor (tents, storage, field desk, river signs, canoe).
 * Displays a crisp diegetic diamond marker in the world when the player approaches.
 */
export class InteractableAnchor {
  public readonly config: InteractableConfig;
  private marker: Phaser.GameObjects.Container;
  private diamond: Phaser.GameObjects.Rectangle;
  private isHighlighted = false;

  constructor(scene: Phaser.Scene, config: InteractableConfig) {
    this.config = config;

    this.diamond = scene.add
      .rectangle(0, 0, 12, 12, 0xf2d179, 0.95)
      .setStrokeStyle(2, 0x0d2116, 1)
      .setAngle(45);

    const halo = scene.add.circle(0, 0, 15, 0xf2d179, 0.16);
    this.marker = scene.add
      .container(config.x, config.y - 46, [halo, this.diamond])
      .setDepth(DEPTH_LAYERS.INTERACTION_WORLD_HINT)
      .setAlpha(0)
      .setScale(0.8);
  }

  getDistance(px: number, py: number): number {
    return Math.hypot(px - this.config.x, py - this.config.y);
  }

  setHighlighted(active: boolean, timeSec: number): void {
    if (active !== this.isHighlighted) {
      this.isHighlighted = active;
    }
    const targetAlpha = active ? 1 : 0;
    this.marker.alpha += (targetAlpha - this.marker.alpha) * 0.22;
    const bob = Math.sin(timeSec * 4.2) * 4;
    this.marker.y = this.config.y - 46 + bob;
    const s = active ? 1.0 + Math.sin(timeSec * 5) * 0.08 : 0.78;
    this.marker.setScale(s);
  }

  toPrompt(distance: number): InteractionPrompt {
    return {
      id: this.config.id,
      label: this.config.label,
      actionHint: this.config.actionHint,
      category: this.config.category,
      distance,
    };
  }
}

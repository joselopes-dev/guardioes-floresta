import Phaser from 'phaser';
import {WORLD_CONFIG} from '../../engine/constants';

/**
 * Smooth RPG camera controller with world bounds clamping, responsive zoom
 * adaptation for desktop/mobile landscape, and subtle movement lookahead.
 */
export class CameraController {
  private camera: Phaser.Cameras.Scene2D.Camera;
  private lookX = 0;
  private lookY = 0;

  constructor(camera: Phaser.Cameras.Scene2D.Camera) {
    this.camera = camera;
    this.camera.setBounds(0, 0, WORLD_CONFIG.WIDTH, WORLD_CONFIG.HEIGHT);
    this.camera.setRoundPixels(false);
  }

  snapTo(target: Phaser.GameObjects.Components.Transform): void {
    this.camera.startFollow(target, false, 0.12, 0.12);
    this.camera.centerOn(target.x, target.y);
    this.updateResponsiveZoom(this.camera.scene.scale.width, this.camera.scene.scale.height);
  }

  update(dt: number, velocityX: number, velocityY: number, reducedMotion: boolean): void {
    if (reducedMotion) {
      this.camera.setFollowOffset(0, 0);
      return;
    }
    const maxLook = 42;
    const speed = Math.hypot(velocityX, velocityY);
    const targetX = speed > 10 ? (velocityX / 320) * -maxLook : 0;
    const targetY = speed > 10 ? (velocityY / 320) * -maxLook : 0;

    const blend = Math.min(1, dt * 3.8);
    this.lookX += (targetX - this.lookX) * blend;
    this.lookY += (targetY - this.lookY) * blend;
    this.camera.setFollowOffset(this.lookX, this.lookY);
  }

  updateResponsiveZoom(width: number, height: number): void {
    const shortest = Math.min(width, height);
    let zoom = 1.05;
    if (shortest < 460) {
      // Mobile landscape: comfortable field of view with readable character
      zoom = 0.86;
    } else if (shortest < 640) {
      zoom = 0.94;
    } else if (width >= 1600) {
      zoom = 1.12;
    }
    this.camera.setZoom(zoom);
  }

  pulseInspect(duration = 140, intensity = 0.0022): void {
    this.camera.shake(duration, intensity, false);
  }
}

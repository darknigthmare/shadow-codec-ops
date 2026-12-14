import type Phaser from 'phaser';
import type { SideOpsEnemyDecision } from './sideOpsEnemyTactics';

type Indicator = SideOpsEnemyDecision['indicator'];
type Subject = { sprite: Phaser.Physics.Arcade.Sprite; disabled: boolean };
const textures = { '!': 'signalAlert', '?': 'signalDoubt' } as const;

export function preloadAttentionMarkers(scene: Phaser.Scene): void {
  scene.load.image(textures['!'], '/cqc/assets/signals/alert.svg');
  scene.load.image(textures['?'], '/cqc/assets/signals/question.svg');
}

/** World-space feedback. Only the active glyph allocates a display object. */
export class AttentionMarker {
  private glyph?: Phaser.GameObjects.Image;
  private text?: Phaser.GameObjects.Text;
  private current: Indicator = '';
  private since = 0;

  constructor(private readonly scene: Phaser.Scene) {}

  hide(): void {
    if (!this.current) return;
    this.current = '';
    this.glyph?.setVisible(false);
    this.text?.setVisible(false);
  }

  show(sign: Indicator, sprite: Phaser.Physics.Arcade.Sprite, reducedMotion: boolean): void {
    if (!sign || !sprite.active || !sprite.visible) return this.hide();
    const now = this.scene.time.now;
    if (sign !== this.current) {
      this.hide();
      this.current = sign;
      this.since = now;
    }
    const top = sprite.y - sprite.displayOriginY * Math.abs(sprite.scaleY);
    const view = this.scene.cameras.main.worldView;
    const head = Math.min(top, sprite.body?.top ?? top) - 5;
    const crowded = head < view.top + 42 && sprite.y >= view.top;
    const direction = sprite.x < view.centerX ? 1 : -1;
    const x = crowded ? sprite.x + direction * (sprite.displayWidth / 2 + 14) : sprite.x;
    const y = crowded ? view.top + 42 : head;
    const key = sign === '...' ? null : textures[sign];
    if (key && this.scene.textures.exists(key)) {
      this.text?.setVisible(false);
      this.glyph ??= this.scene.add.image(0, 0, key).setOrigin(0.5, 1).setDepth(26);
      if (this.glyph.texture.key !== key) this.glyph.setTexture(key);
      const t = reducedMotion ? 1 : Math.min(1, Math.max(0, (now - this.since) / 160));
      const height = Math.round(33 + 6 * Math.sin(t * Math.PI) - 5 * (1 - t));
      this.glyph.setPosition(x, y).setDisplaySize(height * 2 / 3, height).setVisible(true);
    } else {
      // Preserve the third state and keep the cue readable with an offline texture cache.
      this.glyph?.setVisible(false);
      this.text ??= this.scene.add.text(0, 0, '', {
        fontFamily: 'monospace', fontStyle: 'bold', fontSize: '23px', stroke: '#081013', strokeThickness: 4
      }).setOrigin(0.5, 1).setDepth(26);
      if (this.text.text !== sign) this.text.setText(sign).setColor(sign === '!' ? '#ff625a' : '#ebeef0');
      this.text.setPosition(x, y).setVisible(true);
    }
  }
}

class AlertPulse {
  private readonly marker: AttentionMarker;
  private subject?: Subject;
  private until = 0;
  private reducedMotion = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.marker = new AttentionMarker(scene);
    scene.events.once('shutdown', () => {
      scene.events.off('postupdate', this.update);
      activeAlerts.delete(scene);
    });
  }

  start(subject: Subject, reducedMotion: boolean): void {
    if (!this.subject) this.scene.events.on('postupdate', this.update);
    if (this.subject !== subject) this.marker.hide();
    this.subject = subject;
    this.reducedMotion = reducedMotion;
    this.until = this.scene.time.now + 750;
  }

  private update = (): void => {
    const unit = this.subject;
    if (this.scene.time.now >= this.until || !unit || unit.disabled || !unit.sprite.active) {
      this.marker.hide();
      this.subject = undefined;
      this.scene.events.off('postupdate', this.update);
      return;
    }
    this.marker.show('!', unit.sprite, this.reducedMotion);
  };
}

const activeAlerts = new WeakMap<Phaser.Scene, AlertPulse>();

/** Flash a single marker on an existing alert event. Reuse it across room changes. */
export function flashAlert(scene: Phaser.Scene, subject: Subject, reducedMotion: boolean): void {
  let pulse = activeAlerts.get(scene);
  if (!pulse) {
    pulse = new AlertPulse(scene);
    activeAlerts.set(scene, pulse);
  }
  pulse.start(subject, reducedMotion);
}

import { describe, expect, it } from 'vitest';
import type Phaser from 'phaser';
import { AttentionMarker, flashAlert, preloadAttentionMarkers } from './attentionMarker';

class Display {
  x = 0;
  y = 0;
  height = 0;
  visible = true;
  text = '';
  texture = { key: '' };
  setOrigin() { return this; }
  setDepth() { return this; }
  setColor() { return this; }
  setTexture(key: string) { this.texture.key = key; return this; }
  setDisplaySize(_width: number, height: number) { this.height = height; return this; }
  setText(text: string) { this.text = text; return this; }
  setPosition(x: number, y: number) { this.x = x; this.y = y; return this; }
  setVisible(visible: boolean) { this.visible = visible; return this; }
}

function setup() {
  const nodes: Display[] = [];
  const allocate = () => {
    const node = new Display();
    nodes.push(node);
    return node;
  };
  const files = new Map<string, string>();
  const ticks = new Set<() => void>();
  const stops = new Set<() => void>();
  const time = { now: 0 };
  const scene = {
    time, cameras: { main: { worldView: { top: 0, centerX: 240 } } },
    load: { image: (key: string, path: string) => files.set(key, path) },
    textures: { exists: (key: string) => files.has(key) },
    add: { image: allocate, text: allocate },
    events: {
      on: (_name: string, fn: () => void) => ticks.add(fn),
      off: (_name: string, fn: () => void) => ticks.delete(fn),
      once: (_name: string, fn: () => void) => stops.add(fn)
    }
  } as unknown as Phaser.Scene;
  const sprite = { active: true, visible: true, x: 88, y: 126, displayWidth: 48,
    displayOriginY: 36, scaleY: 1.5, body: { top: 76 } } as Phaser.Physics.Arcade.Sprite;
  const tick = (now: number) => { time.now = now; ticks.forEach(fn => fn()); };
  return { scene, nodes, files, time, ticks, stops, sprite, tick };
}

describe('attention markers', () => {
  it('uses the shared graphics and only pulses on sign changes', () => {
    const { scene, nodes, files, sprite, time } = setup();
    preloadAttentionMarkers(scene);
    expect([...files.values()]).toEqual(['/cqc/assets/signals/alert.svg', '/cqc/assets/signals/question.svg']);
    const marker = new AttentionMarker(scene);
    marker.show('?', sprite, false);
    expect(nodes[0]).toMatchObject({ y: 67, height: 28, texture: { key: 'signalDoubt' } });
    time.now = 300;
    marker.show('?', sprite, false);
    expect(nodes[0].height).toBe(33);
    marker.show('!', sprite, false);
    expect(nodes[0]).toMatchObject({ height: 28, texture: { key: 'signalAlert' } });
    sprite.y = 48;
    marker.show('!', sprite, true);
    expect(nodes[0]).toMatchObject({ height: 33, y: 42, x: 126 });
    expect(nodes).toHaveLength(1);
    marker.show('', sprite, false);
    expect(nodes[0].visible).toBe(false);
  });

  it('keeps the waiting state and never stacks fallback text over the loaded image', () => {
    const { scene, nodes, sprite } = setup();
    const marker = new AttentionMarker(scene);
    marker.show('?', sprite, true);
    expect(nodes[0].text).toBe('?');
    preloadAttentionMarkers(scene);
    marker.show('?', sprite, true);
    expect(nodes.map(n => n.visible)).toEqual([false, true]);
    marker.show('...', sprite, true);
    expect(nodes[0].text).toBe('...');
    expect(nodes.map(n => n.visible)).toEqual([true, false]);
    sprite.active = false;
    marker.show('!', sprite, true);
    expect(nodes.every(n => !n.visible)).toBe(true);
  });

  it('follows only the last source and releases the listener on timeout, disable and restart', () => {
    const { scene, nodes, sprite, ticks, tick, stops } = setup();
    preloadAttentionMarkers(scene);
    const actor = { sprite, disabled: false };
    flashAlert(scene, actor, true);
    tick(40);
    sprite.x += 62;
    flashAlert(scene, actor, true);
    tick(780);
    expect(ticks.size).toBe(1);
    expect(nodes[0]).toMatchObject({ x: 150, visible: true });
    tick(790);
    expect(nodes[0].visible).toBe(false);
    expect(ticks.size).toBe(0);
    flashAlert(scene, actor, true);
    tick(800);
    expect(nodes).toHaveLength(1);
    actor.disabled = true;
    tick(820);
    expect(nodes[0].visible).toBe(false);
    expect(ticks.size).toBe(0);
    actor.disabled = false;
    flashAlert(scene, actor, true);
    const second = { sprite: { ...sprite, x: 400 } as Phaser.Physics.Arcade.Sprite, disabled: false };
    flashAlert(scene, second, true);
    tick(825);
    expect(nodes[0].x).toBe(400);
    expect(stops.size).toBe(1);
    stops.forEach(fn => fn());
    expect(ticks.size).toBe(0);
  });
});

'use client';

import { useEffect, useRef } from 'react';
import type { FieldTechTab } from './field-tech-nav';
import { PRIMARY_NAV } from './field-tech-nav';

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

const REPEAT_MS = 180;
const STICK_DEADZONE = 0.45;

export type FieldGamepadHandlers = {
  activeTab: FieldTechTab;
  onTabChange: (tab: FieldTechTab) => void;
  onBack: () => void;
  shellSelector?: string;
};

function focusablesInShell(shell: HTMLElement): HTMLElement[] {
  return Array.from(shell.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) => !el.closest('[aria-hidden="true"]') && el.offsetParent !== null,
  );
}

function center(el: HTMLElement) {
  const rect = el.getBoundingClientRect();
  return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function moveFocus(shell: HTMLElement, direction: 'up' | 'down' | 'left' | 'right') {
  const items = focusablesInShell(shell);
  if (!items.length) return;
  const active = document.activeElement as HTMLElement | null;
  let index = active ? items.indexOf(active) : -1;
  if (index < 0) {
    items[0]?.focus();
    items[0]?.classList.add('imp-gamepad-focused');
    return;
  }

  const current = center(items[index]);
  let best = -1;
  let bestScore = Infinity;
  for (let i = 0; i < items.length; i += 1) {
    if (i === index) continue;
    const next = center(items[i]);
    const dx = next.x - current.x;
    const dy = next.y - current.y;
    if (direction === 'left' && dx >= -8) continue;
    if (direction === 'right' && dx <= 8) continue;
    if (direction === 'up' && dy >= -8) continue;
    if (direction === 'down' && dy <= 8) continue;
    const primary = direction === 'left' || direction === 'right' ? Math.abs(dx) : Math.abs(dy);
    const secondary = direction === 'left' || direction === 'right' ? Math.abs(dy) : Math.abs(dx);
    const score = primary + secondary * 0.35;
    if (score < bestScore) {
      bestScore = score;
      best = i;
    }
  }

  if (best < 0) {
    const delta = direction === 'left' || direction === 'up' ? -1 : 1;
    best = (index + delta + items.length) % items.length;
  }

  items.forEach((el) => el.classList.remove('imp-gamepad-focused'));
  items[best]?.focus();
  items[best]?.classList.add('imp-gamepad-focused');
  items[best]?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}

function tabNeighbor(tab: FieldTechTab, delta: number): FieldTechTab {
  const idx = PRIMARY_NAV.findIndex((item) => item.id === tab);
  const next = (idx + delta + PRIMARY_NAV.length) % PRIMARY_NAV.length;
  return PRIMARY_NAV[next]?.id || tab;
}

function pressedNow(gamepad: Gamepad, prev: boolean[], index: number): boolean {
  const now = Boolean(gamepad.buttons[index]?.pressed);
  const edge = now && !prev[index];
  prev[index] = now;
  return edge;
}

function axisPulse(gamepad: Gamepad, axisIndex: number, prevNegative: boolean, prevPositive: boolean): -1 | 0 | 1 {
  const value = gamepad.axes[axisIndex] ?? 0;
  let pulse: -1 | 0 | 1 = 0;
  if (value < -STICK_DEADZONE && !prevNegative) pulse = -1;
  if (value > STICK_DEADZONE && !prevPositive) pulse = 1;
  return pulse;
}

export function useFieldGamepad({
  activeTab,
  onTabChange,
  onBack,
  shellSelector = '.imp-phone-shell',
}: FieldGamepadHandlers) {
  const handlersRef = useRef({ activeTab, onTabChange, onBack });
  handlersRef.current = { activeTab, onTabChange, onBack };

  useEffect(() => {
  if (typeof window === 'undefined' || !('getGamepads' in navigator)) return undefined;

  const buttonPrev: boolean[] = [];
  const lastNavAt = { value: 0 };
  let stickHPrev = { neg: false, pos: false };
  let stickVPrev = { neg: false, pos: false };
  let dpadPrev = { up: false, down: false, left: false, right: false };
  let raf = 0;

  const tick = () => {
    const pads = navigator.getGamepads();
    const pad = pads.find((p) => p?.connected) ?? null;
    if (pad) {
      const shell = document.querySelector<HTMLElement>(shellSelector);
      const now = Date.now();
      const canRepeat = now - lastNavAt.value > REPEAT_MS;

      if (shell && canRepeat) {
        const dUp = pad.buttons[12]?.pressed;
        const dDown = pad.buttons[13]?.pressed;
        const dLeft = pad.buttons[14]?.pressed;
        const dRight = pad.buttons[15]?.pressed;
        if (dUp && !dpadPrev.up) { moveFocus(shell, 'up'); lastNavAt.value = now; }
        if (dDown && !dpadPrev.down) { moveFocus(shell, 'down'); lastNavAt.value = now; }
        if (dLeft && !dpadPrev.left) { moveFocus(shell, 'left'); lastNavAt.value = now; }
        if (dRight && !dpadPrev.right) { moveFocus(shell, 'right'); lastNavAt.value = now; }
        dpadPrev = { up: Boolean(dUp), down: Boolean(dDown), left: Boolean(dLeft), right: Boolean(dRight) };

        const h = axisPulse(pad, 0, stickHPrev.neg, stickHPrev.pos);
        const v = axisPulse(pad, 1, stickVPrev.neg, stickVPrev.pos);
        stickHPrev = {
          neg: (pad.axes[0] ?? 0) < -STICK_DEADZONE,
          pos: (pad.axes[0] ?? 0) > STICK_DEADZONE,
        };
        stickVPrev = {
          neg: (pad.axes[1] ?? 0) < -STICK_DEADZONE,
          pos: (pad.axes[1] ?? 0) > STICK_DEADZONE,
        };
        if (h === -1) { moveFocus(shell, 'left'); lastNavAt.value = now; }
        if (h === 1) { moveFocus(shell, 'right'); lastNavAt.value = now; }
        if (v === -1) { moveFocus(shell, 'up'); lastNavAt.value = now; }
        if (v === 1) { moveFocus(shell, 'down'); lastNavAt.value = now; }
      }

      if (pressedNow(pad, buttonPrev, 4) && canRepeat) {
        handlersRef.current.onTabChange(tabNeighbor(handlersRef.current.activeTab, -1));
        lastNavAt.value = now;
      }
      if (pressedNow(pad, buttonPrev, 5) && canRepeat) {
        handlersRef.current.onTabChange(tabNeighbor(handlersRef.current.activeTab, 1));
        lastNavAt.value = now;
      }
      if (pressedNow(pad, buttonPrev, 1)) {
        handlersRef.current.onBack();
      }
      if (pressedNow(pad, buttonPrev, 0)) {
        const active = document.activeElement as HTMLElement | null;
        if (active && shell?.contains(active)) {
          active.click();
        } else {
          const first = shell ? focusablesInShell(shell)[0] : null;
          first?.click();
        }
      }
    }
    raf = requestAnimationFrame(tick);
  };

  raf = requestAnimationFrame(tick);
  return () => {
    cancelAnimationFrame(raf);
  };
  }, [shellSelector]);
}
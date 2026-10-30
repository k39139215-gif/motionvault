/**
 * MotionVault - In-Page Overlay Picker & Inspection HUD
 * 
 * [PROPRIETARY & CONFIDENTIAL - SHOWCASE EDITION]
 * Copyright (c) 2026 Kartik. All rights reserved.
 */

import { makePanelMovable } from './panel-movement';

export interface PickerSession {
  target: HTMLElement | null;
  mode: 'hover' | 'click' | 'direct';
  active: boolean;
}

export function launchMotionPicker(): void {
  console.info('[MotionVault] Picker UI initialized in Shadow DOM overlay (Showcase Edition).');
}

export function startMotionPicker(): void {
  launchMotionPicker();
}

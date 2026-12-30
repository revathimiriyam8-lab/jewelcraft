import React, { useEffect, useImperativeHandle, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { ArrowCounterClockwise, CaretDown, CaretUp } from '@phosphor-icons/react';
import type {
  DesignRecord,
  GemstoneCut,
  GemstoneSpec,
  MetalMaterial,
  SurfaceFinish,
} from '../types/jewelry';
import { adjustHex } from '../lib/geometry';

export interface Jewelry3DViewerHandle {
  capturePngDataUrl: () => string | null;
}

interface Jewelry3DViewerProps {
  design: DesignRecord;
  materials: MetalMaterial[];
  finishes: SurfaceFinish[];
  gemstones: GemstoneSpec[];
  backdrop?: 'ivory' | 'espresso';
  heightClass?: string;
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createProceduralBumpTexture(
  pattern: SurfaceFinish['bumpPattern'],
  maxAniso: number
): THREE.CanvasTexture | null {
  if (pattern === 'smooth') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, size, size);

  if (pattern === 'brushed') {
    for (let i = 0; i < 650; i++) {
      const y = (i / 650) * size;
      const v = 108 + Math.sin(i * 1.7) * 26 + ((i * 37) % 18) - 9;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(0, y, size, 1);
    }
  } else if (pattern === 'hammered') {
    for (let i = 0; i < 120; i++) {
      const x = ((i * 73) % size);
      const y = ((i * 139) % size);
      const r = 12 + (i % 14);
      const grad = ctx.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, '#585858');
      grad.addColorStop(0.75, '#9d9d9d');
      grad.addColorStop(1, 'rgba(128,128,128,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'matte' || pattern === 'oxidized') {
    const img = ctx.getImageData(0, 0, size, size);
    for (let i = 0; i < img.data.length; i += 4) {
      const n = 105 + (((i * 2654435761) >>> 24) % 48);
      img.data[i] = n;
      img.data[i + 1] = n;
      img.data[i + 2] = n;
      img.data[i + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  } else if (pattern === 'engraved') {
    ctx.strokeStyle = '#5a5a5a';
    ctx.lineWidth = 1;
    for (let i = -size; i < size * 2; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i - size, size);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = maxAniso;
  tex.colorSpace = THREE.NoColorSpace;
  return tex;
}

function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const g = ctx.createRadialGradient(size / 2, size / 2, 12, size / 2, size / 2, size / 2);
    g.addColorStop(0, 'rgba(30, 24, 20, 0.34)');
    g.addColorStop(0.5, 'rgba(30, 24, 20, 0.14)');
    g.addColorStop(1, 'rgba(30, 24, 20, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createStoneShape(cut: GemstoneCut, rx: number, ry: number): THREE.Shape {
  const s = new THREE.Shape();
  if (cut === 'emerald') {
    const cx = rx * 0.65;
    const cy = ry * 0.65;
    s.moveTo(-cx, -ry);
    s.lineTo(cx, -ry);
    s.lineTo(rx, -cy);
    s.lineTo(rx, cy);
    s.lineTo(cx, ry);
    s.lineTo(-cx, ry);
    s.lineTo(-rx, cy);
    s.lineTo(-rx, -cy);
    s.closePath();
  } else if (cut === 'princess') {
    const c = Math.min(rx, ry) * 0.12;
    s.moveTo(-rx + c, -ry);
    s.lineTo(rx - c, -ry);
    s.lineTo(rx, -ry + c);
    s.lineTo(rx, ry - c);
    s.lineTo(rx - c, ry);
    s.lineTo(-rx + c, ry);
    s.lineTo(-rx, ry - c);
    s.lineTo(-rx, -ry + c);
    s.closePath();
  } else if (cut === 'pear') {
    s.moveTo(0, ry);
    s.bezierCurveTo(rx * 0.45, ry * 0.2, rx, -ry * 0.15, rx, -ry * 0.45);
    s.bezierCurveTo(rx, -ry * 0.9, rx * 0.52, -ry, 0, -ry);
    s.bezierCurveTo(-rx * 0.52, -ry, -rx, -ry * 0.9, -rx, -ry * 0.45);
    s.bezierCurveTo(-rx, -ry * 0.15, -rx * 0.45, ry * 0.2, 0, ry);
  } else if (cut === 'marquise') {
    s.moveTo(0, ry);
    s.quadraticCurveTo(rx * 1.15, 0, 0, -ry);
    s.quadraticCurveTo(-rx * 1.15, 0, 0, ry);
  } else {
    s.absellipse(0, 0, rx, ry, 0, Math.PI * 2, false, 0);
  }
  return s;
}

function buildFacetedStoneMesh(
  cut: GemstoneCut,
  sizeUnits: number,
  stoneMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  const isElongated = cut === 'oval' || cut === 'pear' || cut === 'marquise' || cut === 'emerald';
  const rx = sizeUnits * (isElongated ? 0.42 : 0.48);
  const ry = sizeUnits * (isElongated ? 0.58 : 0.48);

  const shape = createStoneShape(cut, rx, ry);
  const crownGeo = new THREE.ExtrudeGeometry(shape, {

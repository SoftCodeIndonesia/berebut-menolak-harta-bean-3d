import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  continueRender,
  delayRender,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import * as THREE from 'three';
import { buildGoldJarWorld } from './three/goldJarWorld';
import { disposeScene, SceneController } from './three/sharedHelpers';

export const BeanGoldJarPlayer: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const ctrlRef = useRef<SceneController | null>(null);
  const [ready, setReady] = useState(false);
  const [initHandle] = useState(() => delayRender('Init Three.js Gold Jar World'));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setPixelRatio(1);
    renderer.setSize(width, height, false);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    rendererRef.current = renderer;

    const camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 320);
    cameraRef.current = camera;

    const ctrl = buildGoldJarWorld(camera);
    ctrlRef.current = ctrl;

    // Render frame 0 right before continueRender so initial frame is never blank
    ctrl.update(0);
    renderer.render(ctrl.scene, camera);

    setReady(true);
    continueRender(initHandle);

    return () => {
      if (ctrlRef.current) {
        disposeScene(ctrlRef.current.scene);
        ctrlRef.current = null;
      }
      renderer.dispose();
      rendererRef.current = null;
    };
  }, [width, height, initHandle]);

  useLayoutEffect(() => {
    if (!ready) return;
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const ctrl = ctrlRef.current;
    if (!renderer || !camera || !ctrl) return;

    const t = frame / fps;
    ctrl.update(t);
    renderer.render(ctrl.scene, camera);
  }, [frame, fps, ready]);

  return (
    <canvas
      ref={canvasRef}
      style={{
        width: '100%',
        height: '100%',
        display: 'block',
      }}
    />
  );
};

"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { cameraEngine } from "@/lib/camera";
import styles from "./camera.module.css";

export default function CameraStage({ children, paused = false }: { children: ReactNode; paused?: boolean }) {
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const node = stageRef.current;
    if (!node) return;
    cameraEngine.connect(node);
    return () => cameraEngine.disconnect(node);
  }, []);

  useEffect(() => {
    cameraEngine.setPaused(paused);
  }, [paused]);

  return (
    <div ref={stageRef} className={styles.world} data-camera-world>
      {children}
    </div>
  );
}

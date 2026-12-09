"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { MotionValue, useMotionValueEvent } from "framer-motion";

// Finestra di scroll (progress della homepage) in cui la slide del video
// APWEC è effettivamente visibile: coincide con modelPhaseAOpacity in
// HomeClient (opacità 1 tra 0.7 e 1.8). Il video parte solo qui dentro.
const PLAY_FROM = 0.65;
const PLAY_TO = 1.85;
// La sorgente inizia a caricarsi poco prima, così al momento giusto è pronta
// senza scaricare nulla se l'utente non scrolla mai.
const PRELOAD_FROM = 0.2;

interface Props {
  progressMotion: MotionValue<number>;
  isMobile: boolean;
}

export default function HeroVideo({ progressMotion, isMobile }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [failed, setFailed] = useState(false);
  const activeRef = useRef(false);
  const [videoSrc, setVideoSrc] = useState<string | null>(null);

  // Sorgente corretta per il device corrente. Calcolata qui (non in più
  // effect separati) per evitare chiamate ridondanti a video.load(), che
  // forzano il browser a ri-scaricare il file anche quando l'URL non è
  // davvero cambiato: era questa la causa delle richieste duplicate da
  // ~1-3MB viste nel report delle performance.
  const targetSrc = isMobile ? "/apwecintro1.mp4" : "/apwecintro.mp4";

  // Attributi richiesti da Safari per l'autoplay programmatico
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = true;
    video.setAttribute("playsinline", "");
    video.setAttribute("webkit-playsinline", "");
    video.setAttribute("x-webkit-airplay", "deny");
  }, []);

  // Play/pausa guidati dallo scroll: il contenitore è `fixed`, quindi un
  // IntersectionObserver lo vedrebbe sempre "visibile" anche quando la slide
  // è nascosta (opacità 0). Usiamo direttamente il progress della pagina.
  const syncWithProgress = useCallback(
    (p: number) => {
      if (p >= PRELOAD_FROM) {
        setVideoSrc((prev) => (prev === targetSrc ? prev : targetSrc));
      }

      const video = videoRef.current;
      const shouldPlay = p >= PLAY_FROM && p <= PLAY_TO;

      if (shouldPlay && !activeRef.current) {
        activeRef.current = true;
        video?.play().catch(() => {});
      } else if (!shouldPlay && activeRef.current) {
        activeRef.current = false;
        if (video) {
          video.pause();
          // Quando la slide esce, il video riparte dall'inizio al ritorno.
          try {
            video.currentTime = 0;
          } catch {}
        }
      }
    },
    [targetSrc]
  );

  useMotionValueEvent(progressMotion, "change", syncWithProgress);

  // Sync iniziale (es. ritorno sulla pagina con scroll già avanzato)
  useEffect(() => {
    syncWithProgress(progressMotion.get());
  }, [syncWithProgress, progressMotion]);

  // Se la src viene impostata mentre la slide è già attiva, avvia appena pronto
  const playIfActive = () => {
    if (activeRef.current) videoRef.current?.play().catch(() => {});
  };

  // Se il device cambia (resize mobile↔desktop) mentre il video è già
  // visibile, aggiorna solo la src: il browser re-innesca il download da
  // solo perché l'attributo src cambia, senza bisogno di .load() esplicito.
  useEffect(() => {
    if (!videoSrc || videoSrc === targetSrc) return;
    setVideoSrc(targetSrc);
  }, [targetSrc, videoSrc]);

  return (
    <>
      {/* Overlay tap-to-play visibile solo se l'autoplay è stato bloccato */}
      {failed && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 100,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "rgba(0,0,0,0.4)",
            cursor: "pointer",
          }}
          onClick={() => {
            videoRef.current?.play().catch(() => {});
            setFailed(false);
          }}
        >
          <div
            style={{
              width: 64,
              height: 64,
              borderRadius: "50%",
              background: "rgba(255,255,255,0.2)",
              backdropFilter: "blur(8px)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {/* Triangolo play */}
            <svg width="28" height="28" viewBox="0 0 24 24" fill="white">
              <polygon points="5,3 19,12 5,21" />
            </svg>
          </div>
        </div>
      )}

      <video
        ref={videoRef}
        // Cambia sorgente in base al viewport
        src={videoSrc ?? undefined}
        // Preload metadata prima, poi il browser decide se caricare tutto
        preload="metadata"
        muted
        onCanPlay={playIfActive}
        poster="/poster.webp" //#TOFIX
        // playsInline è l'attributo React ufficiale
        playsInline
        // Disabilita i controlli nativi iOS
        controls={false}
        aria-hidden="true"
        style={{
          // Copre l'intera area del parent (che in page.tsx è fixed + full-screen)
          position: "absolute",
          inset: 0,
          width: "100%",
          height: "100%",
          // "cover" garantisce che riempia tutta l'area senza bande nere
          objectFit: "cover",
          objectPosition: isMobile? "-50px bottom" : "center 70px",
          // Evita il flickering su Safari durante il caricamento
          backgroundColor: "transparent",
          // Disabilita le ottimizzazioni GPU che su alcuni Safari causano
          // artefatti visivi con video in loop
          willChange: "auto",
        }}
      />
    </>
  );
}
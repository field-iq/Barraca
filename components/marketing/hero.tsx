"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

export function Hero({
  title,
  videoSrc,
  mobileVideoSrc,
  posterSrc,
}: {
  title: string;
  videoSrc?: string;
  /** Lighter version for phones; only the bundled default video has one. */
  mobileVideoSrc?: string;
  posterSrc?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);

  // Safari/iOS only autoplay when the video is muted *before* play() is called, and React doesn't
  // always reflect the muted attribute. Set it by hand, then retry on the first touch if the
  // browser still refused (for example Low Power Mode, which we can't override).
  useEffect(() => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;
    setPlaying(false);
    video.muted = true;
    video.defaultMuted = true;
    video.setAttribute("muted", "");
    video.setAttribute("playsinline", "");

    // Autoplay can start before React attaches onPlaying, so check the current state too.
    if (!video.paused && video.readyState >= 3) setPlaying(true);

    const retry = () => {
      video.play().then(removeListeners).catch(() => {});
    };
    const events = ["touchstart", "pointerdown", "scroll", "keydown"] as const;
    function removeListeners() {
      events.forEach((name) => window.removeEventListener(name, retry));
    }

    video.play().catch(() => {
      events.forEach((name) => window.addEventListener(name, retry, { passive: true }));
    });
    return removeListeners;
  }, [videoSrc]);

  return (
    // Pulled up by the header's height (h-16) so the video sits behind the
    // floating header instead of leaving a strip of page background above it.
    <section className="relative -mt-16 h-[100svh] min-h-[540px] w-full overflow-hidden bg-white">
      {/* The poster is a real image, preloaded with high priority, so the hero shows a picture
          immediately. The video stays invisible until it is actually playing, which hides the
          browser's play button and the blank frame while it buffers. If autoplay is blocked
          (iOS Low Power Mode), visitors simply keep seeing the photo. */}
      {posterSrc && (
        <Image src={posterSrc} alt="" fill priority sizes="100vw" className="object-cover" />
      )}

      {videoSrc && (
        <video
          key={videoSrc}
          ref={videoRef}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          disablePictureInPicture
          disableRemotePlayback
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setPlaying(true)}
          className={`hero-video absolute inset-0 size-full object-cover transition-opacity duration-700 ${
            playing ? "opacity-100" : "opacity-0"
          }`}
        >
          {mobileVideoSrc && <source src={mobileVideoSrc} type="video/mp4" media="(max-width: 767px)" />}
          <source src={videoSrc} type={videoSrc.endsWith(".webm") ? "video/webm" : "video/mp4"} />
        </video>
      )}

      <h1 className="sr-only">{title}</h1>
    </section>
  );
}

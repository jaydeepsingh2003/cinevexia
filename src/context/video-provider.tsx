
"use client";

import { createContext, useContext, useState, ReactNode } from "react";

/**
 * VideoPlayerProvider - Neutralized.
 * All playback rendering has been removed to ensure zero background clutter.
 */

export type MediaState = {
  type: 'youtube' | 'movie' | 'tv';
  id: string | number;
  title?: string;
  posterPath?: string | null;
  season?: number;
  episode?: number;
} | null;

type VideoContextType = {
  activeMedia: MediaState;
  setActiveMedia: (media: MediaState) => void;
  setVideoId: (id: string | null) => void;
  videoId: string | null;
};

const VideoContext = createContext<VideoContextType | undefined>(undefined);

export function VideoPlayerProvider({ children }: { children: ReactNode }) {
  const [activeMedia, setActiveMedia] = useState<MediaState>(null);

  const setVideoId = (id: string | null) => {
    // Logic preserved for state sync, but no player is rendered.
    if (id) {
      setActiveMedia({ type: 'youtube', id });
    } else {
      setActiveMedia(null);
    }
  };

  const videoId = activeMedia?.type === 'youtube' ? activeMedia.id as string : null;

  return (
    <VideoContext.Provider value={{ activeMedia, setActiveMedia, setVideoId, videoId }}>
      {children}
      {/* All player components have been surgically removed from here */}
    </VideoContext.Provider>
  );
}

export function useVideoPlayer() {
  const context = useContext(VideoContext);
  if (context === undefined) {
    throw new Error("useVideoPlayer must be used within a VideoPlayerProvider");
  }
  return context;
}

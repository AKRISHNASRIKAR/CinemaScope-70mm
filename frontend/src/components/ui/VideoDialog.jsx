import { useEffect, useRef } from "react";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";

/**
 * VideoDialog — plays one YouTube video in a modal. The native <dialog> gives
 * focus trapping, Escape and the backdrop; nothing loads from YouTube until
 * it opens. Render it only while open.
 */
const VideoDialog = ({ video, onClose }) => {
  const ref = useRef(null);

  useEffect(() => {
    // No cleanup: unmounting removes it from the top layer, and calling close()
    // here would report a close nobody asked for when effects re-run.
    if (!ref.current?.open) ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-label={video.name}
      onClose={onClose}
      onClick={(event) => event.target === ref.current && onClose()}
      className="video-dialog bg-transparent"
    >
      <button
        type="button"
        onClick={onClose}
        aria-label="Close video"
        className="flex items-center justify-center rounded-full bg-white/15 text-white transition-colors duration-fast hover:bg-white/30 cursor-pointer"
        style={{ width: "2.75rem", height: "2.75rem", marginLeft: "auto", marginBottom: "0.75rem" }}
      >
        <CloseRoundedIcon />
      </button>
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${video.key}?autoplay=1&rel=0`}
        title={video.name}
        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
        allowFullScreen
        className="block w-full bg-black"
        style={{ aspectRatio: "16 / 9", border: 0, borderRadius: "0.375rem" }}
      />
    </dialog>
  );
};

export default VideoDialog;

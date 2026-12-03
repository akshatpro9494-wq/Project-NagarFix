import React, { useState } from 'react';
import { ZoomIn, ZoomOut } from 'lucide-react';
import { BottomSheetModal } from './BottomSheetModal';

interface ImagePreviewModalProps {
  open: boolean;
  onClose: () => void;
  src: string | null;
  alt: string;
  caption?: string;
}

export const ImagePreviewModal: React.FC<ImagePreviewModalProps> = ({
  open,
  onClose,
  src,
  alt,
  caption,
}) => {
  const [zoomed, setZoomed] = useState(false);

  const handleClose = () => {
    setZoomed(false);
    onClose();
  };

  if (!src) return null;

  return (
    <BottomSheetModal
      open={open}
      onClose={handleClose}
      title={caption || 'Civic Evidence Preview'}
      maxWidthClass="md:max-w-2xl"
    >
      <div className="space-y-3">
        <div className="relative overflow-auto max-h-[62dvh] rounded-xl border border-slate-200 bg-slate-950/5 flex items-center justify-center">
          <img
            src={src}
            alt={alt}
            referrerPolicy="no-referrer"
            style={{
              transform: zoomed ? 'scale(1.5)' : 'scale(1)',
              transformOrigin: 'center center',
            }}
            className="w-full max-h-[60dvh] object-contain transition-transform duration-200 ease-out"
          />
        </div>
        <div className="flex items-center justify-between gap-3 text-xs text-slate-600">
          <span>{caption || alt}</span>
          <button
            type="button"
            onClick={() => setZoomed((z) => !z)}
            className="nf-tactile inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-[#14283F] font-semibold hover:bg-slate-50 cursor-pointer shrink-0"
          >
            {zoomed ? (
              <>
                <ZoomOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Reset Zoom</span>
              </>
            ) : (
              <>
                <ZoomIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Zoom 1.5x</span>
              </>
            )}
          </button>
        </div>
      </div>
    </BottomSheetModal>
  );
};

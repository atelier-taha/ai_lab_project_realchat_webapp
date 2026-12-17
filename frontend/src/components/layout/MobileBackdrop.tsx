import { memo } from 'react';

export interface MobileBackdropProps {
  visible: boolean;
  onClick: () => void;
}

export const MobileBackdrop = memo(function MobileBackdrop({
  visible,
  onClick,
}: MobileBackdropProps) {
  return (
    <div
      id="mobile-backdrop"
      className={`fixed inset-0 z-30 ${visible ? '' : 'hidden'} bg-black/40 backdrop-blur-[2px] transition-opacity duration-200 lg:hidden`}
      onClick={onClick}
    />
  );
});

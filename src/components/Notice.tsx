import type { ReactNode } from 'react';

interface NoticeProps {
  kind?: 'info' | 'error' | 'success';
  children: ReactNode;
}

export function Notice({ kind = 'info', children }: NoticeProps) {
  return (
    <div className={`notice notice--${kind}`} role={kind === 'error' ? 'alert' : 'status'}>
      {children}
    </div>
  );
}

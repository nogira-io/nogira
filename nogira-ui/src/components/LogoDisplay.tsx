import { useEffect, useState } from 'react';

interface LogoDisplayProps {
  className?: string;
  style?: React.CSSProperties;
  fallbackText?: string;
  maxWidth?: number;
  maxHeight?: number;
}

interface Logo {
  data: string;
  mimeType: string;
  fileName?: string;
}

export default function LogoDisplay({ 
  className, 
  style, 
  fallbackText = 'NoGira',
  maxWidth = 200,
  maxHeight = 80
}: LogoDisplayProps) {
  const [logo, setLogo] = useState<Logo | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchLogo();
  }, []);

  const fetchLogo = async () => {
    try {
      const base = (window as any)._env_?.REACT_APP_API_BASE_URL;
      const response = await fetch(`${base}/api/system/settings/logo/public`, {
        credentials: 'include',
      });
      const data = await response.json();
      
      if (data.success && data.logo) {
        setLogo(data.logo);
      }
    } catch (error) {
      console.error('Failed to fetch logo:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return null; // Don't show anything while loading
  }

  if (!logo || !logo.data) {
    // Show default text branding (Option A: Q1.2)
    return (
      <div
        className={className}
        style={{
          ...style,
          fontSize: 24,
          fontWeight: 600,
          color: '#111827',
          textAlign: 'center',
        }}
      >
        {fallbackText}
      </div>
    );
  }

  // Show logo image
  return (
    <img
      src={logo.data}
      alt={logo.fileName || 'Logo'}
      className={className}
      style={{
        ...style,
        maxWidth,
        maxHeight,
        width: 'auto',
        height: 'auto',
        objectFit: 'contain',
      }}
    />
  );
}


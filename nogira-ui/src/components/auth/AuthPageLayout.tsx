import { ReactNode } from 'react';
import LogoDisplay from '../LogoDisplay';
import { authWrap, authCard, authError, logoContainer } from './AuthStyles';

interface AuthPageLayoutProps {
  title: string;
  description?: string;
  error?: string;
  children?: ReactNode;
  footerLinks?: ReactNode;
  successContent?: ReactNode;
  as?: 'form' | 'div';
  onSubmit?: (e: React.FormEvent) => void;
}

export default function AuthPageLayout({
  title,
  description,
  error,
  children,
  footerLinks,
  successContent,
  as = 'div',
  onSubmit,
}: AuthPageLayoutProps) {
  // If success content is provided, show it instead of the form
  if (successContent) {
    return (
      <div style={authWrap}>
        <div style={authCard}>
          <div style={logoContainer}>
            <LogoDisplay />
          </div>
          {successContent}
        </div>
      </div>
    );
  }

  const Container = as === 'form' ? 'form' : 'div';

  return (
    <div style={authWrap}>
      <Container style={authCard} onSubmit={as === 'form' ? onSubmit : undefined}>
        {/* Logo Display */}
        <div style={logoContainer}>
          <LogoDisplay />
        </div>

        <h2 style={{ marginBottom: 12 }}>{title}</h2>
        {description && (
          <p style={{ fontSize: 13, color: '#667085', marginBottom: description ? 12 : 0, lineHeight: 1.5 }}>
            {description}
          </p>
        )}
        {error && <div style={authError}>{error}</div>}
        
        {children && children}

        {footerLinks && (
          <div style={{ 
            fontSize: 13, 
            marginTop: 8,
          }}>
            {footerLinks}
          </div>
        )}
      </Container>
    </div>
  );
}


import { CheckCircle2, Circle } from 'lucide-react';

interface PasswordValidatorProps {
  password: string;
}

interface Requirement {
  label: string;
  test: (pwd: string) => boolean;
}

const requirements: Requirement[] = [
  {
    label: 'One lowercase character',
    test: (pwd) => /[a-z]/.test(pwd),
  },
  {
    label: 'One uppercase character',
    test: (pwd) => /[A-Z]/.test(pwd),
  },
  {
    label: 'One number',
    test: (pwd) => /[0-9]/.test(pwd),
  },
  {
    label: 'One special character',
    test: (pwd) => /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pwd),
  },
  {
    label: '8 characters minimum',
    test: (pwd) => pwd.length >= 8,
  },
];

export default function PasswordValidator({ password }: PasswordValidatorProps) {
  return (
    <div style={containerStyle}>
      {requirements.map((req, index) => {
        const isValid = req.test(password);
        return (
          <div key={index} style={itemStyle}>
            {isValid ? (
              <CheckCircle2 size={16} style={{ color: '#10B981' }} />
            ) : (
              <Circle size={16} style={{ color: '#9CA3AF' }} />
            )}
            <span style={{ ...labelStyle, color: isValid ? '#10B981' : '#6B7280' }}>
              {req.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

const containerStyle: React.CSSProperties = {
  display: 'flex',
  flexDirection: 'column',
  gap: 8,
  marginTop: 8,
};

const itemStyle: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  fontSize: 13,
};

const labelStyle: React.CSSProperties = {
  fontSize: 13,
};


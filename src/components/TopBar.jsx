import React, { useState, useEffect } from 'react';
import useStore from '../store/useStore';
import { Settings, Lock, LogOut, AlertCircle } from 'lucide-react';
import { useGoogleLogin, googleLogout } from '@react-oauth/google';
import { GOOGLE_CONFIGURED } from '../config/maps';
import Toast from './shared/Toast';
import { ProfessionalBadge } from './ProfessionalSelector';

function HeaderClock() {
  const [now, setNow] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  
  const diasStr = ['Dom','Seg','Ter','Qua','Qui','Sex','Sáb'];
  const diaSemana = diasStr[now.getDay()];
  const dia = String(now.getDate()).padStart(2, '0');
  const mes = String(now.getMonth() + 1).padStart(2, '0');
  const ano = now.getFullYear();
  const horas = String(now.getHours()).padStart(2, '0');
  const minutos = String(now.getMinutes()).padStart(2, '0');
  
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ fontSize: 16, fontWeight: 800, color: 'var(--text)', letterSpacing: 1 }}>{horas}:{minutos}</div>
      <div style={{ fontSize: 10, color: 'var(--text3)', textTransform: 'uppercase', letterSpacing: 1, marginTop: 2 }}>{diaSemana} · {dia}/{mes}/{ano}</div>
    </div>
  );
}

export default function TopBar({ editMode, setEditMode }) {
  const { googleUser, setGoogleUser, logoutGoogle } = useStore();
  const [toast, setToast] = useState(null);

  // ✅ CORRIGIDO: Scopes corretos e refresh token
  const login = useGoogleLogin({
    onSuccess: async (tokenResponse) => {
      try {
        const res = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
        });
        
        if (!res.ok) throw new Error('Falha ao buscar perfil');
        
        const profile = await res.json();

        setGoogleUser({
          name: profile.name,
          email: profile.email,
          picture: profile.picture,
          accessToken: tokenResponse.access_token,
          refreshToken: tokenResponse.refresh_token,
          expiresAt: Date.now() + (tokenResponse.expires_in * 1000),
        });

        setToast({ message: `Bem-vindo, ${profile.name}!`, type: 'success' });
      } catch (err) {
        console.error('Google Login Error:', err);
        setToast({ message: 'Falha ao conectar com o Google.', type: 'error' });
      }
    },
    onError: (error) => {
      console.error('Google OAuth Error:', error);
      setToast({ message: 'Erro na autenticação com o Google.', type: 'error' });
    },
    scope: 'https://www.googleapis.com/auth/calendar.events https://www.googleapis.com/auth/calendar',
    flow: 'implicit', // ou 'auth-code' se tiver backend
  });

  function handleLogout() {
    googleLogout();
    logoutGoogle();
    setToast({ message: 'Desconectado do Google.', type: 'info' });
  }

  return (
    <div className="topbar" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1 }}>
        <ProfessionalBadge />
      </div>

      <div style={{ flex: 1, display: 'flex', justifyContent: 'center' }}>
        <HeaderClock />
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12, flex: 1, justifyContent: 'flex-end' }}>
        {googleUser ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: 'var(--surface2)', padding: '4px 12px', borderRadius: 20,
            }}>
              {googleUser.picture ? (
                <img src={googleUser.picture} alt=""
                  style={{ width: 22, height: 22, borderRadius: '50%', objectFit: 'cover' }} />
              ) : (
                <div style={{
                  width: 22, height: 22, borderRadius: '50%',
                  background: 'var(--pink)', display: 'flex', alignItems: 'center',
                  justifyContent: 'center', fontSize: 10, fontWeight: 700,
                }}>
                  {googleUser.name?.[0]}
                </div>
              )}
              <span style={{ fontSize: 12, fontWeight: 500 }}>{googleUser.name}</span>
            </div>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={handleLogout} title="Desconectar Google">
              <LogOut size={14} />
            </button>
          </div>
        ) : GOOGLE_CONFIGURED ? (
          <button
            style={{
              display: 'flex', alignItems: 'center', gap: 6, fontSize: 13,
              padding: '6px 14px', background: '#fff', color: '#000',
              border: 'none', borderRadius: 20, fontWeight: 600, cursor: 'pointer',
            }}
            onClick={() => login()}
          >
            <span style={{ fontWeight: 800, color: 'var(--blue)' }}>G</span> Conectar Google
          </button>
        ) : (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 6, padding: '6px 12px',
            background: 'rgba(255,165,0,0.1)', border: '1px solid rgba(255,165,0,0.3)',
            borderRadius: 10, fontSize: 11, color: '#FFA500',
          }}>
            <AlertCircle size={14} />
            Google não configurado
          </div>
        )}
      </div>
      {toast && <Toast message={toast.message} type={toast.type} onDone={() => setToast(null)} />}
    </div>
  );
}

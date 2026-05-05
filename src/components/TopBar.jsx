import React, { useState } from 'react';
import useStore from '../store/useStore';
import { Settings, Lock, LogOut, CalendarCheck, AlertCircle } from 'lucide-react';
import { useGoogleLogin, googleLogout } from '@react-oauth/google';
import { GOOGLE_CONFIGURED } from '../config/maps';
import Toast from './shared/Toast';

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
    <div className="topbar">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <button
          className={`btn btn-sm ${editMode ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => setEditMode(!editMode)}
        >
          {editMode ? <Lock size={14} /> : <Settings size={14} />}
          {editMode ? 'Salvar Layout' : 'Editar Layout'}
        </button>
        {editMode && (
          <span style={{ fontSize: 11, color: 'var(--text3)' }}>
            Arraste os itens para reorganizar
          </span>
        )}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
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

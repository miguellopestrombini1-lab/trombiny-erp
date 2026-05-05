import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('🔴 Error Boundary capturou erro:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          justifyContent: 'center', height: '100vh', padding: 40,
          background: 'var(--bg)', color: 'var(--text)', textAlign: 'center',
        }}>
          <div style={{ fontSize: 64, marginBottom: 20 }}>⚠️</div>
          <h1 style={{ fontSize: 24, fontWeight: 800, marginBottom: 12, color: '#ff5050' }}>
            Erro ao Carregar o Sistema
          </h1>
          <p style={{ fontSize: 14, color: 'var(--text2)', maxWidth: 600, lineHeight: 1.6, marginBottom: 24 }}>
            O sistema encontrou um erro durante a inicialização. Verifique se todas as variáveis de ambiente estão configuradas corretamente.
          </p>
          <details style={{
            background: 'rgba(255,80,80,0.1)', border: '1px solid rgba(255,80,80,0.3)',
            borderRadius: 12, padding: 16, maxWidth: 600, width: '100%', textAlign: 'left',
          }}>
            <summary style={{ cursor: 'pointer', fontWeight: 600, marginBottom: 8 }}>
              Detalhes técnicos
            </summary>
            <pre style={{
              fontSize: 12, overflow: 'auto', padding: 12,
              background: 'rgba(0,0,0,0.2)', borderRadius: 8, color: '#ff8080',
            }}>
              {this.state.error?.toString()}
            </pre>
          </details>
          <button
            onClick={() => window.location.reload()}
            style={{
              marginTop: 24, padding: '12px 24px', borderRadius: 10,
              background: 'var(--pink)', color: '#fff', border: 'none',
              fontSize: 14, fontWeight: 600, cursor: 'pointer',
            }}
          >
            🔄 Recarregar Página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

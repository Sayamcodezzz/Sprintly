import AuthBranding from './AuthBranding'

export default function AuthLayout({ children, title, subtitle }) {
  return (
    <div className="auth-layout">
      <aside className="auth-left-panel">
        <div className="auth-grid-pattern" />
        <AuthBranding />
      </aside>
      <main className="auth-right-panel">
        <section className="auth-panel-content">
          {title && <h1 className="auth-title">{title}</h1>}
          {subtitle && <p className="auth-subtitle">{subtitle}</p>}
          {children}
        </section>
      </main>
    </div>
  )
}

export default function Loading() {
  return (
    <main className="loading-page" role="status" aria-live="polite" aria-label="Loading EduHSC">
      <div className="neon-loader" aria-hidden="true">
        <span className="neon-loader-ring neon-loader-ring-outer" />
        <span className="neon-loader-ring neon-loader-ring-middle" />
        <span className="neon-loader-core">
          <span>C</span>
        </span>
      </div>
      <div className="loading-copy">
        <strong>Loading EduHSC</strong>
        <span>Preparing your study space</span>
      </div>
    </main>
  )
}
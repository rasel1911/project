export default function Loading() {
  return (
    <main className="loading-page" role="status" aria-live="polite" aria-label="Loading exams">
      <div className="neon-loader neon-loader-small" aria-hidden="true">
        <span className="neon-loader-ring neon-loader-ring-outer" />
        <span className="neon-loader-ring neon-loader-ring-middle" />
        <span className="neon-loader-core">
          <span>E</span>
        </span>
      </div>
      <div className="loading-copy">
        <strong>Loading exams</strong>
        <span>Gathering your exam details</span>
      </div>
    </main>
  )
}
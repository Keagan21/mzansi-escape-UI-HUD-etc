// LoadErrorOverlay.jsx — Explain why the game could not start.

export function LoadErrorOverlay({ message = 'Could not load the taxi model (check the .glb path).' }) {
  return (
    <div
      className="game-overlay game-error game-error--retro"
      role="alert"
    >
      <span>{message}</span>
    </div>
  )
}

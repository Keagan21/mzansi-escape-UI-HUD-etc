// GameOverBanner.jsx — Hit / game over message.

export function GameOverBanner({
  level = 1,
  score,
  coins,
  scoreLabel = 'Dodged',
  collectibleLabel = 'Coins',
  onRestart,
}) {
  const isLevel3 = level === 3
  const isLevel4 = level === 4
  const isLevel5 = level === 5
  const isLevel6 = level === 6
  const isLevel8 = level === 8
  return (
    <div className="game-over-banner">
      <p className="game-over-banner__message" role="status">
        {isLevel8 ? (
          <>
            The water or a taxi stopped you. Use a heart token to continue, or
            start from scratch. {collectibleLabel}: {coins}
          </>
        ) : isLevel6 ? (
          <>
            You were found. The Cape Flats took you. Press R or tap below to
            restart. {collectibleLabel}: {coins}
          </>
        ) : isLevel3 ? (
          <>
            The amaphara got you! Press R or tap below to restart.{' '}
            {collectibleLabel}: {coins}
          </>
        ) : isLevel4 ? (
          <>
            You dehydrated. Press R or tap below to restart. {collectibleLabel}:{' '}
            {coins}
          </>
        ) : isLevel5 ? (
          <>
            The looters got you! Press R or tap below to restart.{' '}
            {collectibleLabel}: {coins}
          </>
        ) : level === 2 ? (
          <>
            Crashed! Need 3 Coke to keep going. Press R or tap below to restart.{' '}
            {scoreLabel}: {score} · {collectibleLabel}: {coins}
          </>
        ) : (
          <>
            Hit! Press R or tap below to restart. {scoreLabel}: {score} ·{' '}
            {collectibleLabel}: {coins}
          </>
        )}
      </p>
      <button
        type="button"
        className="start-menu__pixel-btn game-over-banner__restart"
        onClick={onRestart}
      >
        Tap to restart
      </button>
    </div>
  )
}

import { useState } from 'react'
import {
  LEVEL6_VIEW_STEPS,
  getLevel6ViewIndex,
  zoomLevel6In,
  zoomLevel6Out,
} from '../game/level6View.js'

export function Level8Hud({ soakFlashAt = 0, rainHeavy = false, prompt = '' }) {
  const [viewIndex, setViewIndex] = useState(getLevel6ViewIndex)

  return (
    <>
      {soakFlashAt > 0 ? (
        <div key={soakFlashAt} className="level8-soak-flash" aria-hidden />
      ) : null}
      {rainHeavy ? <div className="level8-rain-veil" aria-hidden /> : null}
      {prompt ? (
        <p key={prompt} className="level8-speech" role="status">
          {prompt}
        </p>
      ) : null}
      <div className="level6-zoom" role="group" aria-label="Camera zoom">
        <button
          type="button"
          className="level6-zoom__btn"
          aria-label="Zoom out"
          title="Zoom out"
          disabled={viewIndex >= LEVEL6_VIEW_STEPS.length - 1}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => setViewIndex(zoomLevel6Out())}
        >
          +
        </button>
        <button
          type="button"
          className="level6-zoom__btn"
          aria-label="Zoom in"
          title="Zoom in"
          disabled={viewIndex <= 0}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={() => setViewIndex(zoomLevel6In())}
        >
          −
        </button>
      </div>
    </>
  )
}

import { useCallback, useEffect, useRef } from 'react'

const DIRECTIONS = [
  { code: 'ArrowUp', label: 'Move forward', className: 'mobile-controls__up', glyph: '▲' },
  { code: 'ArrowLeft', className: 'mobile-controls__left', glyph: '◀' },
  { code: 'ArrowDown', label: 'Move back', className: 'mobile-controls__down', glyph: '▼' },
  { code: 'ArrowRight', className: 'mobile-controls__right', glyph: '▶' },
]

function ControlButton({ code, label, className = '', glyph, onPress, onRelease }) {
  return (
    <button
      type="button"
      className={`mobile-controls__button ${className}`}
      aria-label={label}
      onPointerDown={(event) => onPress(code, event)}
      onPointerUp={(event) => onRelease(code, event)}
      onPointerCancel={(event) => onRelease(code, event)}
      onLostPointerCapture={(event) => onRelease(code, event)}
      onContextMenu={(event) => event.preventDefault()}
    >
      {glyph}
    </button>
  )
}

export function MobileControls({ level }) {
  const heldKeys = useRef(new Set())
  const isRunner = level === 1
  const isOpenWorld = level >= 3
  const isTurnControls = level >= 3 && level <= 5
  const directions = DIRECTIONS.map((direction) => ({
    ...direction,
    label:
      direction.code === 'ArrowLeft'
        ? isTurnControls ? 'Turn left' : 'Move left'
        : direction.code === 'ArrowRight'
          ? isTurnControls ? 'Turn right' : 'Move right'
          : direction.label,
  }))

  const press = useCallback((code, event) => {
    event.preventDefault()
    if (heldKeys.current.has(code)) return
    heldKeys.current.add(code)
    event.currentTarget.setPointerCapture(event.pointerId)
    window.dispatchEvent(
      new KeyboardEvent('keydown', { code, bubbles: true, cancelable: true })
    )
  }, [])

  const release = useCallback((code, event) => {
    event.preventDefault()
    if (!heldKeys.current.delete(code)) return
    window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }))
  }, [])

  useEffect(() => {
    const releaseAll = () => {
      for (const code of heldKeys.current) {
        window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true }))
      }
      heldKeys.current.clear()
    }
    window.addEventListener('blur', releaseAll)
    return () => {
      window.removeEventListener('blur', releaseAll)
      releaseAll()
    }
  }, [])

  return (
    <div className="mobile-controls" aria-label="Touch controls">
      <div className="mobile-controls__pad" role="group" aria-label="Movement">
        {directions.map((direction) => (
          <ControlButton
            key={direction.code}
            {...direction}
            onPress={press}
            onRelease={release}
          />
        ))}
      </div>
      <div className="mobile-controls__actions" role="group" aria-label="Actions">
        {isRunner ? (
          <>
            <ControlButton
              code="Space"
              label="Jump"
              className="mobile-controls__action"
              glyph="JUMP"
              onPress={press}
              onRelease={release}
            />
            <ControlButton
              code="KeyX"
              label="Roll"
              className="mobile-controls__action"
              glyph="ROLL"
              onPress={press}
              onRelease={release}
            />
          </>
        ) : null}
        {isOpenWorld ? (
          <>
            <ControlButton
              code="ShiftLeft"
              label="Sprint"
              className="mobile-controls__action"
              glyph="RUN"
              onPress={press}
              onRelease={release}
            />
            {level === 6 ? (
              <ControlButton
                code="KeyC"
                label="Toggle crouch"
                className="mobile-controls__action"
                glyph="CROUCH"
                onPress={press}
                onRelease={release}
              />
            ) : null}
            {level === 6 || level === 8 ? (
              <ControlButton
                code="KeyE"
                label={level === 6 ? 'Read note' : 'Interact'}
                className="mobile-controls__action"
                glyph={level === 6 ? 'READ' : 'ACT'}
                onPress={press}
                onRelease={release}
              />
            ) : null}
            {level === 3 ? (
              <ControlButton
                code="Space"
                label="Punch"
                className="mobile-controls__action"
                glyph="PUNCH"
                onPress={press}
                onRelease={release}
              />
            ) : null}
            {level === 4 || level === 5 ? (
              <ControlButton
                code="KeyQ"
                label={level === 4 ? 'Leave puzzle' : 'Toggle torch'}
                className="mobile-controls__action"
                glyph={level === 4 ? 'BACK' : 'TORCH'}
                onPress={press}
                onRelease={release}
              />
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
}

// StartMenu.jsx — Pre-game title screen (main / instructions / options / account).

import { useEffect, useState } from 'react'
import { useAuth } from '../AuthContext.jsx'
import { CharacterPreview } from '../CharacterPreview.jsx'
import { CHARACTERS, KENNEY_RUN_FBX } from '../game/characterAssets.js'
import { LEVEL2_PLAYER_CARS } from '../game/level2CarAssets.js'
import { isLevelPlayable, TOTAL_LEVEL_COUNT } from '../game/levels.js'
import {
  FREE_CAR_IDS,
  FREE_CHARACTER_IDS,
  PAID_CAR_IDS,
  PAID_CHARACTER_IDS,
  getItemPrice,
} from '../game/store.js'
import { ScoreboardsPanel } from './ScoreboardsPanel.jsx'

export function StartMenu({
  menuScreen,
  onBeginGame,
  onSelectLevel,
  menuSelectedLevel,
  onNavigate,
  onExit,
  selectedCharacterId,
  onSelectCharacter,
  selectedLevel2CarId,
  onSelectLevel2Car,
  musicMuted,
  onToggleMusicMuted,
  autoForward = false,
  onToggleAutoForward,
  walletBalance = 0,
  unlockedIds = { characters: [], cars: [] },
  onBuyStoreItem,
}) {
  const {
    user,
    authBusy,
    authError,
    userLabel,
    clearAuthError,
    signInWithGoogle,
    signInWithEmail,
    signUpWithEmail,
    signOut,
  } = useAuth()

  const [authMode, setAuthMode] = useState('signin') // 'signin' | 'signup'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')

  useEffect(() => {
    if (menuScreen === 'account') {
      clearAuthError()
    }
  }, [menuScreen, clearAuthError])

  const handleEmailSubmit = async (e) => {
    e.preventDefault()
    const ok =
      authMode === 'signup'
        ? await signUpWithEmail(email, password, displayName)
        : await signInWithEmail(email, password)
    if (ok) {
      setPassword('')
      onNavigate('main')
    }
  }

  const handleGoogle = async () => {
    const ok = await signInWithGoogle()
    if (ok) onNavigate('main')
  }

  const handleSignOut = async () => {
    await signOut()
  }

  const characterUnlocked = (id) =>
    FREE_CHARACTER_IDS.includes(id) || unlockedIds.characters.includes(id)
  const carUnlocked = (id) =>
    FREE_CAR_IDS.includes(id) || unlockedIds.cars.includes(id)

  const buyLabel = (kind, id) => {
    const owned = kind === 'character' ? characterUnlocked(id) : carUnlocked(id)
    const price = getItemPrice(kind, id)
    if (owned) return 'Owned'
    if (walletBalance < price) return 'Not enough coins'
    return `Buy — ${price} coins`
  }

  const renderPickCard = (id, active, label, preview, onSelect, locked) => (
    <div
      key={id}
      className={
        'start-menu__char-card' +
        (active ? ' start-menu__char-card--active' : '') +
        (locked ? ' start-menu__char-card--locked' : '')
      }
      role="button"
      tabIndex={locked ? -1 : 0}
      aria-pressed={active}
      aria-disabled={locked || undefined}
      onClick={() => {
        if (locked) {
          onNavigate('store')
          return
        }
        onSelect(id)
      }}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          if (locked) {
            onNavigate('store')
            return
          }
          onSelect(id)
        }
      }}
    >
      <div className="start-menu__char-preview">{preview}</div>
      {locked ? (
        <div className="start-menu__char-lock">Buy in Store</div>
      ) : null}
      <div className="start-menu__char-name">{label}</div>
    </div>
  )

  const renderStoreCard = (kind, def, preview) => {
    const owned =
      kind === 'character' ? characterUnlocked(def.id) : carUnlocked(def.id)
    const price = getItemPrice(kind, def.id)
    const canBuy = !owned && walletBalance >= price
    const rarity = kind === 'car' ? def.rarity : null
    return (
      <div
        key={def.id}
        className={
          'start-menu__char-card start-menu__store-card' +
          (owned ? ' start-menu__store-card--owned' : '') +
          (rarity ? ` start-menu__store-card--${rarity}` : '')
        }
      >
        <div className="start-menu__char-preview">{preview}</div>
        <div className="start-menu__char-name">{def.label}</div>
        {rarity ? <p className="start-menu__store-rarity">{rarity}</p> : null}
        <p className="start-menu__store-price">{price} coins</p>
        <button
          type="button"
          className="start-menu__pixel-btn start-menu__store-buy"
          disabled={!canBuy}
          onClick={() => onBuyStoreItem?.(kind, def.id)}
        >
          {buyLabel(kind, def.id)}
        </button>
      </div>
    )
  }
  return (
    <div
      className="start-menu start-menu--retro start-menu--title-screen"
      role="dialog"
      aria-modal="true"
      aria-label="Start menu"
    >
      <div className="start-menu__body">
        {menuScreen === 'main' && (
          <>
            <header className="start-menu__brand">
              <h1
                className="start-menu__logo"
                id="game-title-heading"
                aria-label="RZA"
              >
                <span className="start-menu__logo-line-wrap" aria-hidden="true">
                  <span className="start-menu__logo-text start-menu__logo-metallic-border">
                    RZA
                  </span>
                  <span className="start-menu__logo-text start-menu__logo-flag-fill">
                    RZA
                  </span>
                </span>
              </h1>
              <p className="start-menu__edition">STREETS · SOUTH AFRICA</p>
            </header>
            <nav className="start-menu__nav" aria-label="Main menu">
              {user ? (
                <>
                  <p className="start-menu__signed-in" aria-live="polite">
                    Signed in as {userLabel}
                  </p>
                  <p className="start-menu__options-sub">
                    Wallet, unlocks, and records save to this account.
                  </p>
                </>
              ) : null}
              <p className="start-menu__wallet-badge" aria-live="polite">
                Wallet: R {walletBalance}
              </p>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={onBeginGame}
              >
                New Game
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={() => onNavigate('account')}
              >
                {user ? 'Account…' : 'Sign In…'}
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={() => onNavigate('scoreboards')}
              >
                Scoreboards…
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={() => onNavigate('instructions')}
              >
                How to Play
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={() => onNavigate('options')}
              >
                Options…
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={() => onNavigate('store')}
              >
                Store…
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={() => onNavigate('levels')}
              >
                Levels…
              </button>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={onExit}
              >
                Quit Game
              </button>
            </nav>
          </>
        )}
        {menuScreen === 'account' && (
          <div
            className="start-menu__sub start-menu__sub--account"
            aria-label="Account"
          >
            <h2 className="start-menu__sub-title">Account</h2>
            {user ? (
              <>
                <p className="start-menu__options-sub">
                  Signed in as <strong>{userLabel}</strong>
                  {user.email ? (
                    <>
                      <br />
                      <span className="start-menu__account-email">
                        {user.email}
                      </span>
                    </>
                  ) : null}
                  <br />
                  Wallet, unlocks, selected character/car, and records save to
                  this account.
                </p>
                <button
                  type="button"
                  className="start-menu__pixel-btn"
                  onClick={handleSignOut}
                  disabled={authBusy}
                >
                  {authBusy ? 'Please wait…' : 'Sign Out'}
                </button>
              </>
            ) : (
              <>
                <p className="start-menu__options-sub">
                  Sign in to sync your wallet, unlocks, and best scores, and to
                  appear on the global leaderboard.
                </p>
                <button
                  type="button"
                  className="start-menu__pixel-btn start-menu__pixel-btn--google"
                  onClick={handleGoogle}
                  disabled={authBusy}
                >
                  {authBusy ? 'Please wait…' : 'Continue with Google'}
                </button>
                <div className="start-menu__auth-divider" aria-hidden="true">
                  <span>or email</span>
                </div>
                <div className="start-menu__auth-tabs" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    className={
                      'start-menu__auth-tab' +
                      (authMode === 'signin' ? ' start-menu__auth-tab--active' : '')
                    }
                    aria-selected={authMode === 'signin'}
                    onClick={() => {
                      setAuthMode('signin')
                      clearAuthError()
                    }}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    role="tab"
                    className={
                      'start-menu__auth-tab' +
                      (authMode === 'signup' ? ' start-menu__auth-tab--active' : '')
                    }
                    aria-selected={authMode === 'signup'}
                    onClick={() => {
                      setAuthMode('signup')
                      clearAuthError()
                    }}
                  >
                    Sign Up
                  </button>
                </div>
                <form
                  className="start-menu__auth-form"
                  onSubmit={handleEmailSubmit}
                >
                  {authMode === 'signup' && (
                    <label className="start-menu__auth-label">
                      Display name
                      <input
                        className="start-menu__auth-input"
                        type="text"
                        name="displayName"
                        autoComplete="nickname"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        disabled={authBusy}
                      />
                    </label>
                  )}
                  <label className="start-menu__auth-label">
                    Email
                    <input
                      className="start-menu__auth-input"
                      type="email"
                      name="email"
                      autoComplete="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      disabled={authBusy}
                    />
                  </label>
                  <label className="start-menu__auth-label">
                    Password
                    <input
                      className="start-menu__auth-input"
                      type="password"
                      name="password"
                      autoComplete={
                        authMode === 'signup'
                          ? 'new-password'
                          : 'current-password'
                      }
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      disabled={authBusy}
                    />
                  </label>
                  <button
                    type="submit"
                    className="start-menu__pixel-btn"
                    disabled={authBusy}
                  >
                    {authBusy
                      ? 'Please wait…'
                      : authMode === 'signup'
                        ? 'Create Account'
                        : 'Sign In'}
                  </button>
                </form>
              </>
            )}
            {authError ? (
              <p className="start-menu__auth-error" role="alert">
                {authError}
              </p>
            ) : null}
            <button
              type="button"
              className="start-menu__pixel-btn"
              onClick={() => onNavigate('main')}
            >
              Back
            </button>
          </div>
        )}
        <ScoreboardsPanel menuScreen={menuScreen} onNavigate={onNavigate} />
        {menuScreen === 'instructions' && (
          <div className="start-menu__sub">
            <h2 className="start-menu__sub-title">How to play</h2>
            <div className="start-menu__sub-body">
              <p>
                Taxis spawn ahead and come at you. Move on the road, switch
                lanes, jump, or roll so they do not hit you. When a taxi passes
                behind you, your dodge count goes up.
              </p>
              <p>
                Dark patches on the road are potholes: moving through them with{' '}
                <kbd className="start-menu__kbd">W</kbd> /{' '}
                <kbd className="start-menu__kbd">S</kbd> slows you. Press{' '}
                <kbd className="start-menu__kbd">Space</kbd> to jump and pass
                over a pothole without slowing.
              </p>
              <p>
                Reach the far end of the road to finish the level. Your
                dodged-taxi count is shown when you complete it.
              </p>
              <p className="start-menu__sub-h3">Controls</p>
              <ul className="start-menu__sub-list">
                <li>
                  <kbd className="start-menu__kbd">W</kbd>{' '}
                  <kbd className="start-menu__kbd">↑</kbd> forward,{' '}
                  <kbd className="start-menu__kbd">S</kbd>{' '}
                  <kbd className="start-menu__kbd">↓</kbd> back
                </li>
                <li>
                  Options → Auto-forward: keep moving without holding W; S still
                  reverses
                </li>
                <li>
                  <kbd className="start-menu__kbd">A</kbd>{' '}
                  <kbd className="start-menu__kbd">D</kbd> or arrows: lanes
                </li>
                <li>
                  <kbd className="start-menu__kbd">Space</kbd> jump,{' '}
                  <kbd className="start-menu__kbd">X</kbd> or swipe down to roll
                </li>
                <li>
                  <kbd className="start-menu__kbd">R</kbd> restart after a hit
                </li>
                <li>
                  <kbd className="start-menu__kbd">P</kbd> or{' '}
                  <kbd className="start-menu__kbd">Esc</kbd>: pause menu
                  (resume, restart, or main menu)
                </li>
                <li>Touch: swipe for lanes, up / down to jump or roll</li>
              </ul>
              <p className="start-menu__hint">
                Enter or Space also starts a new game on the main menu.
              </p>
            </div>
            <button
              type="button"
              className="start-menu__pixel-btn"
              onClick={() => onNavigate('main')}
            >
              Back
            </button>
          </div>
        )}
        {menuScreen === 'levels' && (
          <div
            className="start-menu__sub start-menu__sub--levels"
            aria-label="Select level"
          >
            <h2 className="start-menu__sub-title">Levels</h2>
            <p className="start-menu__options-sub">
              Choose a level, then start from New Game on the main menu.
            </p>
            <div className="start-menu__level-select">
              <div className="start-menu__level-grid">
                {Array.from({ length: TOTAL_LEVEL_COUNT }, (_, index) => {
                  const level = index + 1
                  const playable = isLevelPlayable(level)
                  const selected = menuSelectedLevel === level
                  return (
                    <button
                      key={level}
                      type="button"
                      className={
                        'start-menu__level-block' +
                        (playable ? '' : ' start-menu__level-block--locked') +
                        (selected ? ' start-menu__level-block--selected' : '')
                      }
                      onClick={() => {
                        if (!playable) return
                        onSelectLevel(level)
                      }}
                      aria-label={
                        playable
                          ? `Start level ${level}`
                          : `Level ${level} coming soon`
                      }
                    >
                      {level}
                    </button>
                  )
                })}
              </div>
            </div>
            <button
              type="button"
              className="start-menu__pixel-btn"
              onClick={() => onNavigate('main')}
            >
              Back
            </button>
          </div>
        )}
        {menuScreen === 'options' && (
          <div
            className="start-menu__sub start-menu__sub--options"
            role="group"
            aria-label="Game options"
          >
            <h2 className="start-menu__sub-title">Options</h2>
            <p className="start-menu__options-sub">
              Tap a card to preview your choice. Selections are saved for next
              time.
            </p>
            <section
              className="start-menu__options-section"
              aria-labelledby="options-music-heading"
            >
              <h3
                id="options-music-heading"
                className="start-menu__options-heading"
              >
                Background music
              </h3>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={onToggleMusicMuted}
                aria-pressed={musicMuted}
              >
                {musicMuted ? 'Music: Muted' : 'Music: On'}
              </button>
            </section>
            <section
              className="start-menu__options-section"
              aria-labelledby="options-controls-heading"
            >
              <h3
                id="options-controls-heading"
                className="start-menu__options-heading"
              >
                Movement
              </h3>
              <p className="start-menu__options-sub">
                Auto-forward keeps you moving without holding W. S / Down still
                reverses and overrides it.
              </p>
              <button
                type="button"
                className="start-menu__pixel-btn"
                onClick={onToggleAutoForward}
                aria-pressed={autoForward}
              >
                {autoForward ? 'Auto-forward: On' : 'Auto-forward: Off'}
              </button>
            </section>
            <section
              className="start-menu__options-section"
              aria-labelledby="options-level1-heading"
            >
              <h3
                id="options-level1-heading"
                className="start-menu__options-heading"
              >
                Pick a Level 1 character
              </h3>
              <div className="start-menu__char-grid">
                {CHARACTERS.map((c) =>
                  renderPickCard(
                    c.id,
                    selectedCharacterId === c.id,
                    c.label,
                    <CharacterPreview
                      modelUrl={c.url}
                      format={c.format ?? 'gltf'}
                      skinUrl={c.skinUrl}
                      runAnimUrl={c.runAnimUrl ?? KENNEY_RUN_FBX}
                      retarget={c.retarget}
                    />,
                    onSelectCharacter,
                    !characterUnlocked(c.id)
                  )
                )}
              </div>
            </section>
            <section
              className="start-menu__options-section"
              aria-labelledby="options-level2-car-heading"
            >
              <h3
                id="options-level2-car-heading"
                className="start-menu__options-heading"
              >
                Pick a car for Level 2
              </h3>
              <div className="start-menu__char-grid start-menu__char-grid--cars">
                {LEVEL2_PLAYER_CARS.map((car) =>
                  renderPickCard(
                    car.id,
                    selectedLevel2CarId === car.id,
                    car.label,
                    <img
                      className="start-menu__car-thumb"
                      src={car.imageUrl}
                      alt=""
                      draggable={false}
                    />,
                    onSelectLevel2Car,
                    !carUnlocked(car.id)
                  )
                )}
              </div>
            </section>
            <button
              type="button"
              className="start-menu__pixel-btn"
              onClick={() => onNavigate('main')}
            >
              Back
            </button>
          </div>
        )}
        {menuScreen === 'store' && (
          <div
            className="start-menu__sub start-menu__sub--options start-menu__sub--store"
            role="group"
            aria-label="Store"
          >
            <h2 className="start-menu__sub-title">Store</h2>
            <p className="start-menu__wallet-badge start-menu__wallet-badge--store">
              Wallet: R {walletBalance}
            </p>
            <p className="start-menu__options-sub">
              Spend coins collected in any level. Unlocks stay saved on this
              device.
            </p>
            <section
              className="start-menu__options-section"
              aria-labelledby="store-characters-heading"
            >
              <h3
                id="store-characters-heading"
                className="start-menu__options-heading"
              >
                Characters
              </h3>
              <div className="start-menu__char-grid">
                {CHARACTERS.filter((c) => PAID_CHARACTER_IDS.includes(c.id)).map(
                  (c) =>
                    renderStoreCard(
                      'character',
                      c,
                      <CharacterPreview
                        modelUrl={c.url}
                        format={c.format ?? 'gltf'}
                        skinUrl={c.skinUrl}
                        runAnimUrl={c.runAnimUrl ?? KENNEY_RUN_FBX}
                      retarget={c.retarget}
                      />
                    )
                )}
              </div>
            </section>
            <section
              className="start-menu__options-section"
              aria-labelledby="store-cars-heading"
            >
              <h3
                id="store-cars-heading"
                className="start-menu__options-heading"
              >
                Level 2 Cars
              </h3>
              <div className="start-menu__char-grid start-menu__char-grid--cars">
                {LEVEL2_PLAYER_CARS.filter((car) =>
                  PAID_CAR_IDS.includes(car.id)
                ).map((car) =>
                  renderStoreCard(
                    'car',
                    car,
                    <img
                      className="start-menu__car-thumb"
                      src={car.imageUrl}
                      alt=""
                      draggable={false}
                    />
                  )
                )}
              </div>
            </section>
            <button
              type="button"
              className="start-menu__pixel-btn"
              onClick={() => onNavigate('main')}
            >
              Back
            </button>
          </div>
        )}
      </div>
    </div>
  )
}

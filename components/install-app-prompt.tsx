'use client'

import { useEffect, useState } from 'react'
import { Download, X } from 'lucide-react'

type InstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>
}

export default function InstallAppPrompt() {
  const [installEvent, setInstallEvent] = useState<InstallPromptEvent | null>(null)
  const [showHelp, setShowHelp] = useState(false)
  const [isIOS, setIsIOS] = useState(false)
  const [installed, setInstalled] = useState(false)

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      void navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }

    const standalone = window.matchMedia('(display-mode: standalone)').matches ||
      ('standalone' in window.navigator && Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone))
    setInstalled(standalone)
    setIsIOS(/iphone|ipad|ipod/i.test(window.navigator.userAgent))

    const onBeforeInstall = (event: Event) => {
      if (/iphone|ipad|ipod/i.test(window.navigator.userAgent)) return
      event.preventDefault()
      setInstallEvent(event as InstallPromptEvent)
    }
    const onInstalled = () => {
      setInstalled(true)
      setInstallEvent(null)
    }

    window.addEventListener('beforeinstallprompt', onBeforeInstall)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onBeforeInstall)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return null

  const install = async () => {
    if (!installEvent) return
    await installEvent.prompt()
    const choice = await installEvent.userChoice
    if (choice.outcome === 'accepted') setInstalled(true)
    setInstallEvent(null)
  }

  return (
    <>
      <button className="install-app-button" onClick={() => setShowHelp(true)} aria-label="Ajouter Stridewise à l’écran d’accueil">
        <Download size={17} aria-hidden="true" />
        <span>Ajouter à l’écran d’accueil</span>
      </button>
      {showHelp && (
        <div className="install-overlay" role="presentation" onClick={() => setShowHelp(false)}>
          <section
            className="install-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="install-title"
            onClick={(event) => event.stopPropagation()}
          >
            <button className="install-close" onClick={() => setShowHelp(false)} aria-label="Fermer">
              <X size={19} />
            </button>
            <div className="install-dialog-mark"><Download size={20} /></div>
            <p className="install-eyebrow">VOTRE APP, À PORTÉE DE MAIN</p>
            <h2 id="install-title">Ajouter Stridewise à l’écran d’accueil</h2>
            {isIOS ? (
              <ol>
                <li>Appuyez sur le bouton <strong>Partager</strong> de Safari.</li>
                <li>Choisissez <strong>Sur l’écran d’accueil</strong>.</li>
                <li>Confirmez avec <strong>Ajouter</strong>.</li>
              </ol>
            ) : (
              <p className="install-help-copy">Ouvrez le menu de votre navigateur, puis choisissez <strong>Installer l’application</strong> ou <strong>Ajouter à l’écran d’accueil</strong>.</p>
            )}
            {installEvent && (
              <button className="install-confirm" onClick={() => void install()}>
                Installer Stridewise
              </button>
            )}
            <button className="install-confirm" onClick={() => setShowHelp(false)}>
              {installEvent ? 'Plus tard' : 'Compris'}
            </button>
          </section>
        </div>
      )}
    </>
  )
}

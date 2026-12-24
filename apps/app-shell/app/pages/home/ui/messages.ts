import { type Language, usePreferences } from '../../../entities/preferences'

const en = {
  homeTitle: 'Home',
  homeCard: 'Server-rendered page',
  homeBody:
    'This page is rendered on the server and hydrated in the browser. The counter is the proof: it works after hydration.',
  counter: 'Counter',
}

const messages: Record<Language, typeof en> = {
  en,
  de: {
    homeTitle: 'Startseite',
    homeCard: 'Auf dem Server gerenderte Seite',
    homeBody:
      'Diese Seite wird auf dem Server gerendert und im Browser hydriert. Der Zähler ist der Beweis: Er funktioniert nach der Hydrierung.',
    counter: 'Zähler',
  },
  pt: {
    homeTitle: 'Início',
    homeCard: 'Página renderizada no servidor',
    homeBody:
      'Esta página é renderizada no servidor e hidratada no navegador. O contador é a prova: funciona depois da hidratação.',
    counter: 'Contador',
  },
}

export function useMessages() {
  return messages[usePreferences().language]
}

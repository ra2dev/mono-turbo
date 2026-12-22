import type { Language } from './preferences'
import { usePreferences } from './preferences'

const en = {
  home: 'Home',
  homeTitle: 'Home',
  homeCard: 'Server-rendered page',
  homeBody:
    'This page is rendered on the server and hydrated in the browser. The counter is the proof: it works after hydration.',
  counter: 'Counter',
  notFoundTitle: 'Page not found',
  notFoundBody: 'There is nothing at this address.',
  errorTitle: 'Something went wrong',
  errorBody: 'An unexpected error occurred. Try again in a moment.',
}

export type Messages = typeof en

// The shell's own text. Modules write their own.
const messages: Record<Language, Messages> = {
  en,
  de: {
    home: 'Startseite',
    homeTitle: 'Startseite',
    homeCard: 'Auf dem Server gerenderte Seite',
    homeBody:
      'Diese Seite wird auf dem Server gerendert und im Browser hydriert. Der Zähler ist der Beweis: Er funktioniert nach der Hydrierung.',
    counter: 'Zähler',
    notFoundTitle: 'Seite nicht gefunden',
    notFoundBody: 'Unter dieser Adresse gibt es nichts.',
    errorTitle: 'Etwas ist schiefgelaufen',
    errorBody:
      'Ein unerwarteter Fehler ist aufgetreten. Versuche es gleich noch einmal.',
  },
  pt: {
    home: 'Início',
    homeTitle: 'Início',
    homeCard: 'Página renderizada no servidor',
    homeBody:
      'Esta página é renderizada no servidor e hidratada no navegador. O contador é a prova: funciona depois da hidratação.',
    counter: 'Contador',
    notFoundTitle: 'Página não encontrada',
    notFoundBody: 'Não há nada neste endereço.',
    errorTitle: 'Algo correu mal',
    errorBody:
      'Ocorreu um erro inesperado. Tente novamente dentro de instantes.',
  },
}

export function useMessages(): Messages {
  return messages[usePreferences().language]
}

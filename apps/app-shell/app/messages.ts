import { type Language, usePreferences } from './entities/preferences'

const en = {
  home: 'Home',
  signOut: 'Sign out',
  notFoundTitle: 'Page not found',
  notFoundBody: 'There is nothing at this address.',
  errorTitle: 'Something went wrong',
  errorBody: 'An unexpected error occurred. Try again in a moment.',
}

// The document's own text. Each page writes its own.
const messages: Record<Language, typeof en> = {
  en,
  de: {
    home: 'Startseite',
    signOut: 'Abmelden',
    notFoundTitle: 'Seite nicht gefunden',
    notFoundBody: 'Unter dieser Adresse gibt es nichts.',
    errorTitle: 'Etwas ist schiefgelaufen',
    errorBody:
      'Ein unerwarteter Fehler ist aufgetreten. Versuche es gleich noch einmal.',
  },
  pt: {
    home: 'Início',
    signOut: 'Terminar sessão',
    notFoundTitle: 'Página não encontrada',
    notFoundBody: 'Não há nada neste endereço.',
    errorTitle: 'Algo correu mal',
    errorBody:
      'Ocorreu um erro inesperado. Tente novamente dentro de instantes.',
  },
}

export function useMessages() {
  return messages[usePreferences().language]
}

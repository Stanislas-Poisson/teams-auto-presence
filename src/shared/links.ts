// The address of the repository where a translation is reported or corrected: the one of GitHub, set by scripts/init.sh.
// It is empty when the project is not on GitHub or has no repository: the notice of a translation that nobody checked
// then has no link (the forms of an issue and the edit of a file are the ones of GitHub).
export const TRANSLATION_REPOSITORY =
  'https://github.com/Stanislas-Poisson/teams-auto-presence'

// The address of a new issue to tell of a mistake in a translation. It is a link that the person opens and sends with their
// own account: the extension sends nothing. It holds the code of the language and nothing about the person.
export function translationReportUrl(code: string): string {
  const query = new URLSearchParams({
    template: 'translation.yml',
    title: `[Translation] ${code}`,
    language: code,
  })

  return `${TRANSLATION_REPOSITORY}/issues/new?${query.toString()}`
}

// The file of the texts of a language, open for editing: a person who speaks the language corrects it there and proposes
// the change.
export const translationFileUrl = (code: string): string =>
  `${TRANSLATION_REPOSITORY}/edit/main/src/locales/${code}.json`

// The address of the repository of the extension, set by scripts/init.sh. It is empty when the extension has no
// repository: the About view then shows no link to it.
export const REPOSITORY: string =
  'https://github.com/Stanislas-Poisson/teams-auto-presence'

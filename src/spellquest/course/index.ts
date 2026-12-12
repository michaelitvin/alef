// Which course a page plays: its entry page says (spellquest-he/ or spellquest-en/).
import type { Course, CourseId } from './types'

/** The English course loads by dynamic import, so the Hebrew page never loads English data. */
export async function loadCourse(id: CourseId): Promise<Course> {
  if (id === 'en') return (await import('../english/course')).ENGLISH
  return (await import('./hebrew')).HEBREW
}

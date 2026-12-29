// Letter Pop's reset for the parent area, loaded on demand (parent/index.ts must not import the store). It clears only
// Letter Pop's save (alef-letterpop).
import { useLetterPopStore } from '../store'

export default function resetLetterPop() { useLetterPopStore.getState().reset() }

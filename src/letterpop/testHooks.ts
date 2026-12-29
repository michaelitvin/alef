/** Test hooks exist only in tests and in the verify build (VITE_LETTERPOP_TEST=1): the DOM then shows which ball is right. */
export const TEST_HOOKS = import.meta.env.MODE === 'test' || import.meta.env.VITE_LETTERPOP_TEST === '1'

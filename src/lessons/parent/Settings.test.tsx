// @vitest-environment jsdom
// The lessons' settings in the parent area: the older activities on the home screen are off until the parent turns them on.
import { fireEvent, render } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import { useProgressStore } from '../../stores/progressStore'
import { INITIAL_PROGRESS_STATE } from '../../types/progress'
import LessonsSettings from './Settings'

describe('the lessons settings', () => {
  beforeEach(() => { localStorage.clear(); useProgressStore.setState({ ...INITIAL_PROGRESS_STATE }) })

  it('the older activities switch is off by default and turns the setting on and off', () => {
    const box = render(<LessonsSettings />).container.querySelector('input[data-setting-old-activities]') as HTMLInputElement
    expect(box.checked).toBe(false)
    fireEvent.click(box)
    expect(useProgressStore.getState().settings.oldActivities).toBe(true)
    fireEvent.click(box)
    expect(useProgressStore.getState().settings.oldActivities).toBe(false)
  })
})

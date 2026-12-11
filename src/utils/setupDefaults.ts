import type { GameConfig } from '../store/types'
// With the extension: the test build runs this file in Node, which needs it.
import { MAX_PLAYER_NAME_LENGTH, MAX_PLAYERS, MIN_PLAYERS, SUGGESTED_ROLES, getSuggestedCategoryHint } from '../constants/gameConfig.js'
import { getSuggestedGameDuration } from './gameDuration.js'

export interface InitialSetup {
  slots: { id: number; name: string }[]
  rolesManualOverride: boolean
  durationManualOverride: boolean
  specialRoles: NonNullable<GameConfig['specialRoles']>
  categoryHint: boolean
  categoryHintManualOverride: boolean
}

/**
 * Setup reopens on the group that played last (same session or a previous one):
 * names, roles, special roles, duration and Aiuto al Camaleonte. Choices that
 * differ from the suggestions stay marked as manual, so the auto-suggest effects
 * keep them.
 */
export function getInitialSetup(playerNames: string[], config: GameConfig): InitialSetup {
  const names = playerNames
    .map(name => name.trim().slice(0, MAX_PLAYER_NAME_LENGTH))
    .filter(name => name.length > 0)
    .slice(0, MAX_PLAYERS)
  const hasGroup = names.length >= MIN_PLAYERS
  const suggestion = SUGGESTED_ROLES[names.length]
  // Up to 1.5.0 groups of 3-4 got only the Talpa: that was the suggestion, not a choice.
  const oldSuggestion = names.length <= 4 && config.camaleonteCount === 0 && config.talpaCount === 1
  const suggestedHint = getSuggestedCategoryHint(names.length)
  const savedHint = hasGroup ? config.categoryHint : undefined

  return {
    slots: (hasGroup ? names : ['', '', '']).map((name, id) => ({ id, name })),
    rolesManualOverride: hasGroup && suggestion != null && !oldSuggestion
      && (config.camaleonteCount !== suggestion[0] || config.talpaCount !== suggestion[1]),
    durationManualOverride: hasGroup && config.duration !== getSuggestedGameDuration(names.length),
    specialRoles: hasGroup ? config.specialRoles ?? {} : {},
    categoryHint: savedHint ?? suggestedHint,
    categoryHintManualOverride: savedHint !== undefined && savedHint !== suggestedHint,
  }
}

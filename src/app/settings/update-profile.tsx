import {
  mutateData,
  revalidate,
  useObject,
  useServerAction
} from 'atomic-utils'
import { useEffect, useState } from 'react'
import { updateUserPreferences } from './actions'

import { Button, Input, Textarea } from '@/components/ui'
import { VscLoading } from 'react-icons/vsc'
import { FavoriteLocation, UpdatePreferencesPayload } from '@/schemas'
import { INTERESTS } from '@/lib/const'
import { usePreferences } from '@/hooks/use-preferences'
import { SaveIcon } from 'lucide-react'
import AddressAutocomplete from '@/components/address-autocomplete'

export default function UpdateProfile() {
  const { data: preferences } = usePreferences()

  // Normalize favorite_locations coming from Prisma (JsonValue) into a typed array
  const initialLocations: FavoriteLocation[] = Array.isArray(preferences?.favorite_locations)
    ? (preferences!.favorite_locations as unknown as FavoriteLocation[])
    : []

  const [locations, setLocations] = useState<FavoriteLocation[]>(initialLocations)

  // Wait for preferences to load
  if (!preferences) return null

  useEffect(() => {
    console.log('locations', locations)
  }, [locations]);

  const [favoriteLocationsText, setFavoriteLocationsText] =
    useState<string>(
      JSON.stringify(preferences.favorite_locations ?? [], null, 2)
    )

  const [interestsText, setInterestsText] =
    useState<string>((preferences.interests ?? []).join(', '))

  // Selected interests as array (derived from preferences initially)
  const [selectedInterests, setSelectedInterests] = useState<string[]>(
    preferences.interests ?? []
  )

  // Search query for interests dropdown
  const [interestQuery, setInterestQuery] = useState<string>('')
  const [interestDropdownOpen, setInterestDropdownOpen] = useState<boolean>(false)

  // Helper: pick up to n random items from array (without mutating original)
  const getRandomSuggestions = (items: string[], n: number) => {
    const copy = items.slice()
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
        ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy.slice(0, n)
  }

  // Update the interestsText when selectedInterests changes so existing submit parsing still works
  useEffect(() => {
    setInterestsText(selectedInterests.join(', '))
  }, [selectedInterests])

  const [newPreferences, newPreferencesActions] =
    useObject<UpdatePreferencesPayload>({
      user_fullname: preferences.user_fullname,
      user_description: preferences.user_description,
      mobile_number: preferences.mobile_number ?? '',
      favorite_locations: initialLocations,
      interests: preferences.interests ?? [],
      pan: preferences.pan ?? '',
      cibil_score: preferences.cibil_score ?? undefined
    })

  const { reFetch: savePreferences, isPending: savingPreferences } =
    useServerAction(updateUserPreferences, {
      params: newPreferences,
      onResolve(updatedPreferences) {
        mutateData(['Preferences', updatedPreferences])
        revalidate('Preferences')
      }
    })

  const hasChanges = [
    'user_fullname',
    'user_description',
    'mobile_number',
    'pan'
  ].some(preference => preferences[preference] !== newPreferences[preference]) ||
    (interestsText !== (preferences.interests ?? []).join(', ')) ||
    (JSON.stringify(preferences.favorite_locations ?? []) !==
      JSON.stringify(newPreferences.favorite_locations ?? []))



  return (
    <form
      className='space-y-4 md:w-7/12'
      action={savePreferences}
      onSubmit={e => {
        if (!hasChanges) {
          e.preventDefault()
          return
        }

        // parse interests and favorite locations before submitting
        try {
          const parsedInterests = interestsText
            .split(',')
            .map(s => s.trim())
            .filter(Boolean)
          newPreferencesActions.setPartialValue({
            interests: parsedInterests
          })
        } catch (err) {
          // ignore parsing errors for interests
        }

        try {
          const parsed = favoriteLocationsText
            ? JSON.parse(favoriteLocationsText)
            : []
          newPreferencesActions.setPartialValue({
            favorite_locations: parsed
          })
        } catch (err) {
          // If parse fails, prevent submit so user can fix JSON
          e.preventDefault()
          return
        }
      }}
    >
      <h3 className='text-lg font-semibold'>Update preferences</h3>
      <div>
        <label>
          <small>Full name</small>
          <Input
            placeholder='Add a name'
            disabled={savingPreferences}
            value={newPreferences.user_fullname}
            onChange={e =>
              newPreferencesActions.setPartialValue({
                user_fullname: e.target.value
              })
            }
          />
        </label>
      </div>

      <div>
        <label>
          <small>Bio</small>
          <Textarea
            className='h-24 resize-none'
            disabled={savingPreferences}
            placeholder='Add a description'
            value={newPreferences.user_description}
            onChange={e =>
              newPreferencesActions.setPartialValue({
                user_description: e.target.value
              })
            }
          />
        </label>
      </div>

      <div>
        <label>
          <small>Mobile number</small>
          <Input
            placeholder='Mobile number'
            disabled={savingPreferences}
            value={newPreferences.mobile_number as string}
            onChange={e =>
              newPreferencesActions.setPartialValue({
                mobile_number: e.target.value
              })
            }
          />
        </label>
      </div>

      <div className="relative">
        <label>
          <small>Interests</small>
        </label>

        <div className="mt-1">
          <div className="flex flex-wrap gap-2 mb-2">
            {selectedInterests.map((it) => (
              <button
                key={it}
                type="button"
                className="px-2 py-1 text-xs bg-muted rounded"
                onClick={() => setSelectedInterests(selectedInterests.filter(s => s !== it))}
                disabled={savingPreferences}
              >
                {it} ✕
              </button>
            ))}
          </div>

          <Input
            placeholder='Search interests...'
            disabled={savingPreferences}
            value={interestQuery}
            onChange={e => {
              setInterestQuery(e.target.value)
              setInterestDropdownOpen(true)
            }}
            onFocus={() => setInterestDropdownOpen(true)}
            onBlur={() => setTimeout(() => setInterestDropdownOpen(false), 150)}
          />

          {/* Dropdown: open on focus or when typing */}
          {(interestDropdownOpen || interestQuery.length > 0) && (
            (() => {
              const q = interestQuery.trim().toLowerCase()
              const candidates = INTERESTS.filter(i => !selectedInterests.includes(i))
              const filtered = q.length > 0
                ? candidates.filter(i => i.toLowerCase().includes(q))
                : getRandomSuggestions(candidates, 8) // show random suggestions when query empty

              return (
                <div className="absolute z-50 w-full bg-background border mt-1 rounded shadow max-h-40 overflow-auto">
                  {filtered.map(option => (
                    <button
                      key={option}
                      type="button"
                      className="w-full text-left px-3 py-2 hover:bg-muted"
                      onMouseDown={() => {
                        // use onMouseDown to avoid losing the click due to blur
                        setSelectedInterests(prev => [...prev, option])
                        setInterestQuery('')
                        setInterestDropdownOpen(false)
                      }}
                      disabled={savingPreferences}
                    >
                      {option}
                    </button>
                  ))}
                  {filtered.length === 0 && (
                    <div className="px-3 py-2 text-sm text-muted-foreground">No matches</div>
                  )}
                </div>
              )
            })()
          )}
        </div>
      </div>

      <div>
        <label>
          <small>PAN</small>
          <Input
            placeholder='PAN'
            disabled={savingPreferences}
            value={newPreferences.pan as string}
            onChange={e => newPreferencesActions.setPartialValue({ pan: e.target.value })}
          />
        </label>
      </div>

      <div>
        <small>Favorite locations </small>
        <AddressAutocomplete locations={locations} setLocations={setLocations} />
      </div>

      <div>
        <label>
          <small>Favorite locations (JSON)</small>
          <Textarea
            className='h-24 resize-none'
            disabled={savingPreferences}
            placeholder='[ { "name": "Home", "coordinates": { "lat": 0, "lng": 0 } } ]'
            value={favoriteLocationsText}
            onChange={e => setFavoriteLocationsText(e.target.value)}
          />
        </label>
      </div>

      <div>
        <label>
          <small>CIBIL score</small>
          <Input
            disabled
            value={String(preferences.cibil_score ?? '')}
          />
        </label>
      </div>

      {hasChanges && (
        <div className='space-x-2 flex items-center'>
          <Button
            variant='ghost'
            type='button'
            disabled={savingPreferences}
            onClick={newPreferencesActions.reset}
          >
            Cancel
          </Button>
          <Button type='submit' disabled={savingPreferences}>
            {savingPreferences ? (
              <VscLoading className='animate-spin' />
            ) : (
              <SaveIcon />
            )}
            Save
          </Button>
        </div>
      )}
    </form>
  )
}

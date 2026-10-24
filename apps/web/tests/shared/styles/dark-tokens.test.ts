import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// mcoli's CSS declares the light `:root` tokens after the dark ones. With equal specificity the light block won,
// so dark mode never applied. `:root.dark` outranks `:root` whatever the order.
describe('dark theme tokens', () => {
  const css = readFileSync('src/shared/styles/globals.css', 'utf8')

  it('scopes the dark tokens to :root.dark so they beat the light :root block', () => {
    expect(css).toMatch(/:root\.dark\s*\{/)
    expect(css).not.toMatch(/^\.dark\s*\{/m)
  })
})

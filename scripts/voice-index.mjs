// Existing numbers stay reserved, even if a later edition removes a reading.
export function extendIndex(previous, keys, used = []) {
  const ids = Object.values(previous)
  if (ids.some((id) => !Number.isSafeInteger(id) || id < 1) || new Set(ids).size !== ids.length)
    throw new Error('Invalid voice index')
  let next = Math.max(0, ...ids, ...used) + 1
  const index = { ...previous }
  for (const key of keys) if (!Object.hasOwn(index, key)) index[key] = next++
  return index
}

export const moulds = [
  { id: 0, key: 'ring', label: 'Ring' },
  { id: 1, key: 'coin', label: 'Coin' },
  { id: 2, key: 'key', label: 'Key' },
  { id: 3, key: 'bust', label: 'Bust' },
] as const

export type Mould = (typeof moulds)[number]
export type MouldId = Mould['id']
export type MouldKey = Mould['key']

export function mouldById(id: number): Mould {
  const mould = moulds[id]
  if (!mould) throw new RangeError(`unknown mould ${id}`)
  return mould
}

export function isOpen(mask: number, id: MouldId): boolean {
  return (mask & (1 << id)) !== 0
}

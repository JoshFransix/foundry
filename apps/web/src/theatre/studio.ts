import studio from '@theatre/studio'

let started = false

export function startStudio() {
  if (started) return
  started = true
  studio.initialize()
}

export { studio }

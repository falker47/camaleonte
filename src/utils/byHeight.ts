/** A size from `min` rem on a 640px stage to `max` rem from 900px up (see --stage-tall in App). */
export function byHeight(min: number, max: number) {
  return `calc(${min}rem + var(--stage-tall, 0) * ${max - min}rem)`
}

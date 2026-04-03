declare module 'fullpage.js' {
  interface FullPageOptions {
    licenseKey?: string
    autoScrolling?: boolean
    scrollOverflow?: boolean
    afterLoad?: (origin: unknown, destination: { index: number }) => void
    onLeave?: (origin: { index: number }, destination: { index: number }, direction: string) => boolean | void
    [key: string]: unknown
  }

  class fullpage {
    constructor(selector: string, options: FullPageOptions)
    destroy(type?: string): void
  }

  export default fullpage
}

declare module 'fullpage.js/dist/fullpage.css'

import type { ISourceOptions } from '@tsparticles/engine'

export type ParticleScenePreset = {
  palette: string[]
  linkColor: string
  baseSpeed: number
  baseCount: number
  swirl: boolean
  trail: boolean
}

export const scenePresets: ParticleScenePreset[] = [
  {
    palette: ['#4fc3f7', '#38bdf8', '#22d3ee'],
    linkColor: '#34d399',
    baseSpeed: 0.8,
    baseCount: 110,
    swirl: true,
    trail: true,
  },
  {
    palette: ['#f97316', '#fb923c', '#fb585d'],
    linkColor: '#f59e0b',
    baseSpeed: 0.75,
    baseCount: 90,
    swirl: false,
    trail: true,
  },
  {
    palette: ['#38bdf8', '#7dd3fc', '#22d3ee'],
    linkColor: '#22d3ee',
    baseSpeed: 0.95,
    baseCount: 120,
    swirl: true,
    trail: false,
  },
  {
    palette: ['#a5b4fc', '#c084fc', '#a78bfa'],
    linkColor: '#c084fc',
    baseSpeed: 1,
    baseCount: 130,
    swirl: true,
    trail: false,
  },
  {
    palette: ['#f472b6', '#f9a8d4', '#e879f9'],
    linkColor: '#f472b6',
    baseSpeed: 1.1,
    baseCount: 110,
    swirl: false,
    trail: true,
  },
  {
    palette: ['#facc15', '#f97316', '#fb923c'],
    linkColor: '#facc15',
    baseSpeed: 1.2,
    baseCount: 140,
    swirl: true,
    trail: true,
  },
  {
    palette: ['#22d3ee', '#06b6d4', '#0ea5e9'],
    linkColor: '#14b8a6',
    baseSpeed: 1.3,
    baseCount: 150,
    swirl: true,
    trail: true,
  },
]

export function buildSceneOptions(preset: ParticleScenePreset, progress: number): ISourceOptions {
  const normalized = Math.min(Math.max(progress, 0), 1)
  const particleSpeed = preset.baseSpeed + normalized * 0.8
  const linkEnabled = normalized > 0.16

  return {
    fullScreen: { enable: false },
    fpsLimit: 60,
    pauseOnBlur: false,
    pauseOnOutsideViewport: false,
    detectRetina: true,
    background: {
      color: {
        value: 'transparent',
      },
    },
    particles: {
      number: {
        value: Math.round(preset.baseCount + normalized * 35),
        density: {
          enable: true,
          width: 900,
          height: 900,
        },
      },
      color: {
        value: preset.palette[0],
      },
      shape: {
        type: 'circle',
      },
      opacity: {
        value: {
          min: 0.24,
          max: 0.82,
        },
        animation: {
          enable: true,
          speed: 0.6,
        },
      },
      size: {
        value: {
          min: 1,
          max: 3.6 + normalized * 0.8,
        },
      },
      move: {
        enable: true,
        speed: particleSpeed,
        direction: 'none',
        outModes: {
          default: 'bounce',
        },
        random: false,
        straight: false,
        attract: {
          enable: normalized > 0.48,
          rotate: {
            x: 900,
            y: 1400,
          },
        },
        trail: {
          enable: preset.trail && normalized > 0.35,
          length: 10 + normalized * 18,
          fill: {
            color: {
              value: '#020816',
            },
          },
        },
      },
      links: {
        enable: linkEnabled,
        distance: 110 + normalized * 45,
        color: preset.linkColor,
        opacity: 0.18 + normalized * 0.22,
        width: 1,
      },
    },
    interactivity: {
      detectsOn: 'canvas',
      events: {
        onHover: {
          enable: normalized > 0.25,
          mode: 'repulse',
        },
        onClick: {
          enable: normalized > 0.5,
          mode: 'push',
        },
        resize: {
          enable: true,
        },
      },
      modes: {
        push: {
          quantity: 2,
        },
        repulse: {
          distance: 80 + normalized * 40,
          duration: 0.35,
        },
      },
    },
  }
}

export type ProjectType = 'fe' | 'be' | 'fullstack' | 'desktop'

export interface Project {
  name: string
  path: string
  type: ProjectType
  devCmd?: string
  port?: number
  description?: string
}

export interface Preset {
  name: string
  projects: string[]
  description?: string
}

export interface Config {
  projects: Project[]
  presets: Preset[]
}

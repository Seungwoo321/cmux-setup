import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import type { Config, Preset, Project } from './types.js'

const CONFIG_DIR = join(homedir(), '.cmux-setup')
const CONFIG_FILE = join(CONFIG_DIR, 'config.json')

function ensureConfigDir(): void {
  if (!existsSync(CONFIG_DIR)) {
    mkdirSync(CONFIG_DIR, { recursive: true })
  }
}

function defaultConfig(): Config {
  return { projects: [], presets: [] }
}

export function loadConfig(): Config {
  ensureConfigDir()
  if (!existsSync(CONFIG_FILE)) {
    return defaultConfig()
  }
  try {
    const raw = readFileSync(CONFIG_FILE, 'utf-8')
    return JSON.parse(raw) as Config
  } catch {
    return defaultConfig()
  }
}

export function saveConfig(config: Config): void {
  ensureConfigDir()
  writeFileSync(CONFIG_FILE, JSON.stringify(config, null, 2) + '\n', 'utf-8')
}

// Project CRUD
export function addProject(project: Project): void {
  const config = loadConfig()
  const existing = config.projects.findIndex((p) => p.name === project.name)
  if (existing !== -1) {
    config.projects[existing] = project
  } else {
    config.projects.push(project)
  }
  saveConfig(config)
}

export function removeProject(name: string): boolean {
  const config = loadConfig()
  const before = config.projects.length
  config.projects = config.projects.filter((p) => p.name !== name)
  // Also remove from presets
  for (const preset of config.presets) {
    preset.projects = preset.projects.filter((p) => p !== name)
  }
  saveConfig(config)
  return config.projects.length < before
}

export function getProject(name: string): Project | undefined {
  return loadConfig().projects.find((p) => p.name === name)
}

export function listProjects(): Project[] {
  return loadConfig().projects
}

// Preset CRUD
export function addPreset(preset: Preset): void {
  const config = loadConfig()
  const existing = config.presets.findIndex((p) => p.name === preset.name)
  if (existing !== -1) {
    config.presets[existing] = preset
  } else {
    config.presets.push(preset)
  }
  saveConfig(config)
}

export function removePreset(name: string): boolean {
  const config = loadConfig()
  const before = config.presets.length
  config.presets = config.presets.filter((p) => p.name !== name)
  saveConfig(config)
  return config.presets.length < before
}

export function getPreset(name: string): Preset | undefined {
  return loadConfig().presets.find((p) => p.name === name)
}

export function listPresets(): Preset[] {
  return loadConfig().presets
}

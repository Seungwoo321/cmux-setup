import { execSync } from 'node:child_process'
import type { Project } from './types.js'

function exec(cmd: string): string {
  return execSync(cmd, { encoding: 'utf-8', stdio: ['pipe', 'pipe', 'pipe'] }).trim()
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function killPort(port: number): void {
  try {
    const pid = exec(`lsof -ti :${port}`)
    if (pid) {
      console.log(`  포트 ${port} 사용 중인 프로세스(${pid}) 종료...`)
      execSync(`kill -9 ${pid}`, { stdio: 'ignore' })
    }
  } catch {
    // no process on that port
  }
}

async function setupFeWorkspace(project: Project): Promise<void> {
  const { path, devCmd, name } = project

  const wsRef = exec(`cmux new-workspace --cwd "${path}"`).split(/\s+/)[1]
  await sleep(500)

  exec(`cmux workspace-action --action rename --workspace "${wsRef}" --title "${name}"`)

  const surface1 = exec(`cmux list-pane-surfaces --workspace "${wsRef}"`)
    .split('\n')
    .find((l) => l.includes('surface:'))
    ?.split(/\s+/)[0]
    ?.replace('*', '')

  const surface2 = exec(`cmux new-split right --workspace "${wsRef}"`).split(/\s+/)[1]
  await sleep(300)

  const surface3 = exec(
    `cmux new-split down --workspace "${wsRef}" --surface "${surface1}"`,
  ).split(/\s+/)[1]
  await sleep(300)

  exec(`cmux send --workspace "${wsRef}" --surface "${surface1}" -- "claude\\n"`)
  exec(`cmux send --workspace "${wsRef}" --surface "${surface3}" -- "${devCmd}\\n"`)
  exec(`cmux send --workspace "${wsRef}" --surface "${surface2}" -- "claude\\n"`)
}

async function setupBeWorkspace(project: Project): Promise<void> {
  const { path, name } = project

  const wsRef = exec(`cmux new-workspace --cwd "${path}"`).split(/\s+/)[1]
  await sleep(500)

  exec(`cmux workspace-action --action rename --workspace "${wsRef}" --title "${name}"`)

  exec(`cmux new-split right --workspace "${wsRef}"`)
  await sleep(300)

  const surfaces = exec(`cmux list-pane-surfaces --workspace "${wsRef}"`)
    .split('\n')
    .filter((l) => l.includes('surface:'))

  const surface2 = surfaces[1]?.split(/\s+/)[0]?.replace('*', '')

  if (surface2) {
    exec(`cmux send --workspace "${wsRef}" --surface "${surface2}" -- "claude\\n"`)
  }
}

async function setupDesktopWorkspace(project: Project): Promise<void> {
  // Desktop apps (like Tauri) use the same layout as FE
  await setupFeWorkspace(project)
}

async function setupFullstackWorkspace(project: Project): Promise<void> {
  // Fullstack uses FE layout (dev server + claude panels)
  await setupFeWorkspace(project)
}

export async function executeProject(project: Project): Promise<void> {
  // Kill port if specified
  if (project.port) {
    killPort(project.port)
  }

  switch (project.type) {
    case 'fe':
      await setupFeWorkspace(project)
      break
    case 'be':
      await setupBeWorkspace(project)
      break
    case 'desktop':
      await setupDesktopWorkspace(project)
      break
    case 'fullstack':
      await setupFullstackWorkspace(project)
      break
  }
}

export async function executeProjects(projects: Project[]): Promise<void> {
  // Sort: fe/desktop/fullstack first (they need ports), be last
  const sorted = [...projects].sort((a, b) => {
    const order = { fe: 0, desktop: 0, fullstack: 0, be: 1 }
    return (order[a.type] ?? 0) - (order[b.type] ?? 0)
  })

  for (let i = 0; i < sorted.length; i++) {
    const project = sorted[i]
    console.log(`  [${i + 1}/${sorted.length}] ${project.name} 워크스페이스 생성 중...`)
    await executeProject(project)

    // Wait for dev server port binding after fe projects
    if (project.type === 'fe' && project.port && i < sorted.length - 1) {
      console.log(`  dev 서버 포트 바인딩 대기 (3초)...`)
      await sleep(3000)
    }
  }

  // Send notification
  try {
    exec(
      `cmux notify --title "개발 환경 준비 완료" --body "${sorted.length}개 워크스페이스가 설정되었습니다"`,
    )
  } catch {
    // notification is optional
  }
}

import { Command } from 'commander'
import { input, select } from '@inquirer/prompts'
import { addProject, listProjects, removeProject } from '../config.js'
import type { ProjectType } from '../types.js'

export function createProjectCommand(): Command {
  const cmd = new Command('project').description('프로젝트 관리')

  cmd
    .command('add')
    .description('프로젝트 등록 (인터랙티브)')
    .action(async () => {
      const name = await input({ message: '프로젝트 이름 (고유 식별자):' })
      const path = await input({ message: '프로젝트 경로 (절대경로 또는 ~):' })
      const type = await select<ProjectType>({
        message: '프로젝트 타입:',
        choices: [
          { value: 'fe', name: 'Frontend (3분할: Claude + Dev Server + Claude)' },
          { value: 'be', name: 'Backend (2분할: Shell + Claude)' },
          { value: 'fullstack', name: 'Fullstack (3분할: Claude + Dev Server + Claude)' },
          { value: 'desktop', name: 'Desktop (3분할: Claude + Dev Server + Claude)' },
        ],
      })

      let devCmd: string | undefined
      if (type !== 'be') {
        devCmd = await input({
          message: 'Dev 서버 실행 명령어 (예: pnpm dev):',
          default: 'pnpm dev',
        })
      }

      let port: number | undefined
      const portStr = await input({
        message: '포트 번호 (없으면 Enter):',
        default: '',
      })
      if (portStr) {
        port = parseInt(portStr, 10)
      }

      const description = await input({
        message: '설명 (없으면 Enter):',
        default: '',
      })

      addProject({
        name,
        path: path.replace(/^~/, process.env.HOME || '~'),
        type,
        devCmd: devCmd || undefined,
        port: port || undefined,
        description: description || undefined,
      })

      console.log(`\n  프로젝트 "${name}" 등록 완료`)
    })

  cmd
    .command('list')
    .alias('ls')
    .description('등록된 프로젝트 목록')
    .action(() => {
      const projects = listProjects()
      if (projects.length === 0) {
        console.log('등록된 프로젝트가 없습니다. `cmux-setup project add`로 추가하세요.')
        return
      }

      console.log(`\n등록된 프로젝트 (${projects.length}개):\n`)
      for (const p of projects) {
        const port = p.port ? `:${p.port}` : ''
        const desc = p.description ? ` — ${p.description}` : ''
        console.log(`  ${p.name} [${p.type}${port}]${desc}`)
        console.log(`    ${p.path}`)
        if (p.devCmd) console.log(`    cmd: ${p.devCmd}`)
        console.log()
      }
    })

  cmd
    .command('remove <name>')
    .alias('rm')
    .description('프로젝트 제거')
    .action((name: string) => {
      if (removeProject(name)) {
        console.log(`프로젝트 "${name}" 제거 완료`)
      } else {
        console.log(`프로젝트 "${name}"을 찾을 수 없습니다`)
      }
    })

  return cmd
}

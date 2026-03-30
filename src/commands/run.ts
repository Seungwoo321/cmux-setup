import { Command } from 'commander'
import { checkbox } from '@inquirer/prompts'
import { getPreset, listPresets, listProjects } from '../config.js'
import { executeProjects } from '../executor.js'
import type { Project } from '../types.js'

export function createRunCommand(): Command {
  const cmd = new Command('run').description('워크스페이스 일괄 실행')

  cmd
    .argument('[preset]', '실행할 프리셋 이름')
    .option('--pick', '프로젝트를 직접 선택하여 실행')
    .option('--dry-run', '실제 실행 없이 계획만 출력')
    .action(async (presetName?: string, options?: { pick?: boolean; dryRun?: boolean }) => {
      let projectsToRun: Project[] = []

      if (options?.pick) {
        // Interactive pick mode
        const allProjects = listProjects()
        if (allProjects.length === 0) {
          console.log('등록된 프로젝트가 없습니다.')
          return
        }

        const selected = await checkbox({
          message: '실행할 프로젝트 선택:',
          choices: allProjects.map((p) => ({
            value: p.name,
            name: `${p.name} [${p.type}${p.port ? `:${p.port}` : ''}] ${p.description || ''}`.trim(),
          })),
        })

        if (selected.length === 0) {
          console.log('선택된 프로젝트가 없습니다.')
          return
        }

        projectsToRun = allProjects.filter((p) => selected.includes(p.name))
      } else if (presetName) {
        // Preset mode
        const preset = getPreset(presetName)
        if (!preset) {
          console.log(`프리셋 "${presetName}"을 찾을 수 없습니다.`)
          const presets = listPresets()
          if (presets.length > 0) {
            console.log(`\n사용 가능한 프리셋: ${presets.map((p) => p.name).join(', ')}`)
          }
          return
        }

        const allProjects = listProjects()
        projectsToRun = preset.projects
          .map((name) => allProjects.find((p) => p.name === name))
          .filter((p): p is Project => p !== undefined)

        const missing = preset.projects.filter(
          (name) => !allProjects.find((p) => p.name === name),
        )
        if (missing.length > 0) {
          console.log(`  경고: 다음 프로젝트를 찾을 수 없습니다: ${missing.join(', ')}`)
        }
      } else {
        // No preset, no pick — show usage
        console.log('사용법:')
        console.log('  cmux-setup run <preset>   프리셋 실행')
        console.log('  cmux-setup run --pick     프로젝트 선택 실행')
        const presets = listPresets()
        if (presets.length > 0) {
          console.log(`\n사용 가능한 프리셋: ${presets.map((p) => p.name).join(', ')}`)
        }
        return
      }

      if (projectsToRun.length === 0) {
        console.log('실행할 프로젝트가 없습니다.')
        return
      }

      // Show plan
      console.log(`\n개발 환경 셋업 시작 (${projectsToRun.length}개 프로젝트):\n`)
      for (const p of projectsToRun) {
        const port = p.port ? ` → localhost:${p.port}` : ''
        console.log(`  - ${p.name} [${p.type}]${port}`)
      }
      console.log()

      if (options?.dryRun) {
        console.log('(dry-run 모드 — 실제 실행하지 않음)')
        return
      }

      await executeProjects(projectsToRun)

      console.log('\n개발 환경 셋업 완료!')
      for (const p of projectsToRun) {
        if (p.port) {
          console.log(`  - ${p.name}: localhost:${p.port}`)
        }
      }
    })

  return cmd
}

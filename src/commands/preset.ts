import { Command } from 'commander'
import { checkbox, input } from '@inquirer/prompts'
import { addPreset, listPresets, listProjects, removePreset } from '../config.js'

export function createPresetCommand(): Command {
  const cmd = new Command('preset').description('프리셋 관리')

  cmd
    .command('create [name]')
    .description('프리셋 생성 (프로젝트 선택)')
    .action(async (nameArg?: string) => {
      const projects = listProjects()
      if (projects.length === 0) {
        console.log('등록된 프로젝트가 없습니다. 먼저 `cmux-setup project add`로 추가하세요.')
        return
      }

      const name = nameArg || (await input({ message: '프리셋 이름:' }))

      const selected = await checkbox({
        message: '포함할 프로젝트 선택:',
        choices: projects.map((p) => ({
          value: p.name,
          name: `${p.name} [${p.type}] ${p.description || ''}`.trim(),
        })),
      })

      if (selected.length === 0) {
        console.log('선택된 프로젝트가 없습니다.')
        return
      }

      const description = await input({
        message: '프리셋 설명 (없으면 Enter):',
        default: '',
      })

      addPreset({
        name,
        projects: selected,
        description: description || undefined,
      })

      console.log(`\n프리셋 "${name}" 생성 완료 (${selected.length}개 프로젝트)`)
    })

  cmd
    .command('list')
    .alias('ls')
    .description('프리셋 목록')
    .action(() => {
      const presets = listPresets()
      if (presets.length === 0) {
        console.log('등록된 프리셋이 없습니다. `cmux-setup preset create`로 추가하세요.')
        return
      }

      console.log(`\n프리셋 (${presets.length}개):\n`)
      for (const p of presets) {
        const desc = p.description ? ` — ${p.description}` : ''
        console.log(`  ${p.name}${desc}`)
        console.log(`    프로젝트: ${p.projects.join(', ')}`)
        console.log()
      }
    })

  cmd
    .command('remove <name>')
    .alias('rm')
    .description('프리셋 제거')
    .action((name: string) => {
      if (removePreset(name)) {
        console.log(`프리셋 "${name}" 제거 완료`)
      } else {
        console.log(`프리셋 "${name}"을 찾을 수 없습니다`)
      }
    })

  return cmd
}

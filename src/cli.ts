import { Command } from 'commander'
import { createProjectCommand } from './commands/project.js'
import { createPresetCommand } from './commands/preset.js'
import { createRunCommand } from './commands/run.js'

const program = new Command()

program
  .name('cmux-setup')
  .description('cmux 워크스페이스 자동 셋업 CLI')
  .version('0.1.0')

program.addCommand(createProjectCommand())
program.addCommand(createPresetCommand())
program.addCommand(createRunCommand())

program.parse()

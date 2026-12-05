# Installing FINISHIT Project Architect

The skill is stored in:

skills/finishit-project-architect/SKILL.md

It follows the open Agent Skills folder format: a skill directory containing a SKILL.md with YAML frontmatter (name and description) and Markdown instructions.

## Codex

Copy the complete finishit-project-architect folder into a supported skills directory, for example:

- Repository: .agents/skills/finishit-project-architect/
- User-level: ~/.agents/skills/finishit-project-architect/

Codex documentation describes repository and user-level discovery. Restart or refresh the agent if a newly copied skill is not detected.

## Claude Code

Copy the complete folder into either:

- Project-level: .claude/skills/finishit-project-architect/
- User-level: ~/.claude/skills/finishit-project-architect/

Claude Code discovers custom skills from these directories.

## Other agents

OpenCode and other Agent Skills-compatible tools may support the same SKILL.md format, but discovery paths and feature support vary by version. Verify the target tool's current documentation before claiming automatic installation.

## DeepSeek Web

A normal DeepSeek Web conversation should be treated as a prompt-based workflow unless the product explicitly provides custom skill installation. Pasting the skill instructions into a conversation does not create a persistent installed skill. Browser-based automation is experimental and must respect the website's supported interaction model.

## Important

A skill supplies instructions and reusable workflow knowledge. It does not itself grant an agent new tools, filesystem access, API access, permissions or the ability to execute code.
